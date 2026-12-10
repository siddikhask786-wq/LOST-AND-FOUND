import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, MapPin, CalendarClock, Cpu, ShieldCheck, Handshake, CheckCircle2, XCircle,
  FileQuestion, UserCheck, Building2, MessageSquareLock, Flag, BadgeCheck, PartyPopper, Eye, EyeOff,
} from 'lucide-react';
import { StatusBadge, ScoreRing } from '../components/index.jsx';
import {
  getReport, getCase, ensureCase, updateCase, isMine, grantDemoAccess,
  scheduleHandover, confirmHandover, cancelHandover, subscribe,
} from '../lib/store.js';
import { compareReports } from '../lib/matching.js';
import { fmtDateTime, norm } from '../lib/utils.js';
import { useEffect } from 'react';

/**
 * MATCH CASE — identification comparison, private ownership verification,
 * simulated human review, and the full handover lifecycle.
 */
export default function MatchDetail() {
  const { lostId, foundId } = useParams();
  const navigate = useNavigate();
  const [tick, setTick] = useState(0);
  useEffect(() => subscribe(() => setTick((t) => t + 1)), []);

  const lost = getReport(lostId);
  const found = getReport(foundId);
  if (!lost || !found) {
    return (
      <div className="empty" style={{ maxWidth: 520, margin: '60px auto' }}>
        <ShieldCheck size={36} />
        <div>Match case not found.</div>
        <Link className="btn ghost mt16" to="/dashboard">Back to dashboard</Link>
      </div>
    );
  }

  const result = compareReports(lost, found);
  const c = ensureCase(lostId, foundId, result.score);
  const iAmOwner = isMine(lostId);
  const iAmFinder = isMine(foundId);

  const stage =
    c.status === 'Rejected' ? 'rejected'
    : c.handover?.status === 'Returned to Owner' ? 'returned'
    : c.status === 'Verified' ? 'handover'
    : c.status === 'Under Review' ? 'review'
    : 'verify';

  return (
    <>
      <Link to="/dashboard" className="report-row" style={{ textDecoration: 'none', color: 'var(--ink-dim)', marginBottom: 18, display: 'inline-flex' }}>
        <ArrowLeft size={14} /> Back to Match Dashboard
      </Link>

      <div className="glass" style={{ padding: 24 }}>
        <div className="match-card">
          <div className="match-photos" style={{ minWidth: 260 }}>
            <div className="ph">
              <img src={lost.photo} alt={lost.itemName} />
              <span className="tag">Lost · {lost.id}</span>
            </div>
            <div className="ph">
              <img src={found.photo} alt={found.itemName} />
              <span className="tag" style={{ color: '#38bdf8' }}>Found · {found.id}</span>
            </div>
          </div>
          <div className="match-body">
            <div className="row between">
              <div>
                <h1 className="section-title" style={{ fontSize: 22, margin: 0, textAlign: 'left' }}>
                  {lost.itemName} <span className="accent">↔</span> {found.itemName}
                </h1>
                <p className="small muted mt8">Case ID {c.id.replace('|', ' / ')} · opened {fmtDateTime(c.createdAt)}</p>
              </div>
              <StatusBadge status={c.status} />
            </div>
            <div className="row" style={{ gap: 20 }}>
              <ScoreRing score={result.score} />
              <div className="col" style={{ gap: 5 }}>
                <span className="report-row"><MapPin size={13} color="#38bdf8" /> {lost.location}</span>
                <span className="report-row"><MapPin size={13} color="#38bdf8" /> {found.location}</span>
                <span className="report-row"><CalendarClock size={13} color="#a78bfa" /> Lost {fmtDateTime(lost.dateTime)}</span>
                <span className="report-row"><CalendarClock size={13} color="#a78bfa" /> Found {fmtDateTime(found.dateTime)}</span>
                <span className="report-row mt8"><Cpu size={13} color="#f472b6" /> Demo Matching — no AI vision configured</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* evidence dimensions */}
      <div className="grid cols2 mt24" style={{ alignItems: 'start' }}>
        <div className="glass">
          <h3 className="card-title">Evidence breakdown</h3>
          <p className="card-sub">Why this pair scored {result.score}% — every dimension is transparent.</p>
          <div className="mt16">
            {result.dimensions.map((d) => (
              <div key={d.key} className="dim-row">
                <span className="dim-label">{d.label}</span>
                <div className="dim-bar"><i style={{ width: `${Math.round((d.score ?? 0) * 100)}%`, opacity: d.score == null ? 0.15 : 1 }} /></div>
                <span className="dim-pct">{d.score == null ? '—' : `${Math.round(d.score * 100)}%`}</span>
              </div>
            ))}
          </div>
          <div className="col mt16" style={{ gap: 6 }}>
            {result.dimensions.filter((d) => d.note).map((d) => (
              <span key={d.key} className="small muted" style={{ display: 'flex', gap: 8 }}>
                <b style={{ color: 'var(--ink-dim)' }}>{d.label}:</b> {d.note}
              </span>
            ))}
          </div>
        </div>

        <div className="col">
          <Timeline stage={stage} caseData={c} lost={lost} found={found} />

          {/* demo access */}
          {!iAmOwner && !iAmFinder && (
            <div className="glass">
              <h3 className="card-title"><Eye size={15} /> Demo access</h3>
              <p className="small muted" style={{ lineHeight: 1.6, marginTop: 6 }}>
                There are no accounts in demo mode. To try the verification and handover flows, act as one of the parties.
              </p>
              <div className="row mt16">
                <button className="btn sm" onClick={() => { grantDemoAccess(lostId); setTick((t) => t + 1); }}>
                  <UserCheck size={13} /> Act as the owner
                </button>
                <button className="btn sm" onClick={() => { grantDemoAccess(foundId); setTick((t) => t + 1); }}>
                  <UserCheck size={13} /> Act as the finder
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* stage: verification */}
      {stage === 'verify' && (
        <VerificationStage key={`v${tick}`} lost={lost} found={found} caseData={c} iAmOwner={iAmOwner} refresh={() => setTick((t) => t + 1)} />
      )}
      {stage === 'review' && <ReviewStage lost={lost} found={found} caseData={c} refresh={() => setTick((t) => t + 1)} />}
      {stage === 'handover' && (
        <HandoverStage lost={lost} found={found} caseData={c} iAmOwner={iAmOwner} iAmFinder={iAmFinder} refresh={() => setTick((t) => t + 1)} />
      )}
      {stage === 'returned' && <ReturnedStage lost={lost} found={found} caseData={c} />}
      {stage === 'rejected' && (
        <div className="glass mt24" style={{ borderColor: 'rgba(248,113,113,0.35)' }}>
          <div className="row" style={{ gap: 12 }}>
            <XCircle size={22} color="#f87171" />
            <div>
              <h3 className="card-title">Claim rejected</h3>
              <p className="small muted">{c.review?.note || 'The verification answers did not match the private clues.'}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ------------------------------ verification ------------------------------- */

function VerificationStage({ lost, found, caseData, iAmOwner, refresh }) {
  const [answers, setAnswers] = useState({});
  const [checked, setChecked] = useState(null);
  const [identity, setIdentity] = useState('');

  const clues = lost.privateClues || [];

  function grade() {
    const results = clues.map((clue) => {
      const given = norm(answers[clue.label] ?? '');
      const expected = norm(clue.answer);
      const pass = given && expected && (given.includes(expected) || expected.includes(given));
      return { label: clue.label, pass, expected: clue.answer };
    });
    setChecked(results);
    const passed = results.every((r) => r.pass);
    updateCase(lost.id, found.id, {
      status: 'Under Review',
      claim: {
        claimant: identity,
        answers: results.map((r, i) => ({ label: r.label, pass: r.pass })),
        allPassed: passed,
        submittedAt: new Date().toISOString(),
      },
    });
    refresh();
  }

  return (
    <div className="glass mt24" style={{ borderColor: 'rgba(139,92,246,0.3)' }}>
      <div className="row between">
        <div className="row" style={{ gap: 10 }}>
          <FileQuestion size={20} color="#a78bfa" />
          <div>
            <h3 className="card-title" style={{ margin: 0 }}>Private ownership verification</h3>
            <p className="card-sub">Simulated — no secure backend is configured</p>
          </div>
        </div>
        <span className="chip amber">human review required after</span>
      </div>

      <div className="notice info mt16">
        <ShieldCheck size={15} />
        <span>
          A match is <b>not</b> proof of ownership. Anyone claiming this item must correctly answer the
          questions below, which were generated from the hidden clues in the original lost report. Answers are
          compared privately and never displayed publicly.
        </span>
      </div>

      <div className="mt16">
        <div className="field">
          <label>Claimant name</label>
          <input value={identity} onChange={(e) => setIdentity(e.target.value)} placeholder="Who is claiming the item?" />
        </div>
      </div>

      <div className="mt16">
        {clues.map((clue) => (
          <div key={clue.label} className="quiz-question">
            <p><Lock2 /> {clue.label}</p>
            <input
              value={answers[clue.label] ?? ''}
              onChange={(e) => setAnswers((a) => ({ ...a, [clue.label]: e.target.value }))}
              placeholder="Your answer…"
              style={{ width: '100%', background: 'rgba(6,10,26,0.55)', border: '1px solid var(--stroke-soft)', borderRadius: 10, padding: '10px 13px', color: 'var(--ink)', fontFamily: 'var(--font-body)', fontSize: 13.5, outline: 'none' }}
            />
            {checked && (
              <div className={`quiz-result ${checked.find((r) => r.label === clue.label)?.pass ? 'pass' : 'fail'}`}>
                {checked.find((r) => r.label === clue.label)?.pass
                  ? <><CheckCircle2 size={14} /> Matches the private clue</>
                  : <><XCircle size={14} /> Does not match the private clue</>}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="row mt16">
        <button className="btn primary" onClick={grade} disabled={!identity.trim() || Object.keys(answers).length < clues.length}>
          <ShieldCheck size={15} /> Submit claim for review
        </button>
        {caseData.claim && <span className="small muted">A claim is already under review below.</span>}
      </div>

      {checked && (
        <div className={`notice ${checked.every((r) => r.pass) ? 'info' : 'danger'} mt16`}>
          {checked.every((r) => r.pass)
            ? 'All private clues answered correctly. The claim now moves to human review — verification alone does not authorise a handover.'
            : 'One or more answers did not match the private clues. A human reviewer will adjudicate this claim.'}
        </div>
      )}
    </div>
  );
}

function Lock2() {
  return <MessageSquareLock size={14} color="#a78bfa" style={{ display: 'inline', marginRight: 6, verticalAlign: '-2px' }} />;
}

/* -------------------------------- review ---------------------------------- */

function ReviewStage({ lost, found, caseData, refresh }) {
  const [note, setNote] = useState('');
  const passed = caseData.claim?.allPassed;
  return (
    <div className="glass mt24" style={{ borderColor: 'rgba(251,191,36,0.3)' }}>
      <div className="row between">
        <div className="row" style={{ gap: 10 }}>
          <UserCheck size={20} color="#fbbf24" />
          <div>
            <h3 className="card-title" style={{ margin: 0 }}>Human review — simulated moderator</h3>
            <p className="card-sub">Claim by “{caseData.claim?.claimant}” · {fmtDateTime(caseData.claim?.submittedAt)}</p>
          </div>
        </div>
        <span className="chip amber">Under Review</span>
      </div>

      <div className="mt16 col" style={{ gap: 6 }}>
        {caseData.claim?.answers?.map((a) => (
          <span key={a.label} className="small" style={{ display: 'flex', gap: 8, color: 'var(--ink-dim)' }}>
            {a.pass ? <CheckCircle2 size={13} color="#34d399" /> : <XCircle size={13} color="#f87171" />}
            {a.label}
          </span>
        ))}
      </div>

      <div className="notice warn mt16">
        <ShieldCheck size={15} />
        <span>
          In production this step belongs to a trained moderator (campus security / police desk) with server-side
          access controls and database policies. In this demo it is simulated: anyone can play the reviewer to
          complete the story flow.
        </span>
      </div>

      <div className="field mt16">
        <label>Reviewer note</label>
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Claim matches clues; approved for handover." />
      </div>

      <div className="row mt16">
        <button
          className="btn success"
          disabled={!passed && !note.trim()}
          onClick={() => { updateCase(lost.id, found.id, { status: 'Verified', review: { note, approved: true, at: new Date().toISOString() } }); refresh(); }}
        >
          <BadgeCheck size={15} /> Approve — verified owner
        </button>
        <button
          className="btn danger"
          onClick={() => { updateCase(lost.id, found.id, { status: 'Rejected', review: { note: note || 'Answers did not match private clues.', approved: false, at: new Date().toISOString() } }); refresh(); }}
        >
          <XCircle size={15} /> Reject claim
        </button>
      </div>
    </div>
  );
}

/* -------------------------------- handover --------------------------------- */

const SAFE_PLACES = [
  'Campus Security Office, Main Block',
  'Central Library help desk',
  'City Police Station — Front Desk',
  'Student Affairs Office',
];

function HandoverStage({ lost, found, caseData, iAmOwner, iAmFinder, refresh }) {
  const h = caseData.handover;
  const [loc, setLoc] = useState(SAFE_PLACES[0]);
  const [dt, setDt] = useState('');
  const [notes, setNotes] = useState('');
  const [dispute, setDispute] = useState('');

  if (caseData.status !== 'Verified') return null;

  if (!h) {
    return (
      <div className="glass mt24" style={{ borderColor: 'rgba(52,211,153,0.3)' }}>
        <div className="row between">
          <div className="row" style={{ gap: 10 }}>
            <Handshake size={20} color="#34d399" />
            <div>
              <h3 className="card-title" style={{ margin: 0 }}>Arrange a safe handover</h3>
              <p className="card-sub">Owner verified on {fmtDateTime(caseData.review?.at)}</p>
            </div>
          </div>
          <span className="chip green">Verified Owner</span>
        </div>

        <div className="notice info mt16">
          <MessageSquareLock size={15} />
          <span>
            Contact details are exchanged only through this private channel once the handover is agreed —
            they are never displayed publicly. Agree on a <b>public</b> handover point.
          </span>
        </div>

        <div className="form-grid mt16">
          <div className="field span2">
            <label>Safe public handover location</label>
            <select value={loc} onChange={(e) => setLoc(e.target.value)}>
              {SAFE_PLACES.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          <div className="field span2">
            <label>Proposed date &amp; time</label>
            <input type="datetime-local" value={dt} onChange={(e) => setDt(e.target.value)} />
          </div>
          <div className="field span2">
            <label>Note to the other party (private)</label>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. I will bring the item at the front desk." />
          </div>
        </div>

        <div className="row mt16">
          <button
            className="btn primary"
            disabled={!dt}
            onClick={() => { scheduleHandover(lost.id, found.id, { location: loc, dateTime: dt, notes, initiatedBy: iAmOwner ? 'owner' : 'finder' }); refresh(); }}
          >
            <CalendarClock size={15} /> Schedule handover
          </button>
        </div>
      </div>
    );
  }

  const scheduled = h.status === 'Awaiting Both Confirmations' || h.status === 'Returned to Owner';

  return (
    <div className="glass mt24" style={{ borderColor: 'rgba(52,211,153,0.3)' }}>
      <div className="row between">
        <div className="row" style={{ gap: 10 }}>
          <Handshake size={20} color="#34d399" />
          <div>
            <h3 className="card-title" style={{ margin: 0 }}>Handover tracking</h3>
            <p className="card-sub">Both parties must confirm before the item is marked returned.</p>
          </div>
        </div>
        <StatusBadge status={h.status} />
      </div>

      <dl className="kv mt16">
        <dt>Location</dt><dd><Building2 size={12} color="#34d399" /> {h.location}</dd>
        <dt>Date &amp; time</dt><dd><CalendarClock size={12} color="#a78bfa" /> {fmtDateTime(h.dateTime)}</dd>
        <dt>Finder confirmation</dt>
        <dd>{h.finderConfirmed ? <span className="chip green"><CheckCircle2 size={11} /> Confirmed</span> : <span className="chip amber">Waiting</span>}</dd>
        <dt>Owner confirmation</dt>
        <dd>{h.ownerConfirmed ? <span className="chip green"><CheckCircle2 size={11} /> Confirmed</span> : <span className="chip amber">Waiting</span>}</dd>
        {h.notes ? <><dt>Note</dt><dd>{h.notes}</dd></> : null}
        {h.completedAt ? <><dt>Returned at</dt><dd><BadgeCheck size={12} color="#34d399" /> {fmtDateTime(h.completedAt)}</dd></> : null}
      </dl>

      {scheduled && h.status !== 'Returned to Owner' && (
        <>
          <div className="notice info mt16">
            <MessageSquareLock size={15} />
            <span>
              Handover scheduled by the {h.initiatedBy}. In a live deployment this is where the private
              messaging channel connects finder and verified owner without exposing contact details.
            </span>
          </div>
          <div className="row mt16">
            {iAmFinder || iAmOwner ? (
              <>
                {iAmFinder && !h.finderConfirmed && (
                  <button className="btn success" onClick={() => { confirmHandover(lost.id, found.id, 'finder'); refresh(); }}>
                    <CheckCircle2 size={15} /> Finder: confirm handover done
                  </button>
                )}
                {iAmOwner && !h.ownerConfirmed && (
                  <button className="btn success" onClick={() => { confirmHandover(lost.id, found.id, 'owner'); refresh(); }}>
                    <CheckCircle2 size={15} /> Owner: confirm received
                  </button>
                )}
                {(!iAmFinder || h.finderConfirmed) && (!iAmOwner || h.ownerConfirmed) && (
                  <span className="small muted">Waiting for the other party's confirmation…</span>
                )}
              </>
            ) : (
              <div className="notice warn">
                <EyeOff size={15} />
                <span>Use the Demo access buttons above to act as the finder or owner and confirm the handover.</span>
              </div>
            )}
          </div>

          <div className="field mt24">
            <label>Report a failed / disputed handover</label>
            <div className="row">
              <input value={dispute} onChange={(e) => setDispute(e.target.value)} placeholder="What went wrong?" style={{ flex: 1, background: 'rgba(6,10,26,0.55)', border: '1px solid var(--stroke-soft)', borderRadius: 10, padding: '10px 13px', color: 'var(--ink)', fontFamily: 'var(--font-body)', fontSize: 13.5 }} />
              <button className="btn danger" disabled={!dispute.trim()} onClick={() => { cancelHandover(lost.id, found.id, dispute); refresh(); }}>
                <Flag size={14} /> Raise dispute
              </button>
            </div>
          </div>
        </>
      )}

      {h.status === 'Handover Cancelled' && (
        <div className="notice danger mt16">
          <Flag size={15} />
          <span>Handover cancelled: {h.disputes?.at(-1)?.reason || 'disputed'}. The case returns to review — the item is not marked returned.</span>
        </div>
      )}
    </div>
  );
}

/* -------------------------------- returned --------------------------------- */

function ReturnedStage({ lost, found, caseData }) {
  return (
    <div className="glass mt24 success-hero" style={{ borderColor: 'rgba(52,211,153,0.45)', background: 'linear-gradient(135deg, rgba(52,211,153,0.1), rgba(139,92,246,0.06))' }}>
      <div className="big"><PartyPopper size={38} /></div>
      <h2 className="section-title" style={{ fontSize: 28 }}>Returned to Owner</h2>
      <p className="section-desc">
        {lost.itemName} is back with its verified owner. Both the finder and the owner confirmed the handover
        on {fmtDateTime(caseData.handover?.completedAt)} at {caseData.handover?.location}.
      </p>
      <div className="row" style={{ justifyContent: 'center', margin: '16px 0' }}>
        <span className="chip green">Case {caseData.id.split('|')[0]}</span>
        <span className="chip violet">{lost.id}</span>
        <span className="chip blue">{found.id}</span>
      </div>
      <Link to="/dashboard" className="btn ghost">Back to Match Dashboard</Link>
    </div>
  );
}

/* -------------------------------- timeline --------------------------------- */

function Timeline({ stage, caseData, lost, found }) {
  const h = caseData.handover;
  const steps = [
    { key: 'report', title: 'Reports filed', desc: `Lost ${lost.id} & found ${found.id} submitted.` },
    { key: 'verify', title: 'Ownership verification', desc: 'Private clue questions + human review.', done: ['review', 'handover', 'returned'].includes(stage) },
    { key: 'review', title: 'Human review', desc: caseData.status === 'Rejected' ? 'Claim rejected.' : 'Moderator approves or rejects the claim.', done: ['handover', 'returned'].includes(stage) },
    { key: 'handover', title: 'Safe handover', desc: h ? `${h.location} · ${fmtDateTime(h.dateTime)}` : 'Agree a public place, date and time.', done: stage === 'returned' },
    { key: 'returned', title: 'Returned to owner', desc: 'Marked only after both confirmations.', done: stage === 'returned' },
  ];
  const currentIdx = steps.findIndex((s) => s.key === stage);
  return (
    <div className="glass">
      <h3 className="card-title">Case timeline</h3>
      <div className="timeline mt16">
        {steps.map((s, i) => (
          <div key={s.key} className={`tl-step ${s.done ? 'done' : ''} ${i === currentIdx ? 'current' : ''}`}>
            <span className="tl-dot">{s.done ? <CheckCircle2 size={12} /> : i + 1}</span>
            <b>{s.title}</b>
            <p>{s.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
