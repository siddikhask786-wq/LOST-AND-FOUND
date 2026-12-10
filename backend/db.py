"""
Storage + auth layer with TWO interchangeable backends:

  * Supabase (Postgres + Auth + Storage)  — active when SUPABASE_URL and
    SUPABASE_SERVICE_KEY are set in the environment / backend/.env
  * Local JSON files                     — honest demo fallback, so the
    site keeps working with zero configuration

The rest of the app only calls the functions in this module, so switching
backends never touches the routes, matching engine or frontend.

ALL SUPABASE KEYS LIVE HERE, SERVER-SIDE. They are never sent to the browser.
"""

import hashlib
import hmac
import json
import os
import re
import secrets
import time
import uuid as uuidlib

import requests

# ---------------------------------------------------------------------------
# Configuration (backend/.env is loaded if present — never committed)
# ---------------------------------------------------------------------------
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ENV_FILE = os.path.join(BASE_DIR, ".env")

if os.path.exists(ENV_FILE):
    with open(ENV_FILE, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip())

SUPABASE_URL = (os.environ.get("SUPABASE_URL") or "").rstrip("/")
SUPABASE_ANON_KEY = os.environ.get("SUPABASE_ANON_KEY") or ""
SUPABASE_SERVICE_KEY = os.environ.get("SUPABASE_SERVICE_KEY") or ""
BUCKET = os.environ.get("SUPABASE_BUCKET") or "item-photos"

MODE = "supabase" if (SUPABASE_URL and SUPABASE_SERVICE_KEY) else "json"

DATA_DIR = os.path.join(BASE_DIR, "data")
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
USERS_FILE = os.path.join(DATA_DIR, "users.json")
DB_FILE = os.path.join(DATA_DIR, "reports.json")
SECRET_FILE = os.path.join(DATA_DIR, "secret.key")
os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(UPLOAD_DIR, exist_ok=True)

SESSION_COOKIE = "lfd_session"


def _secret():
    if not os.path.exists(SECRET_FILE):
        with open(SECRET_FILE, "w", encoding="utf-8") as f:
            f.write(secrets.token_hex(32))
    with open(SECRET_FILE, "r", encoding="utf-8") as f:
        return f.read().strip()


# ===========================================================================
#  JSON (demo) backend
# ===========================================================================

def _json_read(path, default):
    if os.path.exists(path):
        try:
            with open(path, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            pass
    return default


def _json_write(path, data):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


def _hash_password(password, salt=None):
    salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 120_000).hex()
    return salt, digest


def _json_signup(name, email, password):
    users = _json_read(USERS_FILE, [])
    if any(u["email"] == email for u in users):
        return None, "An account with this email already exists."
    salt, digest = _hash_password(password)
    user = {"id": str(uuidlib.uuid4()), "full_name": name, "email": email,
            "salt": salt, "hash": digest, "created_at": time.time()}
    users.append(user)
    _json_write(USERS_FILE, users)
    return {"id": user["id"], "full_name": name, "email": email}, None


def _json_login(email, password):
    users = _json_read(USERS_FILE, [])
    u = next((x for x in users if x["email"] == email), None)
    if not u:
        return None, "No account with this email."
    salt, digest = _hash_password(password, u["salt"])
    if not hmac.compare_digest(digest, u["hash"]):
        return None, "Wrong password."
    return {"id": u["id"], "full_name": u["full_name"], "email": u["email"]}, None


def _json_token(user):
    msg = f"{user['id']}.{int(time.time())}"
    sig = hmac.new(_secret().encode(), msg.encode(), hashlib.sha256).hexdigest()
    return f"{msg}.{sig}"


def _json_token_ok(token, max_age=14 * 86400):
    try:
        uid, ts, sig = token.rsplit(".", 2)
        msg = f"{uid}.{ts}"
        expect = hmac.new(_secret().encode(), msg.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(expect, sig):
            return None
        if time.time() - int(ts) > max_age:
            return None
    except Exception:
        return None
    users = _json_read(USERS_FILE, [])
    u = next((x for x in users if x["id"] == uid), None)
    return {"id": u["id"], "full_name": u["full_name"], "email": u["email"]} if u else None


def _json_save_photo(photo_bytes, filename):
    name = f"{uuidlib.uuid4().hex[:8]}_{re.sub(r'[^a-z0-9.]', '-', filename.lower())}"
    with open(os.path.join(UPLOAD_DIR, name), "wb") as f:
        f.write(photo_bytes)
    return f"/uploads/{name}"


# ===========================================================================
#  Supabase backend (REST: PostgREST + GoTrue auth + Storage)
# ===========================================================================

def _sb_headers(key, token=None, extra=None):
    h = {"apikey": key, "Content-Type": "application/json"}
    if token:
        h["Authorization"] = f"Bearer {token}"
    if extra:
        h.update(extra)
    return h


def _sb_request(method, path, *, key, token=None, params=None, body=None, is_json=True, binary=None):
    url = f"{SUPABASE_URL}{path}"
    headers = _sb_headers(key, token)
    if not is_json:
        headers["Content-Type"] = "application/octet-stream"
    kwargs = {"headers": headers, "timeout": 15}
    if params:
        kwargs["params"] = params
    if binary is not None:
        kwargs["data"] = binary
    elif body is not None:
        kwargs["json"] = body
    return requests.request(method, url, **kwargs)


def _sb_signup(name, email, password):
    r = _sb_request("POST", "/auth/v1/signup", key=SUPABASE_ANON_KEY,
                    body={"email": email, "password": password})
    if r.status_code >= 400:
        return None, (r.json().get("msg") or r.json().get("error_description") or "Signup failed.")
    user = r.json().get("user") or {}
    uid = user.get("id")
    if not uid:
        return None, "Signup failed (no user id returned)."
    # profile row
    p = _sb_request("POST", "/rest/v1/users", key=SUPABASE_SERVICE_KEY,
                    body={"id": uid, "full_name": name, "email": email})
    if p.status_code >= 400:
        # profile may already exist (e.g. retried) — ignore
        pass
    return {"id": uid, "full_name": name, "email": email}, None


def _sb_login(email, password):
    r = _sb_request("POST", "/auth/v1/token?grant_type=password", key=SUPABASE_ANON_KEY,
                    body={"email": email, "password": password})
    if r.status_code >= 400:
        return None, (r.json().get("msg") or r.json().get("error_description") or "Login failed.")
    data = r.json()
    user = {"id": data["user"]["id"], "full_name": email, "email": email}
    return {"user": user, "access_token": data["access_token"],
            "refresh_token": data["refresh_token"]}, None


# refresh tokens cache: refresh_token -> (access_token, expiry)
_sb_token_cache = {}


def _sb_refresh(refresh_token):
    cached = _sb_token_cache.get(refresh_token)
    if cached and cached[1] > time.time() + 30:
        return cached[0]
    r = _sb_request("POST", "/auth/v1/token?grant_type=refresh_token",
                    key=SUPABASE_ANON_KEY, body={"refresh_token": refresh_token})
    if r.status_code >= 400:
        return None
    data = r.json()
    new_refresh = data.get("refresh_token", refresh_token)
    access = data["access_token"]
    _sb_token_cache[new_refresh] = (access, time.time() + data.get("expires_in", 3600) - 60)
    return access


def _sb_upload_photo(photo_bytes, filename, content_type):
    path = f"{uuidlib.uuid4().hex[:8]}_{re.sub(r'[^a-zA-Z0-9.]', '-', filename)}"
    r = requests.post(
        f"{SUPABASE_URL}/storage/v1/object/{BUCKET}/{path}",
        headers={"apikey": SUPABASE_SERVICE_KEY,
                 "Authorization": f"Bearer {SUPABASE_SERVICE_KEY}",
                 "Content-Type": content_type or "application/octet-stream",
                 "x-upsert": "true"},
        data=photo_bytes, timeout=30)
    if r.status_code >= 400:
        return None
    return f"{SUPABASE_URL}/storage/v1/object/public/{BUCKET}/{path}"


# ===========================================================================
#  Public interface — used by app.py
# ===========================================================================

def signup(name, email, password):
    if MODE == "supabase":
        return _sb_signup(name, email, password)
    return _json_signup(name, email, password)


def login(email, password):
    """Returns (user, error). Supabase mode also stores a refresh token map."""
    if MODE == "supabase":
        result, err = _sb_login(email, password)
        if err:
            return None, err
        # token used as the cookie is the refresh token
        return {"user": result["user"], "session_token": result["refresh_token"]}, None
    return _json_login(email, password)  # session token created separately


def make_session_token(user):
    if MODE == "supabase":
        return None  # token already produced during login
    return _json_token(user)


def user_from_session(cookie_value):
    if not cookie_value:
        return None
    if MODE == "supabase":
        access = _sb_refresh(cookie_value)
        if not access:
            return None
        r = _sb_request("GET", "/auth/v1/user", key=SUPABASE_ANON_KEY, token=access)
        if r.status_code >= 400:
            return None
        u = r.json()
        # fetch display name
        name = u.get("email", "?")
        p = _sb_request("GET", "/rest/v1/users", key=SUPABASE_SERVICE_KEY,
                        params={"id": f"eq.{u['id']}", "select": "full_name"})
        if p.status_code == 200 and p.json():
            name = p.json()[0].get("full_name", name)
        return {"id": u["id"], "full_name": name, "email": u.get("email")}
    return _json_token_ok(cookie_value)


def save_photo(photo_bytes, filename, content_type):
    if MODE == "supabase":
        return _sb_upload_photo(photo_bytes, filename, content_type)
    return _json_save_photo(photo_bytes, filename)


# ------------------------------- reports ------------------------------------

def insert_report(kind, fields):
    """fields = dict of report columns incl. owner id. Returns the row id."""
    rid = fields["id"]
    if MODE == "supabase":
        table = "lost_items" if kind == "lost" else "found_items"
        payload = {k: v for k, v in fields.items() if k != "id"}
        payload["id"] = rid
        if kind == "lost":
            payload["private_clues"] = json.dumps(fields.get("private_clues", []))
        else:
            payload.pop("private_clues", None)
        r = _sb_request("POST", f"/rest/v1/{table}", key=SUPABASE_SERVICE_KEY, body=payload)
        if r.status_code >= 400:
            return None, f"Database rejected the report: {r.text[:200]}"
        return rid, None
    # json mode
    db = _json_read(DB_FILE, {"reports": []})
    db["reports"].append(fields)
    _json_write(DB_FILE, db)
    return rid, None


def normalise(t):
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9\s]", " ", str(t or "").lower())).strip()


def _dedupe(reports):
    """Safety net: drop duplicate records (same type + item + place + day),
    always keeping the OLDEST (genuine) entry."""
    import hashlib
    seen, kept = {}, []
    for r in reports:
        key = (r.get("type"),
               normalise(r.get("item_name", "")),
               normalise(r.get("location", "")),
               str(r.get("date_time", ""))[:10])
        if key in seen:
            continue
        seen[key] = True
        kept.append(r)
    return kept


def all_reports():
    """Private fields included — server-side only, never sent raw to browser.
    Duplicate records are filtered out on every read."""
    if MODE == "supabase":
        out = []
        for kind, table, status in (("lost", "lost_items", "Searching"),
                                    ("found", "found_items", "Waiting for Possible Match")):
            r = _sb_request("GET", f"/rest/v1/{table}", key=SUPABASE_SERVICE_KEY,
                            params={"select": "*"})
            if r.status_code >= 400:
                continue
            for row in r.json():
                row = dict(row)
                row["type"] = kind
                row.setdefault("status", status)
                if isinstance(row.get("private_clues"), str):
                    try:
                        row["private_clues"] = json.loads(row["private_clues"])
                    except Exception:
                        row["private_clues"] = []
                row.setdefault("private_clues", [])
                out.append(row)
        return _dedupe(out)
    db = _json_read(DB_FILE, {"reports": []})
    for r in db["reports"]:
        r.setdefault("private_clues", [])
    return _dedupe(db["reports"])


# -------------------------------- matches -----------------------------------

def save_matches(matches):
    """Upsert computed matches (service key bypasses the write policies)."""
    if MODE != "supabase" or not matches:
        return
    body = [{"lost_id": m["lost"]["id"], "found_id": m["found"]["id"],
             "score": m["score"], "method": m["method"],
             "reasons": json.dumps(m["reasons"])} for m in matches]
    r = requests.post(f"{SUPABASE_URL}/rest/v1/matches",
                      headers={**_sb_headers(SUPABASE_SERVICE_KEY),
                               "Prefer": "resolution=merge-duplicates"},
                      json=body, timeout=20)
    return


# --------------------------------- claims ------------------------------------

def insert_claim(claim):
    if MODE == "supabase":
        payload = {k: v for k, v in claim.items()}
        payload["answers"] = json.dumps(claim["answers"])
        r = _sb_request("POST", "/rest/v1/claims", key=SUPABASE_SERVICE_KEY, body=payload)
        if r.status_code >= 400:
            return None, f"Could not save the claim: {r.text[:200]}"
        return r.json()[0]["id"] if r.json() else claim["id"], None
    db = _json_read(DB_FILE, {"reports": [], "claims": []})
    db.setdefault("claims", []).append(claim)
    _json_write(DB_FILE, db)
    return claim["id"], None


def claims_for_owner(user):
    """All claims on lost items owned by this user (owner = human reviewer)."""
    mine_ids = {r["id"] for r in all_reports()
                if r["type"] == "lost" and r.get("owner") == user["id"]}
    if MODE == "supabase":
        r = _sb_request("GET", "/rest/v1/claims", key=SUPABASE_SERVICE_KEY,
                        params={"select": "*", "order": "created_at.desc"})
        rows = r.json() if r.status_code == 200 else []
    else:
        rows = _json_read(DB_FILE, {"claims": []}).get("claims", [])
    return [c for c in rows if c.get("lost_id") in mine_ids]


def update_claim(claim_id, status, note):
    if MODE == "supabase":
        r = _sb_request("PATCH", f"/rest/v1/claims", key=SUPABASE_SERVICE_KEY,
                        params={"id": f"eq.{claim_id}"},
                        body={"status": status, "reviewer_note": note})
        return r.status_code < 400
    db = _json_read(DB_FILE, {"claims": []})
    for c in db.get("claims", []):
        if c.get("id") == claim_id:
            c["status"] = status
            c["reviewer_note"] = note
    _json_write(DB_FILE, db)
    return True


def backend_mode():
    return MODE
