/* Shared code for the three UIs: settings, API layer (LIVE -> n8n, DEMO -> browser-only), small helpers. */
(function () {
  var DEFAULTS = { mode: 'demo', baseUrl: 'http://localhost:5678/webhook', counsellorKey: '', adminKey: '' };
  var DEMO_KEYS = { counsellor: 'demo-counsellor', admin: 'demo-admin' };

  function cfg() {
    var c = Object.assign({}, DEFAULTS, window.VIIT_CONFIG || {});
    try { Object.assign(c, JSON.parse(localStorage.getItem('viit_cfg') || '{}')); } catch (e) {}
    return c;
  }
  function saveCfg(c) { try { localStorage.setItem('viit_cfg', JSON.stringify(c)); } catch (e) {} }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function fmt(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    return isNaN(d) ? String(iso) : d.toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
  function toast(msg, ms) {
    var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, ms || 2600);
  }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* ------------------------------ LIVE (n8n) ------------------------------ */
  function baseOf(c) { return c.baseUrl.trim().replace(/\/+$/, '').replace(/\/viit-[a-z-]+$/i, '').replace(/\/+$/, ''); }
  async function upload(path, fields, file) {
    var c = cfg(), url = baseOf(c) + '/' + path;
    try {
      var fd = new FormData();
      Object.keys(fields).forEach(function (k) { if (fields[k] !== undefined && fields[k] !== null) fd.append(k, fields[k]); });
      fd.append('file', file, file.name);
      var res = await fetch(url, { method: 'POST', body: fd });
      try { return await res.json(); }
      catch (e) { return { ok: false, error: 'n8n replied with HTTP ' + res.status + ' and no JSON. Is workflow 4 Active (published)? URL: ' + url }; }
    } catch (e) {
      return { ok: false, error: 'Cannot reach n8n at ' + url + ' (' + e.message + '). Is workflow 4 published and the base URL right?' };
    }
  }
  async function http(method, path, query, body) {
    var c = cfg();
    var url = baseOf(c) + '/' + path;
    if (query) {
      var qs = Object.keys(query).filter(function (k) { return query[k] !== undefined && query[k] !== ''; })
        .map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(query[k]); }).join('&');
      if (qs) url += '?' + qs;
    }
    try {
      var res = await fetch(url, {
        method: method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined
      });
      var data;
      try { data = await res.json(); }
      catch (e) { return { ok: false, error: 'n8n replied with HTTP ' + res.status + ' and no JSON. Is the workflow Active (published)? URL: ' + url }; }
      if (!res.ok && data && data.ok === undefined) data = { ok: false, error: 'HTTP ' + res.status + (data.message ? ': ' + data.message : '') };
      return data;
    } catch (e) {
      return { ok: false, error: 'Cannot reach n8n at ' + c.baseUrl + ' (' + e.message + '). Check n8n is running, the URL in Settings, and CORS (docs/02-SETUP-GUIDE.md).' };
    }
  }
  var LIVE = {
    chat: function (q, sid) { return http('POST', 'viit-chat', null, { question: q, session_id: sid }); },
    createTicket: function (t) { return http('POST', 'viit-handoff-create', null, t); },
    ticketStatus: function (id, contact) { return http('GET', 'viit-handoff-status', { ticket_id: id, contact: contact }); },
    listTickets: function (key, status) { return http('GET', 'viit-handoff-list', { key: key, status: status || 'all' }); },
    replyTicket: function (key, p) { return http('POST', 'viit-handoff-reply', null, Object.assign({ key: key }, p)); },
    adminFaqs: function (key) { return http('GET', 'viit-admin-faqs', { key: key }); },
    saveFaq: function (key, faq) { return http('POST', 'viit-admin-faq-save', null, { key: key, faq: faq }); },
    stats: function (key) { return http('GET', 'viit-admin-stats', { key: key }); },
    docSubmit: function (fields, file) { return upload('viit-doc-submit', fields, file); },
    docStatus: function (appId, contact) { return http('GET', 'viit-doc-status', { application_id: appId, contact: contact }); },
    docStaff: function (key, action, payload) { return http('POST', 'viit-doc-staff', null, Object.assign({ key: key, action: action }, payload || {})); },
    login: function (identifier, password, role) { return http('POST', 'viit-auth-login', null, { identifier: identifier, password: password, role: role }); },
    register: function (p) { return http('POST', 'viit-auth-register', null, p); }
  };

  var DOC_TYPES = [['ssc', 'SSC / 10th marks memo'], ['inter', 'Intermediate / 12th marks memo'], ['diploma', 'Diploma marks memo'],
    ['tc', 'Transfer certificate (TC)'], ['hall_ticket', 'Entrance hall ticket'], ['rank_card', 'Entrance rank card'],
    ['caste', 'Caste / community certificate'], ['income', 'Income certificate'], ['residence', 'Residence / local-area certificate'],
    ['aadhaar', 'Aadhaar card'], ['photo', 'Passport photo'], ['other', 'Other document']];
  function docLabel(k) { var f = DOC_TYPES.filter(function (x) { return x[0] === k; })[0]; return f ? f[1] : ''; }

  /* ------------------------ DEMO (browser only) --------------------------- */
  function db() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem('viit_demo_db') || 'null'); } catch (e) {}
    if (!d) { d = { faqs: JSON.parse(JSON.stringify(window.VIIT_DEMO_FAQS || [])), logs: [], tickets: [] }; dbSave(d); }
    return d;
  }
  function dbSave(d) { try { localStorage.setItem('viit_demo_db', JSON.stringify(d)); } catch (e) {} }
  function okC(k) { return !!k && (k === DEMO_KEYS.counsellor || k === cfg().counsellorKey); }
  function okA(k) { return !!k && (k === DEMO_KEYS.admin || k === cfg().adminKey); }
  var UNAUTH = { ok: false, error: 'Invalid access key' };
  function clean(v, n) { return String(v == null ? '' : v).trim().slice(0, n); }

  function isReq(r) { return r.status === 'Requested by Staff' || r.status === 'Resubmission Requested'; }
  function superseded(r, all) {
    if (!isReq(r)) return false;
    var t = Date.parse(r.status === 'Resubmission Requested' ? (r.reviewed_at || r.submitted_at) : r.submitted_at) || 0;
    return all.some(function (o) { return o !== r && o.application_id === r.application_id && o.doc_type === r.doc_type && o.status !== 'Requested by Staff' && o.file_name && (Date.parse(o.submitted_at) || 0) > t; });
  }

  /* DEMO accounts live only in this browser. Mirrors workflow 5 (Users tab) rules. */
  var DEMO_USERS = 'viit_demo_users';
  async function sha(s) {
    var buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
    return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  function digits10(s) { return String(s || '').replace(/\D/g, '').slice(-10); }
  async function demoUsers() {
    var u = null; try { u = JSON.parse(localStorage.getItem(DEMO_USERS) || 'null'); } catch (e) {}
    if (!u) {
      u = [];
      var seed = [['Demo Counsellor', 'counsellor@demo.viit', 'counsellor'], ['Demo Admin', 'admin@demo.viit', 'admin']];
      for (var i = 0; i < seed.length; i++) u.push({ user_id: 'U-DEMO' + i, name: seed[i][0], email: seed[i][1], phone: '', role: seed[i][2], status: 'active', salt: 'demo', password_hash: await sha('demo' + 'demo1234'), failed_count: 0, locked_until: '' });
      localStorage.setItem(DEMO_USERS, JSON.stringify(u));
    }
    return u;
  }

  var DEMO = {
    register: async function (p) {
      await sleep(400);
      var users = await demoUsers(), name = clean(p.name, 80), email = clean(p.email, 100).toLowerCase(), phone = clean(p.phone, 20), pw = String(p.password || '');
      if (!name) return { ok: false, error: 'Please enter your name.' };
      if (!email && !phone) return { ok: false, error: 'Please enter an email address or phone number.' };
      if (pw.length < 8) return { ok: false, error: 'Password must be at least 8 characters.' };
      if (p.role !== 'student' && String(p.invite_code || '').trim() !== DEMO_KEYS[p.role]) return { ok: false, error: 'Invalid staff invite code for the ' + p.role + ' role.' };
      if (users.some(function (u) { return (email && u.email === email) || (phone && digits10(u.phone).length === 10 && digits10(u.phone) === digits10(phone)); }))
        return { ok: false, error: 'An account with this email or phone already exists. Please sign in instead.' };
      var salt = Math.random().toString(36).slice(2), u = { user_id: 'U-' + Date.now().toString(36).toUpperCase(), name: name, email: email, phone: phone, role: p.role, status: 'active', salt: salt, password_hash: await sha(salt + pw), failed_count: 0, locked_until: '' };
      users.push(u); localStorage.setItem(DEMO_USERS, JSON.stringify(users));
      return { ok: true, user: { user_id: u.user_id, name: name, role: u.role } };
    },
    login: async function (identifier, password, role) {
      await sleep(400);
      var users = await demoUsers(), id = String(identifier || '').trim().toLowerCase();
      var u = users.filter(function (x) { return id.indexOf('@') > -1 ? x.email === id : (digits10(id).length === 10 && digits10(x.phone) === digits10(id)); })[0];
      if (!u) return { ok: false, error: 'Incorrect email/phone or password.' };
      if (u.status !== 'active') return { ok: false, error: 'This account is disabled. Please contact the admissions office.' };
      if (u.locked_until && Date.parse(u.locked_until) > Date.now()) return { ok: false, error: 'Too many failed attempts. Try again later.' };
      if (await sha(u.salt + password) !== u.password_hash) {
        u.failed_count = (u.failed_count || 0) + 1;
        var locked = u.failed_count >= 5;
        if (locked) { u.failed_count = 0; u.locked_until = new Date(Date.now() + 15 * 60000).toISOString(); }
        localStorage.setItem(DEMO_USERS, JSON.stringify(users));
        return { ok: false, error: locked ?'Too many failed attempts. Your account is locked for 15 minutes.' : 'Incorrect email/phone or password.' };
      }
      if (u.role !== role) return { ok: false, error: 'This account is registered as ' + u.role + '. Choose that role to sign in.' };
      u.failed_count = 0; u.locked_until = ''; localStorage.setItem(DEMO_USERS, JSON.stringify(users));
      return { ok: true, user: { user_id: u.user_id, name: u.name, email: u.email, phone: u.phone, role: u.role }, key: role === 'student' ? '' : DEMO_KEYS[role] };
    },
    chat: async function (q, sid) {
      await sleep(350);
      var d = db(), res = window.viitAnswer(q, d.faqs);
      res.session_id = sid;
      if (res.ok) {
        d.logs.push({ timestamp: new Date().toISOString(), session_id: sid, question: clean(q, 500), matched: res.matched ? 'yes' : 'no',
          faq_id: res.faq_id || '', score: res.score || 0, answer_type: res.type || '' });
        dbSave(d);
      }
      return res;
    },
    createTicket: async function (b) {
      await sleep(300);
      var name = clean(b.student_name, 80), phone = clean(b.phone, 20), email = clean(b.email, 100), question = clean(b.question, 1000), err = [];
      if (!name) err.push('your name'); if (!question) err.push('your question'); if (!phone && !email) err.push('a phone number or email');
      if (err.length) return { ok: false, error: 'Please provide ' + err.join(', ') + '.' };
      var d = db(), now = new Date(), id = 'T-' + now.toISOString().slice(0, 10).replace(/-/g, '') + '-' + Math.floor(1000 + Math.random() * 9000);
      d.tickets.push({ ticket_id: id, created_at: now.toISOString(), student_name: name, phone: phone, email: email,
        programme: clean(b.programme, 80), academic_year: clean(b.academic_year, 20), question: question,
        session_id: clean(b.session_id, 60), status: 'open', reply: '', replied_by: '', replied_at: '' });
      dbSave(d);
      return { ok: true, ticket_id: id };
    },
    ticketStatus: async function (id, contact) {
      await sleep(250);
      id = String(id || '').trim().toUpperCase(); contact = String(contact || '').trim().toLowerCase();
      var digits = function (s) { return String(s || '').replace(/\D/g, '').slice(-10); };
      var row = db().tickets.filter(function (t) { return t.ticket_id.toUpperCase() === id; })[0];
      var ok = row && contact && (String(row.email || '').toLowerCase() === contact || (digits(contact).length >= 10 && digits(row.phone) === digits(contact)));
      if (!ok) return { ok: true, found: false };
      return { ok: true, found: true, ticket_id: row.ticket_id, status: row.status, reply: row.reply || '', replied_at: row.replied_at || '', created_at: row.created_at };
    },
    listTickets: async function (key, status) {
      await sleep(250);
      if (!okC(key)) return UNAUTH;
      var rows = db().tickets.slice();
      if (status && status !== 'all') rows = rows.filter(function (r) { return r.status === status; });
      rows.sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); });
      return { ok: true, count: rows.length, tickets: rows };
    },
    replyTicket: async function (key, p) {
      await sleep(250);
      if (!okC(key)) return UNAUTH;
      var d = db(), t = d.tickets.filter(function (x) { return x.ticket_id === String(p.ticket_id || '').trim(); })[0];
      if (!t) return { ok: false, error: 'Ticket not found or could not be updated' };
      t.status = ['open', 'in_progress', 'answered', 'closed'].indexOf(p.status) > -1 ? p.status : 'answered';
      t.reply = clean(p.reply, 2000); t.replied_by = clean(p.replied_by || 'Counsellor', 80); t.replied_at = new Date().toISOString();
      dbSave(d);
      return { ok: true, ticket_id: t.ticket_id, status: t.status };
    },
    docSubmit: async function (f, file) {
      await sleep(1100);
      var miss = [];
      if (!clean(f.student_name, 80)) miss.push('your name'); if (!clean(f.phone, 20) && !clean(f.email, 100)) miss.push('a phone number or email');
      if (!docLabel(f.doc_type)) miss.push('the document type'); if (!file) miss.push('a file');
      if (miss.length) return { ok: false, error: 'Please provide ' + miss.join(', ') + '.' };
      var d = db(); d.docs = d.docs || [];
      var now = new Date(), n = String(file.name || '').toLowerCase(), flags = [];
      function add(sev, msg) { flags.push({ sev: sev, msg: msg }); }
      if (/blur|dark|unclear/.test(n)) add('red', 'The document is not clearly legible.');
      if (/wrong|aadhaar-as/.test(n)) add('red', 'Student chose "' + docLabel(f.doc_type) + '" but the file looks like "Aadhaar card".');
      if (/name/.test(n)) add('red', 'Name on document ("SURESH BABU") does not match the applicant name ("' + clean(f.student_name, 80) + '").');
      if (/edit|alter|fake/.test(n)) add('red', 'Possible alteration noticed: marks look overwritten. (AI cannot prove forgery - check the original.)');
      if (/cut|crop/.test(n)) add('amber', 'Part of the document may be cut off or missing.');
      var level = flags.some(function (x) { return x.sev === 'red'; }) ? 'red' : (flags.length ? 'amber' : 'green');
      var id = 'D-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 4).toUpperCase();
      var appId = clean(f.application_id, 40).toUpperCase() || ('APP-' + now.toISOString().slice(0, 10).replace(/-/g, '') + '-' + Math.floor(1000 + Math.random() * 9000));
      d.docs.push({ doc_id: id, application_id: appId, submitted_at: now.toISOString(), student_name: clean(f.student_name, 80), phone: clean(f.phone, 20), email: clean(f.email, 100),
        admission_route: clean(f.admission_route, 80), programme: clean(f.programme, 80), doc_type: f.doc_type, doc_type_label: docLabel(f.doc_type), file_name: file.name, file_url: '',
        detected_doc_type: /wrong/.test(n) ? 'Aadhaar card' : docLabel(f.doc_type), extracted: JSON.stringify({ name: clean(f.student_name, 80).toUpperCase(), dob: '2008-05-14', id: 'DEMO-123456', institution: 'Demo Board', date: '2024-05-01', marks_or_rank: '9.2 GPA' }),
        flag_level: level, flag_summary: flags.map(function (x) { return x.msg; }).join(' | ') || 'No issues spotted (staff must still verify).', flags: flags, ai_confidence: level === 'red' ? 0.55 : 0.92,
        status: 'Pending Staff Review', staff_note: '', reviewed_by: '', reviewed_at: '', requested_by: '' });
      dbSave(d);
      return { ok: true, application_id: appId, doc_id: id, status: 'Pending Staff Review', message: 'Received. An admissions staff member will review this document.',
        hint: /blur|dark|unclear|cut|crop/.test(n) ? 'The image looks unclear or cut off. You can upload a clearer, full-page photo or scan.' : '' };
    },
    docStatus: async function (appId, contact) {
      await sleep(300);
      appId = String(appId || '').trim().toUpperCase(); contact = String(contact || '').trim().toLowerCase();
      var digits = function (x) { return String(x || '').replace(/\D/g, '').slice(-10); };
      var rows = (db().docs || []).filter(function (r) { return r.application_id === appId; });
      var ok = rows.some(function (r) { return String(r.email || '').toLowerCase() === contact || (digits(contact).length >= 10 && digits(r.phone) === digits(contact)); });
      if (!ok) return { ok: true, found: false };
      rows.sort(function (a, b) { return String(b.submitted_at).localeCompare(String(a.submitted_at)); });
      return { ok: true, found: true, application_id: appId, student_name: rows[0].student_name, documents: rows.map(function (r) {
        return { doc_id: r.doc_id, doc_type: r.doc_type, doc_type_label: r.doc_type_label, file_name: r.file_name, submitted_at: r.submitted_at, status: r.status,
          staff_note: r.staff_note || '', action_needed: isReq(r) && !superseded(r, rows) }; }) };
    },
    docStaff: async function (key, action, p) {
      await sleep(300);
      if (!okC(key) && !okA(key)) return UNAUTH;
      p = p || {}; var d = db(); d.docs = d.docs || [];
      var role = okA(key) ? 'admin' : 'counsellor';
      if (action === 'list') {
        var counts = {}; d.docs.forEach(function (r) { counts[r.status] = (counts[r.status] || 0) + 1; });
        var rows = d.docs.map(function (r) { return Object.assign({}, r, { superseded: superseded(r, d.docs) }); });
        if (p.status && p.status !== 'all') rows = rows.filter(function (r) { return r.status === p.status; });
        rows.sort(function (a, b) { return String(b.submitted_at).localeCompare(String(a.submitted_at)); });
        return { ok: true, count: rows.length, total: d.docs.length, counts: counts, documents: rows };
      }
      if (action === 'review') {
        var MAP = { approve: 'Approved', reject: 'Rejected', resubmit: 'Resubmission Requested' }, st = MAP[p.decision], note = clean(p.note, 1000);
        var r = d.docs.filter(function (x) { return x.doc_id === p.doc_id; })[0];
        if (!st) return { ok: false, error: 'decision must be approve, reject or resubmit.' };
        if (st !== 'Approved' && !note) return { ok: false, error: 'Write a note for the student explaining what is wrong or what to upload again.' };
        if (!r) return { ok: false, error: 'Document not found or could not be updated' };
        r.status = st; r.staff_note = note; r.reviewed_by = (clean(p.reviewer, 60) || 'Staff') + ' (' + role + ')'; r.reviewed_at = new Date().toISOString();
        dbSave(d); return { ok: true, doc_id: r.doc_id, status: r.status };
      }
      if (action === 'request') {
        if (!p.application_id || !docLabel(p.doc_type) || !clean(p.message, 1000)) return { ok: false, error: 'Please provide application_id, the document type, a message for the student.' };
        var id = 'D-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 4).toUpperCase();
        d.docs.push({ doc_id: id, application_id: String(p.application_id).toUpperCase(), submitted_at: new Date().toISOString(), student_name: clean(p.student_name, 80), phone: clean(p.phone, 20), email: clean(p.email, 100),
          admission_route: '', programme: '', doc_type: p.doc_type, doc_type_label: docLabel(p.doc_type), file_name: '', file_url: '', detected_doc_type: '', extracted: '', flag_level: '', flag_summary: '', flags: [], ai_confidence: '',
          status: 'Requested by Staff', staff_note: clean(p.message, 1000), reviewed_by: '', reviewed_at: '', requested_by: (clean(p.reviewer, 60) || 'Staff') + ' (' + role + ')' });
        dbSave(d); return { ok: true, doc_id: id };
      }
      return { ok: false, error: 'Unknown action. Use list, review or request.' };
    },
    adminFaqs: async function (key) {
      await sleep(250);
      if (!okA(key)) return UNAUTH;
      var rows = db().faqs.slice().sort(function (a, b) { return String(a.id).localeCompare(String(b.id)); });
      return { ok: true, count: rows.length, faqs: rows };
    },
    saveFaq: async function (key, f) {
      await sleep(250);
      if (!okA(key)) return UNAUTH;
      var d = db(), err = [], question = clean(f.question, 500), answer = clean(f.answer, 3000), id = clean(f.id, 20);
      if (!question) err.push('question'); if (!answer) err.push('answer');
      var enabled = String(f.enabled || 'no').toLowerCase() === 'yes' ? 'yes' : 'no', approved = clean(f.approved_by, 80);
      if (enabled === 'yes' && !approved) err.push('approved_by (a staff name is required before a FAQ can be enabled)');
      if (err.length) return { ok: false, error: 'Missing: ' + err.join(', ') };
      if (!id) {
        var max = d.faqs.reduce(function (m, r) { var n = parseInt(String(r.id).replace(/\D/g, ''), 10); return isNaN(n) ? m : Math.max(m, n); }, 0);
        id = 'FAQ-' + ('00' + (max + 1)).slice(-3);
      }
      var row = { id: id, question: question, answer: answer, source: clean(f.source, 300), keywords: clean(f.keywords, 600), category: clean(f.category, 80),
        suggest_counsellor: String(f.suggest_counsellor || 'no').toLowerCase() === 'yes' ? 'yes' : 'no', enabled: enabled, approved_by: approved, updated_at: new Date().toISOString() };
      var i = d.faqs.findIndex(function (x) { return x.id === id; });
      if (i > -1) d.faqs[i] = row; else d.faqs.push(row);
      dbSave(d);
      return { ok: true, id: id };
    },
    stats: async function (key) {
      await sleep(250);
      if (!okA(key)) return UNAUTH;
      var d = db(), logs = d.logs, tickets = d.tickets;
      var real = logs.filter(function (r) { return r.answer_type !== 'smalltalk'; });
      var answered = real.filter(function (r) { return r.answer_type === 'faq'; });
      var unans = real.filter(function (r) { return r.answer_type === 'unclear' || r.answer_type === 'no_match'; });
      function countBy(arr, fn) { var m = {}; arr.forEach(function (r) { var k = fn(r); if (k) m[k] = (m[k] || 0) + 1; }); return m; }
      function top(m, n) { return Object.keys(m).map(function (k) { return [k, m[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, n); }
      var st = function (s) { return tickets.filter(function (t) { return t.status === s; }).length; };
      return { ok: true, stats: {
        total_questions: real.length, answered: answered.length, unanswered: unans.length,
        answer_rate: real.length ? Math.round(answered.length / real.length * 100) : 0,
        tickets_total: tickets.length, tickets_open: st('open'), tickets_in_progress: st('in_progress'), tickets_answered: st('answered'), tickets_closed: st('closed'),
        top_unanswered: top(countBy(unans, function (r) { return String(r.question || '').trim().toLowerCase(); }), 10).map(function (x) { return { question: x[0], count: x[1] }; }),
        top_faqs: top(countBy(answered, function (r) { return r.faq_id; }), 5).map(function (x) { return { faq_id: x[0], count: x[1] }; }),
        recent: logs.slice().sort(function (a, b) { return String(b.timestamp).localeCompare(String(a.timestamp)); }).slice(0, 20)
          .map(function (r) { return { timestamp: r.timestamp, question: r.question, answer_type: r.answer_type, faq_id: r.faq_id }; })
      } };
    }
  };

  /* Public API: pick backend at call time so Settings changes apply after reload */
  var API = {};
  Object.keys(LIVE).forEach(function (k) {
    API[k] = function () { var b = cfg().mode === 'live' ? LIVE : DEMO; return b[k].apply(null, arguments); };
  });

  /* ------------------------------ Settings UI ------------------------------ */
  function mountSettings(opts) {
    opts = opts || {};
    var c = cfg();
    var bar = opts.mount || $('header.top');
    var sess = window.VIIT && VIIT.session ? VIIT.session() : null;
    var canConfigure = opts.always || !sess || sess.role === 'admin';
    var badge = document.createElement('span'); badge.className = 'badge ' + c.mode; badge.textContent = c.mode === 'live' ? 'Live' : 'Demo mode';
    badge.title = c.mode === 'live' ? 'Connected to n8n workflows' : 'Offline demo data – no n8n calls';
    var gear = document.createElement('button'); gear.className = opts.gearClass || 'ghost'; gear.type = 'button'; gear.title = 'Connection settings';
    gear.innerHTML = (window.VIIT && VIIT.icon ? VIIT.icon('settings') : '⚙') + (opts.gearLabel ? ' ' + opts.gearLabel : '');
    var before = bar ? bar.querySelector('.user') : null;
    if (bar) { bar.insertBefore(badge, before); if (canConfigure) bar.insertBefore(gear, before); }

    var dlg = document.createElement('dialog');
    dlg.innerHTML =
      '<div class="dh"><span>Settings</span><button class="small" type="button" data-x aria-label="Close">' + (VIIT.icon ? VIIT.icon('x') : '✕') + '</button></div>' +
      '<div class="db">' +
      '<label>Mode</label><select id="s_mode"><option value="demo">DEMO - works offline with sample data (no n8n)</option><option value="live">LIVE - talk to my n8n workflows</option></select>' +
      '<label>n8n webhook base URL <small>(no trailing slash, no endpoint name)</small></label><input id="s_url" placeholder="https://your-name.app.n8n.cloud/webhook">' +
      '<label>Counsellor key <small>(must equal __COUNSELLOR_KEY__ you set in workflow 2)</small></label><input id="s_ck" type="text" autocomplete="off">' +
      '<label>Admin key <small>(must equal __ADMIN_KEY__ you set in workflow 3)</small></label><input id="s_ak" type="text" autocomplete="off">' +
      '<p class="muted" style="font-size:13px">DEMO keys: <code>demo-counsellor</code> and <code>demo-admin</code>. Changes here are stored only in this browser and override <code>assets/config.js</code>. <button type="button" class="linkbtn" id="s_clear">Use deployed defaults</button></p>' +
      '<div id="s_msg"></div></div>' +
      '<div class="df"><button type="button" id="s_reset">Reset demo data</button><button type="button" id="s_test">Test connection</button><button type="button" class="primary" id="s_save">Save &amp; reload</button></div>';
    document.body.appendChild(dlg);
    $('#s_mode', dlg).value = c.mode; $('#s_url', dlg).value = c.baseUrl; $('#s_ck', dlg).value = c.counsellorKey; $('#s_ak', dlg).value = c.adminKey;
    gear.onclick = function () { dlg.showModal(); };
    $('[data-x]', dlg).onclick = function () { dlg.close(); };
    function read() { return { mode: $('#s_mode', dlg).value, baseUrl: $('#s_url', dlg).value.trim(), counsellorKey: $('#s_ck', dlg).value.trim(), adminKey: $('#s_ak', dlg).value.trim() }; }
    $('#s_save', dlg).onclick = function () { saveCfg(read()); location.reload(); };
    $('#s_clear', dlg).onclick = function () { localStorage.removeItem('viit_cfg'); location.reload(); };
    $('#s_reset', dlg).onclick = function () {
      if (confirm('Erase all demo chats, tickets and FAQ edits in this browser?')) { localStorage.removeItem('viit_demo_db'); localStorage.removeItem('viit_my_tickets'); localStorage.removeItem('viit_applicant'); toast('Demo data reset'); }
    };
    $('#s_test', dlg).onclick = async function () {
      var m = $('#s_msg', dlg), keep = cfg(); saveCfg(read()); m.innerHTML = '<div class="muted">Testing…</div>';
      var r = await (read().mode === 'live' ? LIVE.chat('hello', 'settings-test') : DEMO.chat('hello', 'settings-test'));
      saveCfg(keep);
      m.innerHTML = r && r.ok ? '<div class="okmsg">Connected. The chatbot workflow replied correctly.</div>' : '<div class="err">' + esc((r && r.error) || 'No reply') + '</div>';
    };
  }

  window.VIIT = { DOC_TYPES: DOC_TYPES, docLabel: docLabel, cfg: cfg, API: API, esc: esc, $: $, $$: $$, fmt: fmt, toast: toast, mountSettings: mountSettings, DEMO_KEYS: DEMO_KEYS };
})();
