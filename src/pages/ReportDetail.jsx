import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapPin, CalendarDays, Tag, Palette, Lock, ShieldCheck, ArrowLeft, KeyRound } from 'lucide-react';
import { StatusBadge } from '../components/index.jsx';
import { getReport, isMine } from '../lib/store.js';
import { fmtDateTime, maskContact } from '../lib/utils.js';

export default function ReportDetail() {
  const { id } = useParams();
  const report = getReport(id);
  if (!report) {
    return (
      <div className="empty" style={{ maxWidth: 520, margin: '60px auto' }}>
        <ShieldCheck size={36} />
        <div>Report not found.</div>
        <Link className="btn ghost mt16" to="/browse">Back to reports</Link>
      </div>
    );
  }
  const mine = isMine(id);
  const isLost = report.type === 'lost';

  return (
    <>
      <Link to="/browse" className="report-row" style={{ textDecoration: 'none', color: 'var(--ink-dim)', marginBottom: 18, display: 'inline-flex' }}>
        <ArrowLeft size={14} /> Back to all reports
      </Link>

      <div className="grid cols2" style={{ gap: 20 }}>
        <div className="glass" style={{ padding: 0, overflow: 'hidden' }}>
          {report.photo ? (
            <img src={report.photo} alt={report.itemName} style={{ width: '100%', display: 'block', aspectRatio: '4/3', objectFit: 'cover' }} />
          ) : (
            <div className="empty" style={{ border: 'none', padding: 60 }}>No photo provided</div>
          )}
          <div style={{ padding: 18 }}>
            <div className="row between">
              <span className={`chip ${isLost ? 'blue' : 'violet'}`}>{isLost ? 'Lost report' : 'Found report'}</span>
              <span className="small muted">{report.id}</span>
            </div>
            <h2 className="section-title" style={{ fontSize: 22, marginTop: 12, textAlign: 'left' }}>{report.itemName}</h2>
            <dl className="kv mt16">
              <dt>Category</dt><dd><span className="chip violet"><Tag size={11} /> {report.category}</span></dd>
              <dt>Colour</dt><dd>{report.colour}{report.brand ? ` · ${report.brand}` : ''}</dd>
              <dt>{isLost ? 'Lost' : 'Found'} at</dt><dd><MapPin size={12} color="#38bdf8" /> {report.location}</dd>
              <dt>{isLost ? 'Lost' : 'Found'} on</dt><dd><CalendarDays size={12} color="#a78bfa" /> {fmtDateTime(report.dateTime)}</dd>
              <dt>Visible marks</dt><dd>{report.visibleMarks || '—'}</dd>
              <dt>Description</dt><dd style={{ lineHeight: 1.6 }}>{report.description}</dd>
            </dl>
          </div>
        </div>

        <div className="col">
          <div className="glass">
            <div className="row between">
              <StatusBadge status={report.status} />
              <span className="small muted">Filed {fmtDateTime(report.createdAt)}</span>
            </div>
            <hr className="divider" />
            <div className="row" style={{ gap: 10 }}>
              <Lock size={15} color="#a78bfa" />
              <div className="small" style={{ lineHeight: 1.6 }}>
                <b>Contact details are private.</b> The {isLost ? 'finder' : 'owner'} — once verified — can reach you
                through the platform's private handover channel. Nothing is shown publicly.
              </div>
            </div>
            {mine && (
              <>
                <hr className="divider" />
                <div className="row" style={{ gap: 10 }}>
                  <KeyRound size={15} color="#34d399" />
                  <div className="small" style={{ lineHeight: 1.6 }}>
                    <b>You filed this report</b> — your stored contact: <code>{maskContact(report.contact)}</code>.
                    {isLost && report.privateClues.length ? ` ${report.privateClues.length} private verification clue(s) on file (hidden).` : ''}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="glass">
            <h3 className="card-title">What happens next</h3>
            <p className="small muted" style={{ lineHeight: 1.65 }}>
              {isLost
                ? 'This report is now Searching. The Match Dashboard continuously compares it against every found report and surfaces possible matches with an explainable similarity score.'
                : 'This item is Waiting for Possible Match. When the owner reports the loss, they must pass private verification before any handover is arranged — finders never hand items to unverified claimants.'}
            </p>
            <Link to="/dashboard" className="btn primary sm mt16" style={{ alignSelf: 'flex-start' }}>Open Match Dashboard</Link>
          </div>

          {report.photo && report.colour && (
            <div className="glass">
              <h3 className="card-title">Match evidence</h3>
              <div className="row" style={{ gap: 6 }}>
                <span className="chip"><Palette size={11} /> {report.colour}</span>
                {report.brand ? <span className="chip blue">{report.brand}</span> : null}
                <span className="chip green"><ShieldCheck size={11} /> Verified fields</span>
              </div>
              <p className="small muted mt8" style={{ lineHeight: 1.6 }}>
                Image AI is not configured in this build, so photo evidence is shown for human comparison only.
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
