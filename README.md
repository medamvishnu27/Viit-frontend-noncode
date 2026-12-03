# VIIT Admissions – Web UI

Static front-end (HTML/CSS/JS, no build step) for the VIIT no-code admissions agent.
It talks to four n8n workflows over webhooks.

| Role | Page | What it does |
|---|---|---|
| Everyone | `index.html` | Sign-in with role selection |
| Student | `student.html` | AI FAQ assistant, request a counsellor, check ticket |
| Student | `apply.html` | Upload certificates (AI pre-check), track status |
| Counsellor | `counsellor.html` | Reply to handoff tickets |
| Counsellor / Admin | `documents.html` | Approve / reject / request documents |
| Admin | `admin.html` | Dashboard, FAQ approval, chat logs |

## Connect n8n

Edit **one line** in `assets/config.js`:

```js
var N8N_BASE_URL = 'https://your-name.app.n8n.cloud/webhook';
```

- Use the **production** webhook base (`/webhook`, not `/webhook-test`), no trailing slash.
- Every workflow must be **Active / Published**.
- Each Webhook node keeps **Allowed Origins = `*`** (already set in the workflow JSON), or set it to your Vercel domain.
- Staff keys typed on the login page are checked by n8n (`__COUNSELLOR_KEY__`, `__ADMIN_KEY__` in the workflows).

While the URL is the placeholder, the site runs in **DEMO** mode (sample data in the browser; keys `demo-counsellor` / `demo-admin`).

## Deploy to Vercel

1. Push this folder to its own GitHub repo.
2. On vercel.com → **Add New → Project** → import the repo.
3. Framework preset: **Other**. Build command: *empty*. Output directory: *empty* (root).
4. **Deploy**. Every `git push` redeploys automatically.

## Run locally

```bash
npx serve .        # or: python -m http.server 8080
```
