import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, CalendarDays, Tag, Palette, ShieldAlert } from 'lucide-react';
import { StatusBadge } from './UI.jsx';
import { fmtDateTime, publicReport } from '../lib/store.js';

export default function ReportCard({ report, footer }) {
  const r = publicReport(report);
  return (
    <div className="glass hoverable report-card">
      {r.photo ? <img className="report-photo" src={r.photo} alt={r.itemName} /> : null}
      <div className="row between">
        <StatusBadge status={r.status} />
        <span className="chip">{r.id}</span>
      </div>
      <div>
        <h3 className="report-name mt0">{r.itemName}</h3>
        <div className="report-meta mt8">
          <span className="chip violet"><Tag size={11} /> {r.category}</span>
          {r.colour ? <span className="chip"><Palette size={11} /> {r.colour}</span> : null}
          {r.brand ? <span className="chip blue">{r.brand}</span> : null}
        </div>
      </div>
      <div className="col" style={{ gap: 6 }}>
        <div className="report-row"><MapPin size={13} color="#38bdf8" /> {r.location}</div>
        <div className="report-row"><CalendarDays size={13} color="#a78bfa" /> {fmtDateTime(r.dateTime)}</div>
      </div>
      <p className="report-desc">{r.description}</p>
      <div className="row between" style={{ marginTop: 'auto' }}>
        <span className="report-row"><ShieldAlert size={12} /> Contact kept private</span>
        {footer ?? <Link className="btn sm ghost" to={`/report/${r.id}`}>View details</Link>}
      </div>
    </div>
  );
}
