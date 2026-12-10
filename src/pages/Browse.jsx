import React, { useState, useEffect } from 'react';
import { FolderOpen, Search } from 'lucide-react';
import { ReportCard } from '../components/index.jsx';
import { listReports, subscribe } from '../lib/store.js';

export default function Browse() {
  const [tab, setTab] = useState('lost');
  const [q, setQ] = useState('');
  const [tick, setTick] = useState(0);
  useEffect(() => subscribe(() => setTick((t) => t + 1)), []);

  const all = listReports(tab);
  const filtered = q
    ? all.filter((r) => `${r.itemName} ${r.location} ${r.description} ${r.category}`.toLowerCase().includes(q.toLowerCase()))
    : all;

  return (
    <>
      <div className="section-head" style={{ marginBottom: 26 }}>
        <div className="section-eyebrow"><FolderOpen size={12} /> All reports</div>
        <h1 className="section-title">Browse <span className="accent">Reports</span></h1>
        <p className="section-desc">Public listings of lost and found items. Contact details are always private.</p>
      </div>

      <div className="row between" style={{ marginBottom: 22, flexWrap: 'wrap', gap: 10 }}>
        <div className="tabs">
          <button className={`tab${tab === 'lost' ? ' active' : ''}`} onClick={() => setTab('lost')}>Lost items ({listReports('lost').length})</button>
          <button className={`tab${tab === 'found' ? ' active' : ''}`} onClick={() => setTab('found')}>Found items ({listReports('found').length})</button>
        </div>
        <div style={{ position: 'relative' }}>
          <Search size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-faint)' }} />
          <input
            value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…"
            style={{ paddingLeft: 32, background: 'rgba(6,10,26,0.55)', border: '1px solid var(--stroke-soft)', borderRadius: 10, padding: '9px 12px 9px 32px', color: 'var(--ink)', fontFamily: 'var(--font-body)', fontSize: 13.5, outline: 'none', width: 220 }}
          />
        </div>
      </div>

      {!filtered.length ? (
        <div className="empty">
          <FolderOpen size={36} />
          <div>No {tab} reports{q ? ' matching your search' : ''} yet.</div>
        </div>
      ) : (
        <div className="grid cols3">
          {filtered.map((r) => <ReportCard key={r.id} report={r} />)}
        </div>
      )}
    </>
  );
}
