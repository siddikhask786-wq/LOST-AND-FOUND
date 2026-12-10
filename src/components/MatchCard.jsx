import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CircleAlert, MinusCircle, ArrowRight, MapPin, CalendarClock, Cpu } from 'lucide-react';
import { ScoreRing, StatusBadge } from './UI.jsx';

const reasonIcon = { ok: CheckCircle2, partial: MinusCircle, bad: CircleAlert };
const reasonColor = { ok: '#34d399', partial: '#fbbf24', bad: '#f87171' };

/**
 * A comparison card on the AI Match Dashboard.
 * The engine label is always honest: "Demo Matching" unless an AI service is configured.
 */
export default function MatchCard({ lost, found, result, caseData }) {
  const topReasons = result.reasons.filter((r) => r.ok !== 'partial' || true).slice(0, 5);
  return (
    <article className="glass hoverable match-card">
      <div className="match-photos">
        <div className="ph">
          <img src={lost.photo} alt={`Lost: ${lost.itemName}`} />
          <span className="tag">Lost report</span>
        </div>
        <div className="ph">
          <img src={found.photo} alt={`Found: ${found.itemName}`} />
          <span className="tag" style={{ color: '#38bdf8' }}>Found report</span>
        </div>
      </div>

      <div className="match-body">
        <div className="row between">
          <div>
            <h3 className="card-title">{lost.itemName} ↔ {found.itemName}</h3>
            <p className="card-sub">{lost.id} &nbsp;vs&nbsp; {found.id}</p>
          </div>
          <StatusBadge status={caseData?.status || 'Suggested'} />
        </div>

        <div className="row" style={{ gap: 18 }}>
          <ScoreRing score={result.score} />
          <div className="col" style={{ gap: 4 }}>
            <span className="report-row"><MapPin size={13} color="#38bdf8" /> {lost.location}</span>
            <span className="report-row"><CalendarClock size={13} color="#a78bfa" /> Lost {new Date(lost.dateTime).toLocaleDateString()} · Found {new Date(found.dateTime).toLocaleDateString()}</span>
            <span className="report-row" style={{ marginTop: 4 }}><Cpu size={13} color="#f472b6" /> Demo Matching (rule-based, no AI service configured)</span>
          </div>
        </div>

        <div className="match-reasons">
          {topReasons.map((r, i) => {
            const Icon = reasonIcon[r.ok === true ? 'ok' : r.ok === 'partial' ? 'partial' : 'bad'] || MinusCircle;
            const color = r.ok === true ? reasonColor.ok : r.ok === 'partial' ? reasonColor.partial : reasonColor.bad;
            return (
              <div key={i} className={`match-reason ${r.ok === true ? 'ok' : r.ok === 'partial' ? 'partial' : 'bad'}`}>
                <Icon size={14} className="ri" color={color} />
                <span><b>{r.label}:</b> {r.detail}</span>
              </div>
            );
          })}
        </div>

        <Link to={`/matches/${lost.id}/${found.id}`} className="btn primary sm" style={{ alignSelf: 'flex-start', marginTop: 6 }}>
          Open Match Case <ArrowRight size={14} />
        </Link>
      </div>
    </article>
  );
}
