import React from 'react';
import { CheckCircle2, Clock, ShieldCheck, XCircle, Search, PackageCheck } from 'lucide-react';

const STATUS_MAP = {
  Searching: ['st-searching', Search],
  'Waiting for Possible Match': ['st-waiting', Clock],
  'Returned to Owner': ['st-returned', PackageCheck],
  Suggested: ['st-suggested', Search],
  'Claim Submitted': ['st-review', Clock],
  'Under Review': ['st-review', Clock],
  Verified: ['st-verified', ShieldCheck],
  Rejected: ['st-rejected', XCircle],
  'Closed — Returned': ['st-returned', PackageCheck],
  'Awaiting Both Confirmations': ['st-review', Clock],
  'Handover Scheduled': ['st-review', Clock],
  'Handover Cancelled': ['st-rejected', XCircle],
  Pending: ['st-pending', Clock],
  Confirmed: ['st-confirmed', CheckCircle2],
};

export function StatusBadge({ status }) {
  const [cls, Icon] = STATUS_MAP[status] || ['st-pending', Clock];
  return (
    <span className={`status-badge ${cls}`}>
      <span className="dot" />
      {Icon ? <Icon size={11} /> : null}
      {status}
    </span>
  );
}

export function ScoreRing({ score, size = 92, label = 'score' }) {
  const r = 38;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, score));
  const color = pct >= 70 ? '#34d399' : pct >= 45 ? '#a78bfa' : '#6b759c';
  return (
    <div className="score-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 90 90">
        <circle cx="45" cy="45" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
        <circle
          cx="45" cy="45" r={r} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c - (c * pct) / 100}
          style={{ transition: 'stroke-dashoffset 0.8s ease', filter: `drop-shadow(0 0 6px ${color}66)` }}
        />
      </svg>
      <div className="val" style={{ fontSize: size * 0.23 }}>
        {pct}
        <small>{label}</small>
      </div>
    </div>
  );
}

export function Field({ label, required, error, hint, children, span }) {
  return (
    <div className={`field${error ? ' invalid' : ''}${span === 2 ? ' span2' : ''}`}>
      <label>
        {label} {required ? <span className="req">*</span> : null}
      </label>
      {children}
      {error ? <span className="error">{error}</span> : hint ? <span className="hint">{hint}</span> : null}
    </div>
  );
}
