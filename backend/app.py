"""
LOST & FOUND DETECTIVE — Flask backend
========================================
Storage: Supabase (Postgres + Auth + Storage) when configured, otherwise a
local JSON demo store — see db.py. Keys stay server-side.

Routes
------
GET  /                     the website
POST /api/auth/signup      {name, email, password}
POST /api/auth/login       {email, password}
POST /api/auth/logout
GET  /api/auth/me          current user (from session cookie)
GET  /api/items            public listings (?type=lost|found)
GET  /api/search?q=
GET  /api/stats
GET  /api/matches          TF-IDF + rules matching (auto-refreshed)
POST /api/lost             (login required when Supabase auth is on)
POST /api/found
GET  /api/claims/questions?lost_id=   private-clue questions (labels only)
POST /api/claims           submit ownership claim, graded against clues
GET  /api/claims/mine      claims on my lost items (owner = human reviewer)
POST /api/claims/<id>/review   approve / reject (owner only)

Matching is honest: text similarity + attribute rules. Photos are stored via
Supabase Storage (or locally in demo mode). No fake image AI anywhere.
"""

import json
import os
import re
import unicodedata
import uuid as uuidlib
from datetime import datetime

from flask import (Flask, jsonify, make_response, render_template, request,
                   send_from_directory)
from PIL import Image

import db

try:
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.metrics.pairwise import cosine_similarity
    SKLEARN_AVAILABLE = True
except ImportError:
    SKLEARN_AVAILABLE = False

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 4 * 1024 * 1024

STATUS = {"lost": "Searching", "found": "Waiting for Possible Match"}


# ---------------------------------------------------------------------------
# helpers
# ---------------------------------------------------------------------------

def make_id(kind):
    return f"LFD-{'L' if kind == 'lost' else 'F'}-{uuidlib.uuid4().hex[:6].upper()}"


def normalise(t):
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9\s]", " ", str(t or "").lower())).strip()


def word_set(t):
    return set(w for w in normalise(t).split() if len(w) > 2)


def current_user():
    return db.user_from_session(request.cookies.get(db.SESSION_COOKIE))


def days_between(a, b):
    try:
        da = datetime.fromisoformat(a.replace("T", " ")[:16])
        dbt = datetime.fromisoformat(b.replace("T", " ")[:16])
        return (dbt - da).total_seconds() / 86400
    except Exception:
        return None


def combine_text(r):
    return " ".join([r["item_name"], r["category"], r.get("colour", ""),
                     r.get("brand", ""), r["location"], r["description"],
                     r.get("visible_marks", "")])


def save_photo(file_storage, item_id):
    if not file_storage or not file_storage.filename:
        return None, None
    try:
        img = Image.open(file_storage)
        img.verify()
        file_storage.stream.seek(0)
        img = Image.open(file_storage.stream).convert("RGB")
    except Exception:
        return None, None
    img.thumbnail((900, 900))
    import io
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=85)
    ext = "jpg"
    name = f"{item_id}.{ext}"
    url = db.save_photo(buf.getvalue(), name, "image/jpeg")
    return (name if url is None else None), url  # json mode returns filename, supabase returns url


def public_view(report):
    safe = {
        "id": report["id"],
        "type": report["type"],
        "item_name": report["item_name"],
        "category": report["category"],
        "colour": report["colour"],
        "brand": report.get("brand", "") or "",
        "date_time": report["date_time"],
        "location": report["location"],
        "description": report["description"],
        "visible_marks": report.get("visible_marks", "") or "",
        "photo": report.get("photo") or None,
        "status": report.get("status", STATUS[report["type"]]),
        "created_at": str(report.get("created_at", "")),
        "mine": False,
    }
    user = current_user()
    if user and report.get("owner") == user["id"]:
        safe["mine"] = True
    return safe


# ---------------------------------------------------------------------------
# matching engine (unchanged logic, reads from the storage layer)
# ---------------------------------------------------------------------------

def build_matches(reports):
    lost = [r for r in reports if r["type"] == "lost"]
    found = [r for r in reports if r["type"] == "found"]
    results = []

    texts = [combine_text(r) for r in lost + found]
    index = lost + found
    text_scores = {}
    if SKLEARN_AVAILABLE and len(texts) > 1:
        try:
            vec = TfidfVectorizer(stop_words="english")
            matrix = vec.fit_transform(texts)
            sim = cosine_similarity(matrix)
            pos = {r["id"]: i for i, r in enumerate(index)}
            for l in lost:
                for f in found:
                    text_scores[(l["id"], f["id"])] = float(sim[pos[l["id"]]][pos[f["id"]]])
        except Exception:
            pass

    for l in lost:
        for f in found:
            reasons = []
            if (l["id"], f["id"]) in text_scores:
                base = text_scores[(l["id"], f["id"])] * 100
                method = "TF-IDF text similarity (scikit-learn)"
            else:
                inter = len(word_set(combine_text(l)) & word_set(combine_text(f)))
                union = len(word_set(combine_text(l)) | word_set(combine_text(f))) or 1
                base = (inter / union) * 100
                method = "word-overlap similarity (scikit-learn not active)"
            score = base * 0.5

            if normalise(l["category"]) == normalise(f["category"]):
                score += 12; reasons.append(("ok", "Category", "Same category"))
            else:
                reasons.append(("bad", "Category", "Categories differ"))
            lc, fc = word_set(l.get("colour", "")), word_set(f.get("colour", ""))
            if lc and lc & fc:
                score += 10; reasons.append(("ok", "Colour", "Colours match"))
            elif lc and fc:
                reasons.append(("bad", "Colour", "Colours differ"))
            else:
                reasons.append(("partial", "Colour", "Colour missing in one report"))
            if l.get("brand") and f.get("brand"):
                if normalise(l["brand"]) == normalise(f["brand"]):
                    score += 8; reasons.append(("ok", "Brand", "Same brand"))
                else:
                    reasons.append(("bad", "Brand", "Different brands"))
            else:
                reasons.append(("partial", "Brand", "Brand missing — not counted"))
            overlap = len(word_set(l["location"]) & word_set(f["location"]))
            if overlap >= 1:
                score += min(overlap * 6, 16)
                reasons.append(("ok", "Location", "Locations share words"))
            else:
                reasons.append(("bad", "Location", "Locations appear different"))
            days = days_between(l["date_time"], f["date_time"])
            if days is None:
                reasons.append(("partial", "Timing", "Dates could not be compared"))
            elif 0 <= days <= 3:
                score += 12; reasons.append(("ok", "Timing", f"Found {days:.0f} day(s) after the loss"))
            elif 0 <= days <= 14:
                score += 8; reasons.append(("ok", "Timing", f"Found {days:.0f} days later — plausible"))
            elif days < 0:
                reasons.append(("bad", "Timing", "Found BEFORE it was lost — conflict"))
            else:
                score += 3; reasons.append(("partial", "Timing", f"Found {days:.0f} days later"))

            results.append({
                "lost": public_view(l), "found": public_view(f),
                "score": int(min(score, 100)), "method": method,
                "reasons": [{"ok": ok, "label": lab, "detail": det}
                            for ok, lab, det in reasons],
            })
    results.sort(key=lambda m: m["score"], reverse=True)
    return [m for m in results if m["score"] >= 30]


# ---------------------------------------------------------------------------
# website — each section is a real route so navigation works with plain
# links, browser back/forward and bookmarks. All routes render the SAME
# template with a different starting tab.
# ---------------------------------------------------------------------------

@app.route("/")
def home():
    return render_template("index.html", initial_tab="home")


@app.route("/report-lost")
def page_report_lost():
    return render_template("index.html", initial_tab="report-lost")


@app.route("/report-found")
def page_report_found():
    return render_template("index.html", initial_tab="report-found")


@app.route("/browse")
def page_browse():
    return render_template("index.html", initial_tab="browse")


@app.route("/matches")
def page_matches():
    return render_template("index.html", initial_tab="matches")


@app.route("/uploads/<name>")
def uploads(name):
    return send_from_directory(UPLOAD_DIR, name)


# ---------------------------------------------------------------------------
# auth
# ---------------------------------------------------------------------------

@app.route("/api/auth/signup", methods=["POST"])
def auth_signup():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    if not name or "@" not in email or len(password) < 6:
        return jsonify({"error": "Enter a name, a valid email and a password of at least 6 characters."}), 400
    user, err = db.signup(name, email, password)
    if err:
        return jsonify({"error": err}), 409
    resp = make_response(jsonify({"ok": True, "user": {"id": user["id"], "full_name": user["full_name"], "email": user["email"]}}))
    if db.backend_mode() == "json":
        resp.set_cookie(db.SESSION_COOKIE, db.make_session_token(user), httponly=True, samesite="Lax")
    return resp, 201


@app.route("/api/auth/login", methods=["POST"])
def auth_login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    result, err = db.login(email, password)
    if err:
        return jsonify({"error": err}), 401
    resp = make_response(jsonify({"ok": True, "user": result["user"]}))
    if db.backend_mode() == "json":
        resp.set_cookie(db.SESSION_COOKIE, db.make_session_token(result["user"]), httponly=True, samesite="Lax")
    else:
        resp.set_cookie(db.SESSION_COOKIE, result["session_token"], httponly=True, samesite="Lax")
    return resp


@app.route("/api/auth/logout", methods=["POST"])
def auth_logout():
    resp = make_response(jsonify({"ok": True}))
    resp.delete_cookie(db.SESSION_COOKIE)
    return resp


@app.route("/api/auth/me")
def auth_me():
    user = current_user()
    if not user:
        return jsonify({"user": None, "mode": db.backend_mode()}), 200
    return jsonify({"user": user, "mode": db.backend_mode()})


# ---------------------------------------------------------------------------
# public data
# ---------------------------------------------------------------------------

@app.route("/api/items")
def api_items():
    kind = request.args.get("type")
    items = [public_view(r) for r in db.all_reports() if not kind or r["type"] == kind]
    items.reverse()
    return jsonify({"items": items})


@app.route("/api/search")
def api_search():
    q = normalise(request.args.get("q", ""))
    if not q:
        return jsonify({"items": [], "query": request.args.get("q", "")})
    words = set(q.split())
    hits = []
    for r in db.all_reports():
        text = normalise(" ".join([r["item_name"], r["category"], r.get("colour", ""),
                                   r.get("brand", ""), r["location"], r["description"]]))
        if words & set(text.split()):
            hits.append(public_view(r))
    hits.reverse()
    return jsonify({"items": hits, "query": request.args.get("q", "")})


@app.route("/api/stats")
def api_stats():
    reports = db.all_reports()
    return jsonify({
        "lost": sum(1 for r in reports if r["type"] == "lost"),
        "found": sum(1 for r in reports if r["type"] == "found"),
        "returned": sum(1 for r in reports if r.get("status") == "Returned to Owner"),
        "ml_active": SKLEARN_AVAILABLE,
        "mode": db.backend_mode(),
    })


@app.route("/api/matches")
def api_matches():
    matches = build_matches(db.all_reports())
    db.save_matches(matches)  # persisted in Supabase when configured
    return jsonify({"matches": matches, "ml_active": SKLEARN_AVAILABLE,
                    "mode": db.backend_mode(), "generated_at": datetime.now().isoformat(timespec="seconds")})


# ---------------------------------------------------------------------------
# filing reports (auth required in Supabase mode; guest allowed in demo mode)
# ---------------------------------------------------------------------------

def find_duplicate(kind, form):
    """A report is a duplicate when ANY of these matches an existing report
    of the same type:
      1. exact fingerprint (type + item + place + day + contact)
      2. same item name on the same calendar day
      3. same item name and near-identical contact (>=80% shared tokens)
    """
    fp = report_fingerprint(kind, form)
    item = normalise(form["item_name"])
    day = form["date_time"][:10]
    contact_tokens = set(t for t in normalise(form["contact"]).split() if t)
    for r in db.all_reports():
        if r["type"] != kind or normalise(r["item_name"]) != item:
            continue
        if r.get("fingerprint") == fp:
            return r
        if str(r.get("date_time", ""))[:10] == day:
            return r
        r_contact = set(t for t in normalise(r.get("contact", "")).split() if t)
        if contact_tokens and r_contact:
            shared = len(contact_tokens & r_contact)
            if shared / min(len(contact_tokens), len(r_contact)) >= 0.8:
                return r
    return None


def report_fingerprint(kind, form):
    import hashlib
    return hashlib.sha1("|".join([
        kind,
        normalise(form["item_name"]),
        normalise(form["location"]),
        form["date_time"][:10],
        normalise(form["contact"]),
    ]).encode()).hexdigest()


@app.route("/api/lost", methods=["POST"])
def api_lost():
    return create_report("lost")


@app.route("/api/found", methods=["POST"])
def api_found():
    return create_report("found")


def create_report(kind):
    form = request.form
    required = ["owner_name", "contact", "item_name", "category",
                "colour", "date_time", "location", "description"]
    missing = [f for f in required if not form.get(f, "").strip()]
    if missing:
        return jsonify({"error": f"Missing required fields: {', '.join(missing)}"}), 400

    user = current_user()
    if db.backend_mode() == "supabase" and not user:
        return jsonify({"error": "Please sign in first — reports are tied to real accounts in database mode.",
                        "login_required": True}), 401

    dup = find_duplicate(kind, form)
    if dup:
        return jsonify({"error": f"This looks like a duplicate of report {dup['id']} "
                                 f"(same item already filed for that date/place)."}), 409

    report_id = make_id(kind)
    photo_name, photo_url = (None, None)
    photo = request.files.get("photo")
    if photo and photo.filename:
        photo_name, photo_url = save_photo(photo, report_id)
        if not photo_name and not photo_url:
            return jsonify({"error": "Photo could not be read. Please upload a jpg/png image."}), 400

    fields = {
        "id": report_id,
        "type": kind,
        "fingerprint": report_fingerprint(kind, form),
        "owner": user["id"] if user else "guest",
        "owner_name": form["owner_name"].strip(),
        "contact": form["contact"].strip(),
        "item_name": form["item_name"].strip(),
        "category": form["category"].strip(),
        "colour": form["colour"].strip(),
        "brand": form.get("brand", "").strip(),
        "date_time": form["date_time"],
        "location": form["location"].strip(),
        "description": form["description"].strip(),
        "visible_marks": form.get("visible_marks", "").strip(),
        "photo": photo_url or (f"/uploads/{photo_name}" if photo_name else None),
        "status": STATUS[kind],
        "created_at": datetime.now().isoformat(timespec="seconds"),
    }

    if kind == "lost":
        clues = []
        for line in form.get("private_clues", "").splitlines():
            if "|" in line:
                label, answer = line.split("|", 1)
                if label.strip() and answer.strip():
                    clues.append({"label": label.strip(), "answer": answer.strip()})
        if not clues:
            return jsonify({"error": "At least one private clue is needed (question|answer)"}), 400
        fields["private_clues"] = clues
    else:
        fields["private_clues"] = []

    rid, err = db.insert_report(kind, fields)
    if err:
        return jsonify({"error": err}), 500
    return jsonify({"ok": True, "id": rid, "status": fields["status"]}), 201


# ---------------------------------------------------------------------------
# ownership claims (verification workflow)
# ---------------------------------------------------------------------------

@app.route("/api/claims/questions")
def claim_questions():
    lost_id = request.args.get("lost_id", "")
    lost = next((r for r in db.all_reports() if r["id"] == lost_id and r["type"] == "lost"), None)
    if not lost:
        return jsonify({"error": "Lost report not found."}), 404
    return jsonify({"questions": [c["label"] for c in lost.get("private_clues", [])]})


@app.route("/api/claims", methods=["POST"])
def submit_claim():
    data = request.get_json(silent=True) or {}
    lost_id, found_id = data.get("lost_id"), data.get("found_id")
    answers = data.get("answers") or {}
    user = current_user()
    if not user:
        return jsonify({"error": "Sign in to claim an item.", "login_required": True}), 401
    lost = next((r for r in db.all_reports() if r["id"] == lost_id and r["type"] == "lost"), None)
    if not lost:
        return jsonify({"error": "Lost report not found."}), 404
    if lost.get("owner") == user["id"]:
        return jsonify({"error": "This is your own report — claims are for the finder/other users."}), 400

    graded = []
    for clue in lost.get("private_clues", []):
        given = normalise(answers.get(clue["label"], ""))
        expected = normalise(clue["answer"])
        passed = bool(given and expected and (given in expected or expected in given))
        graded.append({"question": clue["label"], "passed": passed})
    all_passed = bool(graded) and all(g["passed"] for g in graded)

    claim = {
        "id": str(uuidlib.uuid4()),
        "lost_id": lost_id, "found_id": found_id,
        "claimant": user["id"], "claimant_name": user["full_name"],
        "answers": graded, "all_passed": all_passed,
        "status": "Under Review",
        "created_at": datetime.now().isoformat(timespec="seconds"),
    }
    cid, err = db.insert_claim(claim)
    if err:
        return jsonify({"error": err}), 500
    return jsonify({"ok": True, "claim_id": cid, "results": graded,
                    "all_passed": all_passed,
                    "message": "All clues answered correctly — your claim is now under review by the item's owner."
                    if all_passed else
                    "Some answers did not match the private clues. The claim was recorded and the owner will review it."}), 201


@app.route("/api/claims/mine")
def my_claims():
    user = current_user()
    if not user:
        return jsonify({"claims": []})
    return jsonify({"claims": db.claims_for_owner(user)})


@app.route("/api/claims/<claim_id>/review", methods=["POST"])
def review_claim(claim_id):
    user = current_user()
    if not user:
        return jsonify({"error": "Sign in first."}), 401
    data = request.get_json(silent=True) or {}
    approved = bool(data.get("approved"))
    note = (data.get("note") or "").strip()
    claims = db.claims_for_owner(user)
    claim = next((c for c in claims if c.get("id") == claim_id), None)
    if not claim:
        return jsonify({"error": "You can only review claims on your own lost items."}), 403
    ok = db.update_claim(claim_id, "Verified" if approved else "Rejected", note)
    return jsonify({"ok": ok}), (200 if ok else 500)


# ---------------------------------------------------------------------------

if __name__ == "__main__":
    print("=" * 62)
    print("  LOST & FOUND DETECTIVE")
    print("  Open http://localhost:5000 in your browser")
    print(f"  Storage backend : {db.backend_mode()}")
    print(f"  Matching method : {'scikit-learn TF-IDF' if SKLEARN_AVAILABLE else 'word-overlap fallback'}")
    if db.backend_mode() == "json":
        print("  (Supabase not configured — see backend/.env.example)")
    print("=" * 62)
    app.run(debug=True, port=5000)
