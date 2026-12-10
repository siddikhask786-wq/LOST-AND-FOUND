import React from 'react';
import { Link } from 'react-router-dom';
import { Search, ShieldCheck, Info, GitBranch, Trophy } from 'lucide-react';
import { services } from '../lib/services.js';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <div className="row" style={{ gap: 10 }}>
            <div className="brand-badge" style={{ width: 34, height: 34, borderRadius: 10 }}><Search size={17} /></div>
            <div>
              <b style={{ fontFamily: 'var(--font-display)' }}>LOST &amp; FOUND DETECTIVE</b>
              <div className="small muted">Lost something? Let's find its way home.</div>
            </div>
          </div>
          <p className="small muted" style={{ marginTop: 14, maxWidth: 300, lineHeight: 1.6 }}>
            An AI-assisted platform that connects people who lost belongings with people who found them —
            matching, verifying ownership and coordinating a safe handover.
          </p>
        </div>
        <div>
          <h4>Platform</h4>
          <ul>
            <li><Link to="/report-lost">Report Lost Item</Link></li>
            <li><Link to="/report-found">Report Found Item</Link></li>
            <li><Link to="/dashboard">AI Match Dashboard</Link></li>
            <li><Link to="/browse">Browse Reports</Link></li>
            <li><Link to="/my-reports">My Reports</Link></li>
          </ul>
        </div>
        <div>
          <h4>Trust &amp; Safety</h4>
          <ul>
            <li><a href="#how">How verification works</a></li>
            <li><a href="#how">Safe handover protocol</a></li>
            <li><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><ShieldCheck size={13} color="#34d399" /> Contacts stay private</span></li>
            <li><span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Trophy size={13} color="#a78bfa" /> Hackathon build</span></li>
          </ul>
        </div>
        <div>
          <h4>Service status</h4>
          <ul>
            {Object.values(services).map((s) => (
              <li key={s.name} title={s.note}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <span className="dot" style={{ width: 6, height: 6, borderRadius: 6, background: s.configured ? '#34d399' : '#fbbf24' }} />
                  {s.name}: {s.configured ? 'live' : 'demo'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} Lost &amp; Found Detective — hackathon demo.</span>
        <span className="row" style={{ gap: 6 }}>
          <Info size={12} /> Demo mode: local data only.
          <GitBranch size={12} /> React + Vite.
        </span>
      </div>
    </footer>
  );
}
