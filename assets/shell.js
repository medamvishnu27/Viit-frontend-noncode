/* App shell: icons, session + role guard, role-aware header.
   Load after app.js and before the page's own script. */
(function () {
  var P = {
    cap: '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
    chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    bot: '<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2M20 14h2M15 13v2M9 13v2"/>',
    headset: '<path d="M3 11h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5Zm0 0a9 9 0 1 1 18 0m0 0v5a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3Z"/><path d="M21 16v2a4 4 0 0 1-4 4h-5"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    fileup: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M12 12v6"/><path d="m15 15-3-3-3 3"/>',
    filecheck: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="m9 15 2 2 4-4"/>',
    inbox: '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    chart: '<path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    settings: '<path d="M20 7h-9M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
    user: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
    mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    rotate: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    sparkles: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
    ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2M13 17v2M13 11v2"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01"/>',
    trend: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
    zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
    building: '<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01"/>'
  };
  function icon(name, cls) { return '<svg class="i' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[name] || P.help) + '</svg>'; }
  function paintIcons(root) {
    Array.prototype.forEach.call((root || document).querySelectorAll('i[data-i]'), function (el) { el.outerHTML = icon(el.getAttribute('data-i')); });
  }

  /* ---------------- session ---------------- */
  var SKEY = 'viit_session';
  var STAFF_KEYS = ['viit_ckey', 'viit_cname', 'viit_akey', 'viit_dkey', 'viit_dname'];
  function getSession() {
    try { return JSON.parse(sessionStorage.getItem(SKEY) || localStorage.getItem(SKEY) || 'null'); } catch (e) { return null; }
  }
  function setSession(s) {
    s.at = new Date().toISOString();
    var store = s.role === 'student' ? localStorage : sessionStorage;
    try { store.setItem(SKEY, JSON.stringify(s)); } catch (e) {}
    if (s.role === 'counsellor') {
      sessionStorage.setItem('viit_ckey', s.key); sessionStorage.setItem('viit_cname', s.name);
      sessionStorage.setItem('viit_dkey', s.key); sessionStorage.setItem('viit_dname', s.name);
    } else if (s.role === 'admin') {
      sessionStorage.setItem('viit_akey', s.key);
      sessionStorage.setItem('viit_dkey', s.key); sessionStorage.setItem('viit_dname', s.name);
    } else if (s.role === 'student') {
      var me = {}; try { me = JSON.parse(localStorage.getItem('viit_applicant') || '{}'); } catch (e) {}
      me.name = me.name || s.name;
      if (s.contact) { if (/@/.test(s.contact)) me.email = me.email || s.contact; else me.phone = me.phone || s.contact; }
      try { localStorage.setItem('viit_applicant', JSON.stringify(me)); } catch (e) {}
    }
  }
  function signOut() {
    sessionStorage.removeItem(SKEY); localStorage.removeItem(SKEY);
    STAFF_KEYS.forEach(function (k) { sessionStorage.removeItem(k); });
    location.href = 'index.html';
  }

  var ROLES = {
    student: { label: 'Student', home: 'student.html', nav: [['student.html', 'AI Assistant', 'chat'], ['apply.html', 'My Documents', 'fileup']] },
    counsellor: { label: 'Counsellor', home: 'counsellor.html', nav: [['counsellor.html', 'Ticket Desk', 'inbox'], ['documents.html', 'Document Review', 'filecheck']] },
    admin: { label: 'Admin', home: 'admin.html', nav: [['admin.html', 'Admin Console', 'chart'], ['documents.html', 'Document Review', 'filecheck']] }
  };

  function initials(n) { return String(n || '?').trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join('') || '?'; }

  function buildHeader(s) {
    var h = document.querySelector('header.top'); if (!h) return;
    Array.prototype.forEach.call(h.querySelectorAll('h1, .sub, a.nav, .spacer'), function (el) { el.remove(); });
    var page = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') + '.html';
    var role = ROLES[s.role];
    var brand = document.createElement('a'); brand.className = 'brand'; brand.href = role.home;
    brand.innerHTML = '<span class="logo">' + icon('cap') + '</span><span><b>VIIT Admissions</b><small>' + role.label + ' portal</small></span>';
    var nav = document.createElement('nav'); nav.className = 'mainnav';
    nav.innerHTML = role.nav.map(function (n) { return '<a href="' + n[0] + '"' + (n[0] === page ? ' class="on"' : '') + '>' + icon(n[2]) + n[1] + '</a>'; }).join('');
    var spacer = document.createElement('span'); spacer.className = 'spacer';
    var user = document.createElement('div'); user.className = 'user';
    user.innerHTML = '<span class="av">' + VIIT.esc(initials(s.name)) + '</span><span class="who"><b>' + VIIT.esc(s.name) + '</b><span>' + role.label + '</span></span>' +
      '<button type="button" title="Sign out" aria-label="Sign out">' + icon('logout') + '</button>';
    user.querySelector('button').onclick = function () { if (confirm('Sign out of VIIT Admissions?')) signOut(); };
    h.insertBefore(spacer, h.firstChild); h.insertBefore(nav, spacer); h.insertBefore(brand, nav);
    h.appendChild(user);
  }

  /* Pages declare <body data-roles="student"> etc. */
  function guard() {
    var allowed = (document.body.getAttribute('data-roles') || '').split(/\s+/).filter(Boolean);
    if (!allowed.length) return null;
    var s = getSession();
    if (!s || allowed.indexOf(s.role) < 0) {
      var page = location.pathname.split('/').pop() || '';
      location.replace('index.html' + (page ? '?next=' + encodeURIComponent(page) : ''));
      return false;
    }
    return s;
  }

  var s = guard();
  if (s === false) { document.documentElement.style.visibility = 'hidden'; }
  else if (s) { buildHeader(s); }
  paintIcons();

  /* staff pages: if the page's own key check fails, send them back to login */
  if (s && s.role !== 'student') {
    var _toast = VIIT.toast;
    VIIT.toast = function (m, ms) { if (m === 'Invalid access key') { signOut(); return; } return _toast(m, ms); };
  }

  Object.assign(window.VIIT, { icon: icon, paintIcons: paintIcons, session: getSession, setSession: setSession, signOut: signOut, ROLES: ROLES });
})();
