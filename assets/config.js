/* ============================================================================
   DEPLOYMENT CONFIG – the only file you need to edit to connect n8n.

   N8N_BASE_URL: your n8n PRODUCTION webhook base, WITHOUT a trailing slash and
                 WITHOUT the endpoint name (the app adds viit-chat, viit-handoff-create, ...).
     n8n Cloud example:   https://your-name.app.n8n.cloud/webhook
     Self-hosted example: https://n8n.your-domain.com/webhook
   It must be https:// – the site on Vercel is https, and browsers block calls to http.

   While N8N_BASE_URL is the placeholder, the site runs in DEMO mode (offline sample data).
   Every workflow must be Active/Published in n8n, and each Webhook node keeps
   "Allowed Origins" = * (already set in the provided workflow JSON).
   ========================================================================== */
var N8N_BASE_URL = 'https://vishnu007.app.n8n.cloud/webhook/';

window.VIIT_CONFIG = {
  mode: /YOUR-N8N-INSTANCE/.test(N8N_BASE_URL) ? 'demo' : 'live',
  baseUrl: N8N_BASE_URL,
  // NEVER put real staff keys here: this file is public on the website.
  // Staff sign in with email/phone + password (workflow 5); n8n hands their key back after verifying them.
  counsellorKey: '',
  adminKey: ''
};
