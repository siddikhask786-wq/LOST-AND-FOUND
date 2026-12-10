import React, { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search, ScanSearch, MapPin, ShieldCheck, Handshake, ArrowRight, Sparkles,
  FileSearch, Camera, Bot, Timer, PackageCheck, TrendingUp, Heart, Lock, Building,
} from 'lucide-react';
import { getStats, subscribe, listReports } from '../lib/store.js';
import { publicReport } from '../lib/store.js';

const FLOW = [
  { icon: FileSearch, label: 'Lost report' },
  { icon: Camera, label: 'Found report' },
  { icon: Bot, label: 'AI identify' },
  { icon: MapPin, label: 'Location match' },
  { icon: ShieldCheck, label: 'Verify owner' },
  { icon: Handshake, label: 'Safe handover' },
  { icon: PackageCheck, label: 'Returned' },
];

const FEATURES = [
  { icon: ScanSearch, title: 'AI Item Identification', desc: 'Lost and found reports are compared on category, name, colour, brand, description and timing, with an explainable similarity score and reasons for every suggestion.', tint: 'violet' },
  { icon: MapPin, title: 'Location & Time Matching', desc: 'Where was it lost, where was it found, and does the timeline make sense? Every match case shows the location and date reasoning, not just a number.', tint: 'blue' },
  { icon: ShieldCheck, title: 'Private Ownership Verification', desc: 'Claims are tested against hidden identification clues from the original lost report. Answers stay confidential and a human reviews before any return is authorised.', tint: 'green' },
  { icon: Handshake, title: 'Safe Handover System', desc: 'Verified owners and finders agree on a public handover point, date and time. The item is marked returned only when both parties confirm.', tint: 'amber' },
  { icon: Lock, title: 'Privacy by Default', desc: 'Phone numbers, emails and private identification marks are never shown in public listings. Contact stays between the two verified parties.', tint: 'violet' },
  { icon: Timer, title: 'Full Case Tracking', desc: 'A live timeline follows every case from first report to returned-to-owner, including disputes and cancelled handovers.', tint: 'blue' },
];

export default function Home() {
  const [stats, setStats] = useState(getStats());
  const [tick, setTick] = useState(0);
  useEffect(() => subscribe(() => setTick((t) => t + 1)), []);
  useEffect(() => { setStats(getStats()); }, [tick]);

  const recent = useMemo(() => [...listReports('found'), ...listReports('lost')]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3), [tick]);

  return (
    <>
      {/* ------------------------------ hero ------------------------------ */}
      <section className="hero">
        <div>
          <span className="hero-badge"><Sparkles size={13} /> AI-assisted lost &amp; found, with human verification</span>
          <h1>
            Lost something?<br />
            <span className="accent">Let's find its way home.</span>
          </h1>
          <p className="lead">
            Report what you lost, or what you found. The Detective compares reports across name, category,
            colour, brand, description, location and time — then guides both parties through private
            ownership verification and a safe, confirmed handover.
          </p>
          <div className="hero-actions">
            <Link to="/report-lost" className="btn primary lg"><FileSearch size={17} /> Report Lost Item</Link>
            <Link to="/report-found" className="btn lg"><Camera size={17} /> Report Found Item</Link>
            <Link to="/dashboard" className="btn ghost lg"><ScanSearch size={17} /> View Match Dashboard</Link>
          </div>
        </div>

        <div className="hero-visual">
          <div className="glass" style={{ padding: 24 }}>
            <div className="row between">
              <span className="chip violet"><Bot size={12} /> Demo Matching</span>
              <span className="chip">case preview</span>
            </div>
            <div className="match-photos mt16">
              <div className="ph">
                <img src={listReports('lost')[0]?.photo} alt="Lost item" style={{ height: 96, width: '100%', objectFit: 'cover', borderRadius: 10 }} />
                <span className="tag">Lost</span>
              </div>
              <div className="ph">
                <img src={listReports('found')[0]?.photo} alt="Found item" style={{ height: 96, width: '100%', objectFit: 'cover', borderRadius: 10 }} />
                <span className="tag" style={{ color: '#38bdf8' }}>Found</span>
              </div>
            </div>
            <div className="row between mt16">
              <div>
                <b style={{ fontFamily: 'var(--font-display)', fontSize: 15 }}>Possible match</b>
                <div className="small muted">HP Pavilion · Central Library</div>
              </div>
              <span className="chip green" style={{ fontSize: 13, padding: '6px 13px' }}>82% score</span>
            </div>
            <hr className="divider" />
            <div className="small muted" style={{ lineHeight: 1.7 }}>
              ✓ Same category &nbsp; ✓ Colour match &nbsp; ✓ Same location<br />
              ✓ Found 1 day after loss &nbsp; ○ Image AI: not configured
            </div>
          </div>
        </div>
      </section>

      {/* ----------------------------- stats ------------------------------ */}
      <section className="section">
        <div className="grid cols4">
          <StatCard icon={FileSearch} value={stats.lost} label="Lost reports filed" tint="#38bdf8" />
          <StatCard icon={Camera} value={stats.found} label="Found items reported" tint="#a78bfa" />
          <StatCard icon={ShieldCheck} value={stats.verified} label="Owners verified" tint="#34d399" />
          <StatCard icon={PackageCheck} value={stats.returned} label="Items returned home" tint="#fbbf24" />
        </div>
        <p className="small muted center mt16">
          <TrendingUp size={12} /> Live counters from the demo database in this browser (seeded with sample cases).
        </p>
      </section>

      {/* --------------------------- workflow ----------------------------- */}
      <section className="section" id="how">
        <div className="section-head">
          <div className="section-eyebrow">The complete journey</div>
          <h2 className="section-title">From <span className="accent">lost</span> to <span className="accent">back home</span></h2>
          <p className="section-desc">
            Every item travels through the same verified pipeline. No step is skipped, and no AI alone decides ownership.
          </p>
        </div>
        <div className="glass">
          <div className="flow">
            {FLOW.map((s, i) => (
              <React.Fragment key={s.label}>
                {i > 0 && <ChevronDown />}
                <div className="flow-step">
                  <div className="flow-icon"><s.icon size={20} /></div>
                  <b>{s.label}</b>
                </div>
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* --------------------------- features ----------------------------- */}
      <section className="section">
        <div className="section-head">
          <div className="section-eyebrow">Why it works</div>
          <h2 className="section-title">Built for <span className="accent">trust</span>, not just matches</h2>
          <p className="section-desc">
            A match is only the beginning. The hard part is proving ownership and getting the item physically back — safely.
          </p>
        </div>
        <div className="grid cols3">
          {FEATURES.map((f) => (
            <div key={f.title} className="glass hoverable">
              <div className={`chip ${f.tint}`} style={{ marginBottom: 12, padding: '7px 12px' }}>
                <f.icon size={14} />
              </div>
              <h3 className="card-title">{f.title}</h3>
              <p className="small muted" style={{ lineHeight: 1.65 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* --------------------------- how it works steps ------------------- */}
      <section className="section">
        <div className="section-head">
          <div className="section-eyebrow">How it works</div>
          <h2 className="section-title">Four stages, <span className="accent">zero shortcuts</span></h2>
        </div>
        <div className="grid cols2">
          <HowStep
            n="01" icon={Search} title="Report"
            desc="File a lost or found report with a photo, description, location and time. Found items get a Waiting for Possible Match status; lost items are Searching."
          />
          <HowStep
            n="02" icon={Bot} title="Match"
            desc="The matching engine scores every lost/found pair and shows its reasoning. Suggestions are labelled Demo Matching while no AI vision service is configured."
          />
          <HowStep
            n="03" icon={ShieldCheck} title="Verify"
            desc="Only after a match, the claimant answers private questions generated from the hidden clues in the lost report. A human review authorises the return."
          />
          <HowStep
            n="04" icon={Handshake} title="Return"
            desc="Finder and verified owner agree on a safe public handover point and time. Both must confirm before the item is finally marked Returned to Owner."
          />
        </div>
      </section>

      {/* ------------------------- recent activity ------------------------- */}
      <section className="section">
        <div className="section-head">
          <div className="section-eyebrow">Fresh cases</div>
          <h2 className="section-title">Recently on the <span className="accent">detective desk</span></h2>
        </div>
        <div className="grid cols3">
          {recent.map((r) => <MiniReport key={r.id} report={r} />)}
        </div>
        <div className="center mt24">
          <Link to="/browse" className="btn ghost">Browse all reports <ArrowRight size={15} /></Link>
        </div>
      </section>

      {/* ----------------------------- CTA -------------------------------- */}
      <section className="section">
        <div className="glass center" style={{ padding: '48px 28px', background: 'linear-gradient(135deg, rgba(139,92,246,0.12), rgba(56,189,248,0.08))' }}>
          <Building size={30} color="#a78bfa" />
          <h2 className="section-title" style={{ fontSize: 28 }}>Every lost item deserves a way home</h2>
          <p className="section-desc">
            Whether you lost your laptop at the library or found a wallet in the park —
            one report is all it takes to start the search.
          </p>
          <div className="row" style={{ justifyContent: 'center', marginTop: 20 }}>
            <Link to="/report-lost" className="btn primary lg"><Heart size={16} /> I lost something</Link>
            <Link to="/report-found" className="btn lg"><Camera size={16} /> I found something</Link>
          </div>
        </div>
      </section>
    </>
  );
}

function ChevronDown() {
  return (
    <svg className="flow-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ minWidth: 16 }}>
      <path d="M9 18l6-6-6-6" />
    </svg>
  );
}

function StatCard({ icon: Icon, value, label, tint }) {
  return (
    <div className="glass hoverable stat-card">
      <div className="chip" style={{ borderColor: `${tint}55`, color: tint, background: `${tint}18` }}><Icon size={14} /></div>
      <div className="stat-value violet">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

function HowStep({ n, icon: Icon, title, desc }) {
  return (
    <div className="glass hoverable" style={{ display: 'flex', gap: 16 }}>
      <div style={{ position: 'relative', flexShrink: 0 }}>
        <div className="flow-icon" style={{ width: 52, height: 52 }}><Icon size={24} /></div>
        <span className="chip violet" style={{ position: 'absolute', top: -10, right: -14, padding: '2px 7px', fontSize: 10 }}>{n}</span>
      </div>
      <div>
        <h3 className="card-title">{title}</h3>
        <p className="small muted" style={{ lineHeight: 1.65, margin: 0 }}>{desc}</p>
      </div>
    </div>
  );
}

function MiniReport({ report }) {
  const r = publicReport(report);
  return (
    <Link to={`/report/${r.id}`} className="glass hoverable" style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
      <div className="row between">
        <span className={`chip ${r.type === 'lost' ? 'blue' : 'violet'}`}>{r.type === 'lost' ? 'Lost' : 'Found'}</span>
        <span className="small muted">{r.id}</span>
      </div>
      <h3 className="card-title mt16">{r.itemName}</h3>
      <p className="small muted">{r.description.slice(0, 90)}…</p>
      <div className="report-row mt8"><MapPin size={12} color="#38bdf8" /> {r.location.slice(0, 42)}</div>
    </Link>
  );
}
