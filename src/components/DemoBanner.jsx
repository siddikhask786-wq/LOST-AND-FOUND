import React from 'react';
import { TriangleAlert, Sparkles } from 'lucide-react';
import { anyConfigured } from '../lib/services.js';

/**
 * Honest-mode banner: the whole app is a front-end demo. No database, AI
 * vision, maps or auth backend is configured, and we say so.
 */
export default function DemoBanner() {
  if (anyConfigured) return null;
  return (
    <div className="demo-banner" role="status">
      <TriangleAlert size={15} />
      <span>
        <b>Demo Mode</b> — no Supabase, AI vision or map service is configured. Reports are stored
        locally in this browser and matching is rule-based (<b>Demo Matching</b>). Nothing here pretends to be a live AI.
      </span>
      <Sparkles size={14} style={{ marginLeft: 'auto', opacity: 0.7 }} />
    </div>
  );
}
