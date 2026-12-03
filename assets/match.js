/* VIIT FAQ matcher.
   SINGLE SOURCE OF TRUTH: this exact function is used by
   (1) the UIs in DEMO mode and (2) the "Match FAQ" Code node in n8n workflow 1.
   It is plain keyword scoring - no AI, no external calls, fully predictable.
   Tune MIN_RAW / MARGIN below if answers are too eager or too shy. */
function viitAnswer(question, faqs) {
  var MIN_RAW = 2.0;   // minimum score a FAQ must reach to be offered as the answer
  var MARGIN = 1.15;   // best score must beat runner-up by this factor (else ask for clarification)

  var q = String(question || '').trim();
  if (!q) return { ok: false, error: 'Please type a question.' };

  var STOP = {};
  ('a an the is are am was were be been do does did can could would should will shall may might i me my we our you your it its ' +
   'of to for in on at by with about from into and or but if then than so as this that these those there here what which who whom ' +
   'how when where why whether any some please tell want know need get give pls hi hello hey sir madam ' +
   'college viit vignan vignans institute university').split(' ')
    .forEach(function (w) { STOP[w] = 1; });

  var GROUPS = [
    ['fee', 'fees', 'tuition', 'cost', 'charges', 'payment', 'price'],
    ['hostel', 'accommodation', 'dormitory', 'boarding', 'lodging'],
    ['bus', 'buses', 'transport', 'transportation', 'pickup'],
    ['location', 'address', 'located', 'situated', 'place'],
    ['contact', 'phone', 'number', 'mobile', 'call', 'email'],
    ['btech', 'b.tech', 'be', 'engineering', 'undergraduate', 'ug'],
    ['mtech', 'm.tech', 'postgraduate', 'pg', 'masters'],
    ['counselling', 'counseling', 'eapcet', 'eamcet'],
    ['counsellor', 'counselor', 'advisor', 'staff'],
    ['scholarship', 'scholarships', 'reimbursement', 'concession', 'waiver'],
    ['deadline', 'date', 'dates', 'schedule', 'closing'],
    ['documents', 'certificates', 'certificate', 'document', 'checklist'],
    ['offer', 'offers', 'offered', 'available', 'provide', 'provides']
  ];

  // Topic words: a keyword hit on these is worth more (3 instead of 2).
  var INTENT = {}; ('fee fees tuition cost scholarship scholarships reimbursement hostel hostels transport bus buses ' +
    'deadline rank documents certificates contact phone upload visit').split(' ').forEach(function (w) { INTENT[w] = 1; });
  // Programme names: all of them together can add at most 2 points, so "btech cse fee" is about FEES, not branches.
  var QUAL = {}; ('btech b.tech cse ece eee civil mechanical mba mca mtech m.tech ai').split(' ').forEach(function (w) { QUAL[w] = 1; });
  // Place names only weakly indicate the location FAQ.
  var WEAK = { vizag: 1, visakhapatnam: 1, duvvada: 1, gajuwaka: 1 };

  function words(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9.\s]/g, ' ').replace(/\.(?=\s|$)/g, '')
      .split(/\s+/).filter(Boolean);
  }
  function variants(w) {
    var v = [w];
    if (w.length > 3 && w.slice(-1) === 's') v.push(w.slice(0, -1));
    if (w.length > 4 && w.slice(-2) === 'es') v.push(w.slice(0, -2));
    if (w.indexOf('.') > -1) v.push(w.replace(/\./g, ''));
    return v;
  }
  function toSet(list) {
    var s = {};
    list.forEach(function (w) { variants(w).forEach(function (x) { s[x] = 1; }); });
    return s;
  }
  function has(set, w) {
    var v = variants(w);
    for (var i = 0; i < v.length; i++) if (set[v[i]]) return true;
    return false;
  }

  var lower = q.toLowerCase();

  // small talk
  if (/^(hi|hello|hey|hii|namaste|good\s(morning|afternoon|evening))\b[\s!.?,]*$/.test(lower)) {
    return { ok: true, matched: true, type: 'smalltalk', faq_id: 'SMALLTALK', score: 1,
      answer: 'Hello! I can answer common questions about VIIT campus, programmes, admission routes, documents and facilities. What would you like to know?',
      source: '', suggest_counsellor: false, suggestions: [] };
  }
  if (/^(thanks|thank you|thx|ok thanks|okay thanks|thank u)\b[\s!.?,]*$/.test(lower)) {
    return { ok: true, matched: true, type: 'smalltalk', faq_id: 'SMALLTALK', score: 1,
      answer: "You're welcome! If you need a person to confirm fees, dates or seat availability, choose Request a counsellor.",
      source: '', suggest_counsellor: false, suggestions: [] };
  }

  var qTokens = words(q).filter(function (w) { return w.length >= 2 && !STOP[w]; });
  var seen = {};
  qTokens = qTokens.filter(function (w) { if (seen[w]) return false; seen[w] = 1; return true; });

  var scored = [];
  (faqs || []).forEach(function (f) {
    if (!f || !f.question) return;
    if (String(f.enabled || '').toLowerCase() !== 'yes') return;
    var kw = toSet(String(f.keywords || '').toLowerCase().split(/[,;]/).map(function (s) { return s.trim(); })
      .filter(Boolean).reduce(function (a, s) { return a.concat(words(s)); }, []));
    var qs = toSet(words(f.question));
    var as = toSet(words(f.answer));
    var raw = 0, qual = 0;
    qTokens.forEach(function (t) {
      var best = 0;
      function look(tok, mult) {
        var s = 0;
        if (has(kw, tok)) s = INTENT[tok] ? 3 : (WEAK[tok] ? 1 : 2);
        else if (has(qs, tok)) s = 1.5;
        else if (has(as, tok)) s = 0.4;
        s *= mult;
        if (s > best) best = s;
      }
      look(t, 1);
      GROUPS.forEach(function (g) {
        if (g.indexOf(t) > -1) g.forEach(function (o) { if (o !== t) look(o, 0.7); });
      });
      if (QUAL[t]) qual += best; else raw += best;
    });
    raw += Math.min(qual, 2);
    // phrase bonus: a stored multi-word keyword (e.g. "last date", "where is viit") appears in the question text
    String(f.keywords || '').toLowerCase().split(/[,;]/).forEach(function (p) {
      p = p.trim();
      if (p.indexOf(' ') > -1 && lower.indexOf(p) > -1) raw += 2;
    });
    scored.push({ faq: f, raw: raw });
  });
  scored.sort(function (a, b) { return b.raw - a.raw; });

  var top = scored[0], second = scored[1];
  var suggestions = scored.filter(function (s) { return s.raw >= 1; }).slice(0, 3)
    .map(function (s) { return { id: s.faq.id, question: s.faq.question }; });

  if (top && top.raw >= MIN_RAW && (!second || top.raw >= second.raw * MARGIN)) {
    return { ok: true, matched: true, type: 'faq', faq_id: top.faq.id,
      score: Math.min(1, Math.round(top.raw / 5 * 100) / 100),
      answer: top.faq.answer, source: top.faq.source || '',
      suggest_counsellor: String(top.faq.suggest_counsellor || '').toLowerCase() === 'yes',
      suggestions: [] };
  }
  return { ok: true, matched: false, type: suggestions.length ? 'unclear' : 'no_match', faq_id: '',
    score: top ? Math.min(1, Math.round(top.raw / 5 * 100) / 100) : 0,
    answer: suggestions.length
      ? "I'm not sure which of these you mean. Pick one below, rephrase your question, or request a counsellor."
      : "I couldn't find a confirmed answer to that in the admissions FAQs. I can pass your question to an admissions counsellor.",
    source: '', suggest_counsellor: true, suggestions: suggestions };
}
if (typeof window !== 'undefined') window.viitAnswer = viitAnswer;
if (typeof module !== 'undefined') module.exports = { viitAnswer: viitAnswer };
