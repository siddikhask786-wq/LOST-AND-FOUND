// ---------------------------------------------------------------------------
// Service configuration status. This app is honest about what is real:
// Supabase, AI vision and mapping are all UNCONFIGURED in this build, so the
// UI shows a "Demo Mode" banner and labels matching as "Demo Matching".
// To enable the real services, fill the env vars below and implement the
// marked stubs. Nothing silently pretends to be a live service.
// ---------------------------------------------------------------------------

const env = import.meta.env || {};

export const services = {
  database: {
    name: 'Supabase',
    configured: Boolean(env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY),
    note: 'Reports are stored in this browser (localStorage). Demo data only.',
  },
  vision: {
    name: 'AI Vision',
    configured: Boolean(env.VITE_AI_VISION_URL && env.VITE_AI_VISION_KEY),
    note: 'No image comparison service is configured. Matches use transparent text rules (Demo Matching).',
  },
  map: {
    name: 'Map / Geocoding',
    configured: Boolean(env.VITE_MAP_KEY),
    note: 'No map service is configured. Location matching compares location names.',
  },
  auth: {
    name: 'Supabase Auth',
    configured: Boolean(env.VITE_SUPABASE_URL),
    note: 'No accounts. Demo access lets you act as the owner or finder of a report.',
  },
};

export const anyConfigured = Object.values(services).some((s) => s.configured);
