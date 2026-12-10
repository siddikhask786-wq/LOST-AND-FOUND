import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Fingerprint, FileSearch, Camera, ArrowRight, ScanSearch, Clock } from 'lucide-react';
import { ReportCard } from '../components/index.jsx';
import { myReports, subscribe, listReports, getDb, ensureCase, compareReports } from '../lib/store.js';
import { StatusBadge } from '../components/index.jsx';
import { fmtDateTime } from '../lib/utils.js';
import { compareReports as cr } from '../lib/matching.js';

export default function MyReports() {
  const [tick, setTick] = useState(0);
  useEffect(() => subscribe(() => setTick((t) => t + 1)), []);

  const mine = myReports();

  if (!mine.length) {
    return (
      <>
        <div className="section-head" style={{ marginBottom: 26 }}>
          <div className="section-eyebrow"><Fingerprint size={12} /> My reports</div>
          <h1 className="section-title">Your <span className="accent">Reports</span></h1>
        </div>
        <div className="empty">
          <Fingerprint size={36} />
          <div>No reports from this browser yet.</div>
          <p className="small muted" style={{ maxWidth: 360 }}>
            Reports you file are stored locally in this browser. To try the matching and verification flows
            with the seed data, use the "Demo access" buttons on any Match Case page.
          </p>
          <div className="row" style={{ justifyContent: 'center', marginTop: 14 }}>
            <Link to="/report-lost" className="btn primary sm"><FileSearch size={14} /> Report lost</Link>
            <Link to="/report-found" className="btn sm"><Camera size={14} /> Report found</Link>
          </div>
        </div>
      </>
    );
  }

  const lost = mine.filter((r) => r.type === 'lost');
  const found = mine.filter((r) => r.type === 'found');

  return (
    <>
      <div className="section-head" style={{ marginBottom: 26 }}>
        <div className="section-eyebrow"><Fingerprint size={12} /> My reports</div>
        <h1 className="section-title">Your <span className="accent">Reports</span></h1>
        <p className="section-desc">Reports filed from this browser. Contact details are private.</p>
      </div>

      {lost.length > 0 && (
        <>
          <h2 className="section-title" style={{ fontSize: 18, marginBottom: 14 }}><FileSearch size={16} /> Lost items you reported</h2>
          <div className="grid cols3">
            {lost.map((r) => <ReportCard key={r.id} report={r} footer={
              <div className="col" style={{ gap: 6 }}>
                <Link className="btn sm" to={`/report/${r.id}`}>View <ArrowRight size={12} /></Link>
                <Link className="btn sm ghost" to="/dashboard"><ScanSearch size={12} /> Find matches</Link>
              </div>
            } />)}
          </div>
        </>
      )}

      {found.length > 0 && (
        <div className="mt32">
          <h2 className="section-title" style={{ fontSize: 18, marginBottom: 14 }}><Camera size={16} /> Found items you reported</h2>
          <div className="grid cols3">
            {found.map((r) => <ReportCard key={r.id} report={r} />)}
          </div>
        </div>
      )}

      <div className="glass mt32">
        <div className="row between">
          <h3 className="card-title"><Clock size={15} /> Case activity</h3>
          <Link to="/dashboard" className="btn sm ghost"><ScanSearch size={13} /> Dashboard</Link>
        </div>
        <p className="small muted mt8">Open a match case to see the timeline, verify ownership, and schedule a handover.</p>
        <div className="col mt16" style={{ gap: 10 }}>
          {mine.map((r) => <ActivityRow key={r.id} report={r} />)}
        </div>
      </div>
    </>
  );
}

function ActivityRow({ report }) {
  return (
    <div className="dim-row">
      <span className={`chip ${report.type === 'lost' ? 'blue' : 'violet'}`} style={{ minWidth: 70 }}>{report.type === 'lost' ? 'Lost' : 'Found'}</span>
      <span className="small" style={{ flex: 1 }}><b>{report.itemName}</b> · {report.id}</span>
      <StatusBadge status={report.status} />
      <span className="small muted">{fmtDateTime(report.updatedAt)}</span>
    </div>
  );
}
