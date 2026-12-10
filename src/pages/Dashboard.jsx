import React, { useMemo, useState, useEffect } from 'react';
import { ScanSearch, Cpu, SlidersHorizontal, TrendingUp, Info } from 'lucide-react';
import { MatchCard } from '../components/index.jsx';
import { listReports, getCase, ensureCase, subscribe, getStats } from '../lib/store.js';
import { compareReports } from '../lib/matching.js';
import { services } from '../lib/services.js';

/**
 * AI MATCH DASHBOARD (Demo Matching)
 * Computes every lost × found pair with the rule-based engine, sorts by
 * score, and renders comparison cards. Image similarity is only claimed
 * when a vision service is configured — it is not, so photos are shown for
 * side-by-side human review.
 */
export default function Dashboard() {
  const [tick, setTick] = useState(0);
  const [minScore, setMinScore] = useState(35);
  useEffect(() => subscribe(() => setTick((t) => t + 1)), []);

  const pairs = useMemo(() => {
    const lost = listReports('lost');
    const found = listReports('found');
    const out = [];
    lost.forEach((l) => {
      found.forEach((f) => {
        const result = compareReports(l, f);
        if (result.score >= 25) {
          ensureCase(l.id, f.id, result.score);
          out.push({ lost: l, found: f, result, caseData: getCase(l.id, f.id) });
        }
      });
    });
    return out.sort((a, b) => b.result.score - a.result.score);
  }, [tick]);

  const visible = pairs.filter((p) => p.result.score >= minScore);
  const stats = getStats();

  const strong = pairs.filter((p) => p.result.score >= 65).length;

  return (
    <>
      <div className="section-head" style={{ marginBottom: 26 }}>
        <div className="section-eyebrow"><ScanSearch size={12} /> AI Match Dashboard</div>
        <h1 className="section-title">Possible <span className="accent">Matches</span></h1>
        <p className="section-desc">
          Every lost report is compared with every found report across category, name, colour, brand, description,
          location and timing. A suggestion is never treated as proof of ownership.
        </p>
      </div>

      <div className="notice warn" style={{ marginBottom: 24 }}>
        <Cpu size={15} />
        <span>
          <b>Demo Matching.</b> {services.vision.note} No result on this page is produced by image recognition.
          When an AI vision service is configured, its similarity joins the same scoring pipeline.
        </span>
      </div>

      <div className="grid cols4" style={{ marginBottom: 26 }}>
        <div className="glass stat-card">
          <div className="chip violet"><ScanSearch size={13} /></div>
          <div className="stat-value violet">{pairs.length}</div>
          <div className="stat-label">Match candidates analysed</div>
        </div>
        <div className="glass stat-card">
          <div className="chip green"><TrendingUp size={13} /></div>
          <div className="stat-value violet">{strong}</div>
          <div className="stat-label">Strong matches (65%+)</div>
        </div>
        <div className="glass stat-card">
          <div className="chip blue"><Info size={13} /></div>
          <div className="stat-value violet">{stats.verified}</div>
          <div className="stat-label">Cases under verification</div>
        </div>
        <div className="glass stat-card">
          <div className="chip amber"><SlidersHorizontal size={13} /></div>
          <div className="stat-value violet">{minScore}%</div>
          <div className="stat-label">Current score filter</div>
        </div>
      </div>

      <div className="row between" style={{ marginBottom: 22 }}>
        <div className="row" style={{ gap: 8 }}>
          <span className="small muted"><SlidersHorizontal size={13} /> Minimum score</span>
          <input
            type="range" min={25} max={80} step={5} value={minScore}
            onChange={(e) => setMinScore(Number(e.target.value))}
            style={{ accentColor: '#8b5cf6', width: 150 }}
          />
        </div>
        <span className="small muted">Showing {visible.length} of {pairs.length} candidates</span>
      </div>

      {!visible.length ? (
        <div className="empty">
          <ScanSearch size={36} />
          <div>No match candidates above {minScore}% yet.</div>
          <div className="small mt8">File more reports — matching runs automatically.</div>
        </div>
      ) : (
        <div className="col" style={{ gap: 20 }}>
          {visible.map((p) => (
            <MatchCard key={`${p.lost.id}-${p.found.id}`} lost={p.lost} found={p.found} result={p.result} caseData={p.caseData} />
          ))}
        </div>
      )}
    </>
  );
}
