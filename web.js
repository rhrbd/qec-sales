/* QEC Sales Portal: website requests (23 Dec 2026).
   Book requests from qecacademy.com show to the whole sales team at once; the first person who presses Grab gets it.
   Also shows the demo classes the COO / CEO fixed for this person's own leads.
   Data comes from the QEC backend (admin.<domain>/api/fast/web), not from the CRM sheet, so it is instant and never
   makes the CRM wait. The screen of the CRM itself is not changed; removing this file's line in index.html removes it. */
(function () {
  if (window.__qecWeb || !/^sales\./i.test(location.hostname) && !window.QEC_WEB_API) return; window.__qecWeb = 1;
  var API = window.QEC_WEB_API || 'https://admin.' + location.hostname.replace(/^sales\./i, '') + '/api/fast/web/';
  var W = { on: false, d: null, k: '', tag: '', err: '', seen: null, busy: 0, wait: 0, tab: 'open', pg: 'web', fx: null }, EV = 45000;
  function q(s, r) { return (r || document).querySelector(s); }
  function all(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function join(a, s) { return a.filter(Boolean).map(E).join(s || ' · '); }
  function signed() { try { return !!(S && S.token && S.data); } catch (e) { return false; } }
  function say(m, bad) { try { toast(m, bad); } catch (e) {} }
  function ago(s) { var m = Math.max(0, Math.round((Date.now() - Date.parse(s)) / 60000)); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.floor(m / 60) + ' h ago' : Math.floor(m / 1440) + ' day' + (m >= 2880 ? 's' : '') + ' ago'; }
  function day(d) { var x = new Date(d + 'T00:00:00Z'); return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][x.getUTCDay()] + ', ' + x.getUTCDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][x.getUTCMonth()]; }
  function t12(t) { var h = +t.slice(0, 2); return (h % 12 || 12) + t.slice(2) + (h < 12 ? ' AM' : ' PM'); }
  function when(s) { var x = new Date(Date.parse(s) + 216e5).toISOString(); return day(x.slice(0, 10)) + ', ' + t12(x.slice(11, 16)); }

  /* ---- talking to the backend ---- */
  function post(p, b) { return fetch(API + p, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(b) }).then(function (r) { return r.json(); }); }
  function load() { try { var o = JSON.parse(localStorage.getItem('qecWeb') || 'null'); if (o && o.tag === W.tag && o.k) W.k = o.k; } catch (e) {} }
  function keep() { try { if (W.k) localStorage.setItem('qecWeb', JSON.stringify({ tag: W.tag, k: W.k })); else localStorage.removeItem('qecWeb'); } catch (e) {} }
  function session() {
    var tag = String(S.token).slice(-12) + (S.vt ? 'v' : '');
    if (W.tag !== tag) { W.tag = tag; W.k = ''; W.d = null; W.seen = null; load(); }
    if (W.k) return Promise.resolve(W.k);
    if (W.sess) return W.sess;
    W.sess = post('session', { t: S.token, vt: S.vt ? 1 : 0 }).then(function (r) { W.sess = null; if (!r.ok) throw r; W.k = r.k; keep(); return r.k; }, function (e) { W.sess = null; throw e; });
    return W.sess;
  }
  function ask(p, b, again) {
    return session().then(function (k) { var o = { k: k }, x; for (x in b || {}) o[x] = b[x]; return post(p, o); }).then(function (r) {
      if (r && r.again && !again) { W.k = ''; keep(); return ask(p, b, 1); }
      return r;
    });
  }
  function refresh(loud) {
    if (!signed() || W.busy || (!loud && Date.now() < W.wait)) return Promise.resolve();
    W.busy = 1; var tok = S.token;
    return ask('list').then(function (r) {
      W.busy = 0; if (!signed() || S.token !== tok) return;
      if (!r || !r.ok) { W.err = (r && r.error) || 'Could not load.'; W.wait = Date.now() + 60000; if (W.on && !W.d) view(); return; }
      W.err = ''; if (r.pol) window.QEC_POLICY = r.pol; news(r); fixNews(r); var same = JSON.stringify(W.d) === JSON.stringify(r); W.d = r; if (!same) { marks(); if (W.on && W.pg !== 'mail' && W.pg !== 'leave' && W.pg !== 'inv' && !typing()) view(); }
    }, function (e) { W.busy = 0; W.wait = Date.now() + (e && e.signin ? 600000 : 60000); W.err = (e && e.error) || 'No connection. Trying again.'; if (W.on && !W.d) view(); });
  }
  function typing() { var a = document.activeElement; return !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.closest('#qwBox')); }

  /* ---- a new request: moving card with a Grab button, and a short sound ---- */
  function news(r) {
    var ids = r.open.map(function (x) { return x.id; }), old = W.seen; W.seen = ids;
    all('.qwn').forEach(function (n) { if (n.getAttribute('data-id') !== 'fix' && ids.indexOf(+n.getAttribute('data-id')) < 0) n.remove(); });
    var fresh = old ? r.open.filter(function (x) { return old.indexOf(x.id) < 0; }) : r.open.slice(0, 1);
    if (!fresh.length || W.on || r.me.view) return;
    var x = fresh[fresh.length - 1], more = r.open.length - 1, n = document.createElement('div');
    all('.qwn').forEach(function (o) { o.remove(); });
    n.className = 'qwn'; n.setAttribute('role', 'status'); n.setAttribute('data-id', x.id);
    n.innerHTML = '<button class="qwx" data-qw="hide" aria-label="Close">×</button><small>' + (x.book ? 'New Book Request' : 'New Website Request') + '</small><b>' + E(x.items || x.topic) + (x.copies > 1 ? ' × ' + E(x.copies) : '') + '</b><span>' + join([x.name, x.cls, x.area]) + '</span><div><button class="btn p" data-qw="grab|' + x.id + '">Grab</button><button class="btn" data-qw="open">' + (more ? 'See All ' + (more + 1) : 'See Details') + '</button></div>';
    document.body.appendChild(n); if (old) chime();
  }
  var AC = null; function chime() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') return; [[784, 0], [1046, .15]].forEach(function (s) { var o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + s[1]; o.frequency.value = s[0]; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.14, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + .32); }); } catch (e) {} }

  /* ---- menu entries ---- */
  function badge() { var n = W.d ? W.d.open.length + W.d.mine.filter(function (x) { return x.status === 'Working'; }).length : 0; return n ? '<span class="bd">' + n + '</span>' : ''; }
  /* students of this person whose name or Gmail is not right: an own menu entry, only while there is something to correct */
  function fixMarks() {
    var n = W.d && W.d.fix ? W.d.fix.length : 0, rail = q('#app>aside.rail .box'), tabs = q('#app .tabs'), a = q('#qwFix'), b = q('#qwFixT'), bd = n ? '<span class="bd">' + n + '</span>' : '', on = W.on && W.pg === 'fix';
    if (!n && !on) { if (a) a.remove(); if (b) b.remove(); return; }
    if (rail && !a) { a = document.createElement('button'); a.id = 'qwFix'; a.className = 'nv'; a.setAttribute('data-qw', 'fix'); var w = q('#qwNav'); if (w) w.parentNode.insertBefore(a, w); else rail.appendChild(a); }
    if (a) { a.innerHTML = '<span class="i"></span>Correct Details' + bd; a.classList.toggle('on', on); }
    if (tabs && !b) { b = document.createElement('button'); b.id = 'qwFixT'; b.className = 'tb'; b.setAttribute('data-qw', 'fix'); tabs.appendChild(b); }
    if (b) { b.innerHTML = '<span></span>Correct' + bd; b.classList.toggle('on', on); }
  }
  function marks() {
    if (!signed()) return; setTimeout(function () { fixMarks(); mailMarks(); invMarks(); }, 0);
    var rail = q('#app>aside.rail .box'), tabs = q('#app .tabs'), a = q('#qwNav'), b = q('#qwTab');
    if (rail && !a) { a = document.createElement('button'); a.id = 'qwNav'; a.className = 'nv'; a.setAttribute('data-qw', 'open'); var after = q('.nv[data-tab="dues"]', rail) || q('.nv', rail); if (after) after.parentNode.insertBefore(a, after.nextSibling); }
    if (a) { a.innerHTML = '<span class="i"></span>Website Requests' + badge(); a.classList.toggle('on', W.on && W.pg === 'web'); }
    if (tabs && !b) { b = document.createElement('button'); b.id = 'qwTab'; b.className = 'tb'; b.setAttribute('data-qw', 'open'); tabs.appendChild(b); }
    if (b) { b.innerHTML = '<span></span>Website' + badge(); b.classList.toggle('on', W.on && W.pg === 'web'); }
    if (W.on) all('#app .nv.on,#app .tb.on').forEach(function (x) { if (x !== a && x !== b && !/^qw(Fix|Mail|Inv)/.test(x.id)) x.classList.remove('on'); });
  }

  /* ---- the page ---- */
  function wa(p, t) { return 'https://wa.me/88' + E(p) + '?text=' + encodeURIComponent(t); }
  function line(x) { return join([x.items && x.items + (x.copies > 1 ? ' × ' + x.copies : ''), x.cls, x.area]); }
  function view() {
    var m = q('#app main'); if (!m || !signed()) return; marks(); var h1 = q('#app .dtop h1'); if (h1) h1.textContent = W.pg === 'fix' ? 'Correct Details' : W.pg === 'mail' ? 'Mailbox' : W.pg === 'leave' ? 'Leave' : W.pg === 'inv' ? 'Invoices' : 'Website Requests';
    all('.qwn').forEach(function (n) { n.remove(); });
    var d = W.d, o = '<div id="qwBox">';
    if (!d) { m.innerHTML = o + '<div class="card">' + (W.err ? E(W.err) + ' <button class="btn" data-qw="again">Try Again</button>' : 'Loading…') + '</div></div>'; return; }
    if (W.pg === 'mail') { if (W.m && W.m.write && q('#qmB')) return; m.innerHTML = o + mails() + '</div>'; mailFrame(); return; }
    if (W.pg === 'leave') { if (W.l && W.l.form && q('#qlR')) return; m.innerHTML = o + leaves() + '</div>'; if (W.l && W.l.form) leavePrice(); return; }
    if (W.pg === 'fix') { m.innerHTML = o + fixes(d) + '</div>'; return; }
    if (W.pg === 'inv') { m.innerHTML = o + invs() + '</div>'; return; }
    var work = d.mine.filter(function (x) { return x.status === 'Working'; }), done = d.mine.filter(function (x) { return x.status !== 'Working'; }), T = [['open', 'Open To Everyone', d.open.length], ['mine', 'Mine', work.length], ['demo', 'Demo Classes', d.demos.length]];
    o += '<div class="qwt" role="tablist">' + T.map(function (t) { return '<button role="tab" aria-selected="' + (W.tab === t[0]) + '" class="' + (W.tab === t[0] ? 'on' : '') + '" data-qw="tab|' + t[0] + '">' + t[1] + (t[2] ? ' (' + t[2] + ')' : '') + '</button>'; }).join('') + '</div>';
    if (d.me.view) o += '<div class="card mut">View only.</div>';
    if (W.tab === 'open') {
      o += d.open.map(function (x) { return '<div class="card qwc"><div><b>' + E(x.items || x.topic) + (x.copies > 1 ? ' × ' + E(x.copies) : '') + '</b><div class="mut">' + join([x.name, x.cls, x.area, ago(x.at), x.again ? 'asked ' + (x.again + 1) + ' times' : '']) + '</div>' + (x.message ? '<p>' + E(x.message) + '</p>' : '') + '</div>' + (d.me.view ? '' : '<button class="btn p" data-qw="grab|' + x.id + '">Grab</button>') + '</div>'; }).join('') || '<div class="card mut">No request is waiting. New ones appear here and as a moving card on every page.</div>';
      o += '<div class="card mut">The first one who presses Grab gets the request and sees the phone number.' + (d.back ? ' Contact the family within ' + d.back + ' hours, or it returns to the list. Friday is not counted.' : '') + '</div>';
      if (d.gone.length) o += '<div class="card"><b>Taken By Others This Week</b>' + d.gone.map(function (g) { return '<div class="mut" style="margin-top:6px">' + join([g.items, g.who, ago(g.at), g.outcome]) + '</div>'; }).join('') + '</div>';
    } else if (W.tab === 'mine') {
      o += work.concat(done).map(function (x) { var w = x.status === 'Working'; return '<div class="card" data-item="' + x.id + '"><div class="qwc"><div><b>' + E(x.name) + '</b><div>' + line(x) + '</div><div class="mut">' + E(x.phone) + (w && d.back ? ' · contact by ' + when(x.due) : '') + (x.sale_id ? ' · ' + E(x.sale_id) : '') + '</div>' + (x.message ? '<p>' + E(x.message) + '</p>' : '') + '</div>' + (w ? '' : '<span class="pill ' + (x.outcome === 'Sold' ? 'grn' : '') + '">' + E(x.outcome) + '</span>') + '</div>' +
        '<div class="acts"><a class="btn" href="tel:' + E(x.phone) + '">Call</a><a class="btn g" target="_blank" rel="noopener" href="' + wa(x.phone, 'Assalamu Alaikum. This is QEC Academy. Thank you for your request' + (x.items ? ' for ' + x.items : '') + ' on our website.') + '">WhatsApp</a>' + (w && !d.me.view ? (x.book ? '<button class="btn p" data-qw="sell|' + x.id + '">Record The Sale</button>' : '') + '<button class="btn" data-qw="called|' + x.id + '">Contacted</button>' + (x.book ? '<button class="btn" data-qw="sold|' + x.id + '">Already Recorded</button>' : '') + '<button class="btn" data-qw="ask|nobuy|' + x.id + '">Not Buying</button><button class="btn" data-qw="ask|back|' + x.id + '">Give Back</button>' : '') + '</div><div class="qwask"></div></div>'; }).join('') || '<div class="card mut">You have no request yet.</div>';
    } else {
      o += d.demos.map(function (x) { return '<div class="card"><div class="qwc"><div><b>' + E(x.name) + '</b><div>' + (x.d ? day(x.d) + ', ' + t12(x.s) + ' · ' + (x.mode === 'Online' ? 'Online' : 'At the centre') : 'Waiting for a date from the COO') + '</div><div class="mut">' + join([x.cls, x.phone]) + '</div></div><span class="pill ' + (x.outcome === 'Came' ? 'grn' : x.d ? 'pur' : 'amb') + '">' + E(x.outcome || (x.d ? 'Fixed' : 'Waiting')) + '</span></div><div class="acts"><a class="btn" href="tel:' + E(x.phone) + '">Call</a></div></div>'; }).join('') || '<div class="card mut">No demo class of your leads in the last 30 days.</div>';
    }
    m.innerHTML = o + '</div>';
  }
  /* ---- invoices of the own students: made for every payment and e-mailed to the student's Gmail by the system ---- */
  W.iv = { f: 'hold', q: '', l: null };
  function invMarks() {
    var c = W.d && W.d.invs, rail = q('#app>aside.rail .box'), tabs = q('#app .tabs'), a = q('#qwInv'), b = q('#qwInvT'), n = c ? c.hold || 0 : 0, bd = n ? '<span class="bd">' + n + '</span>' : '', on = W.on && W.pg === 'inv'; if (!c) return;
    if (rail && !a) { a = document.createElement('button'); a.id = 'qwInv'; a.className = 'nv'; a.setAttribute('data-qw', 'inv'); var w = q('#qwNav'); if (w) w.parentNode.insertBefore(a, w); else rail.appendChild(a); }
    if (a) { a.innerHTML = '<span class="i"></span>Invoices' + bd; a.classList.toggle('on', on); }
    if (tabs && !b) { b = document.createElement('button'); b.id = 'qwInvT'; b.className = 'tb'; b.setAttribute('data-qw', 'inv'); tabs.appendChild(b); }
    if (b) { b.innerHTML = '<span></span>Invoices' + bd; b.classList.toggle('on', on); }
  }
  function invLoad() { ask('invoices').then(function (r) { if (!r.ok) { say(r.error || 'Could not load.', true); return; } W.iv.l = r.items; if (W.on && W.pg === 'inv' && !typing()) view(); }, function () { say('Connection problem. Please try again.', true); }); }
  function invIn(x, f) { return f === 'sent' ? x.st === 'sent' : f === 'hold' ? x.st === 'hold' : x.st !== 'sent' && x.st !== 'hold'; }
  function invs() {
    var L = W.iv.l; if (!L) return '<div class="card">Loading…</div>'; var T = [['hold', 'Missing Details'], ['wait', 'Waiting'], ['sent', 'Sent']], k = W.iv.q.toLowerCase().trim(), tk = function (n) { return '৳' + Number(n || 0).toLocaleString('en-US'); };
    var R = L.filter(function (x) { return invIn(x, W.iv.f) && (!k || [x.no, x.name, x.sid].join(' ').toLowerCase().indexOf(k) >= 0); });
    return '<div class="qwt" role="tablist">' + T.map(function (t) { return '<button role="tab" aria-selected="' + (W.iv.f === t[0]) + '" class="' + (W.iv.f === t[0] ? 'on' : '') + '" data-qw="inv|' + t[0] + '">' + t[1] + ' (' + L.filter(function (x) { return invIn(x, t[0]); }).length + ')</button>'; }).join('') + '</div><div class="card"><input class="in" id="qiQ" type="search" placeholder="Name, Student ID Or Invoice" aria-label="Search invoices" value="' + E(W.iv.q) + '"><div class="mut" style="margin-top:8px">' + (W.iv.f === 'hold' ? 'These are not sent, because something is missing. Correct it, then the office confirms and sends them.' : W.iv.f === 'sent' ? 'Delivered to the Gmail of the student. You can also share the link on WhatsApp.' : 'Complete. They are sent by the system, or after the office confirms.') + ' A new payment appears here within 20 minutes.</div></div>' +
      R.map(function (x) { return '<div class="card"><div class="qfh"><div><b>' + E(x.name) + '</b><div class="mut">' + join([x.no, x.sid, x.cls, x.ver]) + '</div></div><span class="pill ' + (x.st === 'sent' ? 'grn' : x.st === 'hold' ? 'red' : 'amb') + '">' + (x.st === 'sent' ? 'Sent' : x.st === 'hold' ? 'Not Sent' : 'Waiting') + '</span></div><div style="margin-top:8px"><b>' + tk(x.a) + '</b> <span class="mut">' + (x.d ? day(x.d) : '') + ' · Paid ' + tk(x.paid) + ' of ' + tk(x.net) + (x.due > 0 ? ' · Due ' + tk(x.due) : '') + '</span></div>' + (x.why.length ? '<div class="qfe">' + x.why.map(E).join('. ') + '.</div>' : '') + '<div class="acts">' + (x.st === 'hold' ? '<button class="btn p" data-qw="fix">Correct Details</button><button class="btn" data-qw="invlead|' + E(x.lead) + '">Open Student</button>' : '') + (x.url ? '<a class="btn" target="_blank" rel="noopener" href="' + E(x.url) + '">View Invoice</a><a class="btn g" target="_blank" rel="noopener" href="https://wa.me/' + (x.phone ? '88' + E(x.phone) : '') + '?text=' + encodeURIComponent('Assalamu Alaikum. This is the QEC Academy invoice ' + x.no + ' of ' + x.name + ': ' + x.url) + '">Share On WhatsApp</a>' : '') + '</div></div>'; }).join('') + (R.length ? '' : '<div class="card mut">Nothing here.</div>');
  }
  document.addEventListener('input', function (e) { if (e.target.id !== 'qiQ') return; W.iv.q = e.target.value; var p = e.target.selectionStart; view(); var i = q('#qiQ'); if (i) { i.focus(); try { i.setSelectionRange(p, p); } catch (z) {} } });
  function fixOpts(v, cur) { return '<option value="">Choose the batch</option>' + (W.d.fixb || []).filter(function (b) { return !v || !b.v.length || b.v.indexOf(v) >= 0; }).map(function (b) { return '<option value="' + b.id + '"' + (String(b.id) === String(cur) ? ' selected' : '') + '>' + E(b.t) + '</option>'; }).join(''); }
  function fixLate(x) { return x.st === 'late' || x.st === 'cut'; }
  function fixes(d) {
    var L = d.fix || [], ro = d.me.view ? ' disabled' : '', box = function (x, i, k, l, v, t) { return !i ? '' : '<div style="margin-top:12px"><label class="fl" for="qf' + k + x.id + '">' + l + '</label><input class="in" id="qf' + k + x.id + '" data-f="' + k + '" type="' + (t || 'text') + '" autocomplete="off" maxlength="' + (k === 'gmail' ? 120 : 80) + '" value="' + E(i.fix || v) + '"' + ro + '><div class="qfe">' + E(i.t) + (i.fix && v && i.fix !== v ? (/\?$/.test(i.t) ? '' : '.') + ' Now: ' + E(v) : '') + '</div>' + (i.ask && x.student_id && !d.me.view ? '<label class="qfk"><input type="checkbox" data-ok="' + k + '"> The family says it is right as written</label>' : '') + '</div>'; };
    if (!L.length) return '<div class="card mut">All details of your students are complete.</div>';
    var late = L.filter(fixLate).length, o = '<div class="card' + (late ? ' qfl' : '') + '"><b>' + L.length + ' student' + (L.length > 1 ? 's' : '') + ' to complete' + (late ? ', ' + late + ' overdue' : '') + '</b><div class="mut">You admitted these students. Without a right class, version and batch the student has no place, and without a right Gmail the student cannot enter the class. Write the full name as on the birth certificate. A detail that stays open after its finish-by day is an overdue task and brings the usual deduction. Operations sees this list too.</div></div>';
    return o + L.map(function (x) {
      var f = {}, p; x.issues.forEach(function (i) { f[i.k] = i; }); p = f.place;
      var need = [f.name && 'full name of the student (in English, as on the birth certificate)', f.gmail && 'correct Gmail address of the student', p && p.w.indexOf('version') >= 0 && 'version (Bangla or English)', p && p.w.indexOf('batch') >= 0 && 'class and the batch time you want'].filter(Boolean), last = need.pop();
      return '<div class="card' + (fixLate(x) ? ' qfl' : '') + '" data-fix="' + E(x.id) + '"><div class="qfh"><div><b>' + E(x.name) + '</b><div class="mut">' + join([x.student_id || 'Student ID waits for these details', x.cls, x.about, x.guardian, x.phone]) + '</div></div>' + (x.st === 'cut' ? '<span class="pill red">Overdue, deducted</span>' : fixLate(x) ? '<span class="pill red">Overdue' + (x.last ? ', finish by ' + day(x.last) : '') + '</span>' : x.soft ? '<span class="pill">Reminder, no deduction</span>' : x.last ? '<span class="pill amb">Finish by ' + day(x.last) + '</span>' : '') + '</div>' +
        box(x, f.name, 'name', 'Full name', x.name) + box(x, f.gmail, 'gmail', 'Student Gmail', x.gmail, 'email') + box(x, f.phone, 'phone', 'Phone', x.phone, 'tel') +
        (p ? '<div class="qfg"><div><label class="fl" for="qfv' + E(x.id) + '">Version</label><select class="in" id="qfv' + E(x.id) + '" data-f="version"' + ro + '><option value="">Choose the version</option><option value="BV"' + (p.ver === 'BV' ? ' selected' : '') + '>Bangla Version</option><option value="EV"' + (p.ver === 'EV' ? ' selected' : '') + '>English Version</option></select></div><div><label class="fl" for="qfb' + E(x.id) + '">Batch</label><select class="in" id="qfb' + E(x.id) + '" data-f="batch_id"' + ro + '>' + fixOpts(p.ver, p.fix) + '</select></div></div><div class="qfe">' + E(p.t) + '</div><div class="mut">Class and online or offline follow the batch.</div>' : '') +
        '<div class="qfe qfx" role="alert"></div><div class="acts">' + (d.me.view ? '' : '<button class="btn p" data-qw="fixsave|' + E(x.id) + '">Save</button>') + (x.phone ? '<a class="btn" href="tel:' + E(x.phone) + '">Call</a>' + (last ? '<a class="btn g" target="_blank" rel="noopener" href="' + wa(x.phone, 'Assalamu Alaikum. This is QEC Academy. For ' + x.name + ' please send us the ' + (need.length ? need.join(', the ') + ' and the ' : '') + last + '. Thank you.') + '">WhatsApp</a>' : '') : '') + '</div></div>'; }).join('');
  }
  function fixSave(id, btn) {
    var c = btn.closest('[data-fix]'), o = { id: id, ok: all('[data-ok]', c).filter(function (x) { return x.checked; }).map(function (x) { return x.getAttribute('data-ok'); }) }, e = q('.qfx', c); all('[data-f]', c).forEach(function (x) { o[x.getAttribute('data-f')] = x.value; }); e.textContent = ''; btn.disabled = true;
    ask('fix', o).then(function (r) { if (!r.ok) { e.textContent = r.error || 'Could not save.'; btn.disabled = false; return; } say('Saved.'); W.d.fix = W.d.fix.filter(function (x) { return String(x.id) !== id; }); view(); setTimeout(function () { refresh(1); }, 400); }, function (x) { e.textContent = (x && x.error) || 'Connection problem. Please try again.'; btn.disabled = false; });
  }
  /* ---- leave: the rules of the core staff, answered by the COO ---- */
  function lvN(n) { return String(Math.round(n * 2) / 2); }
  function lvCost(x) { return [x.amt ? '৳' + x.amt : '', x.pct ? x.pct + '% of a day\'s pay' : ''].filter(Boolean).join(' + '); }
  function leaves() {
    var L = W.l; if (!L || L.wait) return '<div class="card mut">Loading…</div>'; if (L.err) return '<div class="card">' + E(L.err) + ' <button class="btn" data-qw="leave">Try Again</button></div>'; var d = L.d, r = d.rules.core, left = Math.max(0, r.max - d.used.core);
    if (L.form) { var x = new Date(Date.now() + 30 * 36e5).toISOString().slice(0, 10); return '<div class="card"><b>Ask For Leave</b><div class="qlg"><div><label class="fl" for="qlA">From</label><input class="in" type="date" id="qlA" min="' + d.today + '" value="' + x + '"></div><div><label class="fl" for="qlZ">To</label><input class="in" type="date" id="qlZ" min="' + d.today + '" value="' + x + '"></div></div>' + (r.half ? '<label class="qfk"><input type="checkbox" id="qlH"> Only half a day (one date)</label>' : '') + '<label class="fl" for="qlK" style="margin-top:12px">Why</label><select class="in" id="qlK">' + d.kinds.map(function (k) { return '<option>' + E(k) + '</option>'; }).join('') + '</select><label class="fl" for="qlR" style="margin-top:12px">Details</label><textarea class="in" id="qlR" rows="3" maxlength="400"></textarea><div id="qlP" class="mut" style="margin-top:10px"></div><div class="qfe qlx" role="alert"></div><div class="acts"><button class="btn p" data-qw="leavesend">Send</button><button class="btn" data-qw="leave">Cancel</button></div></div>'; }
    return '<div class="card"><div class="mut">Free This Month</div><h2 class="qmh" style="margin-top:4px">' + lvN(left) + ' of ' + r.max + ' days left</h2><div class="mut">Tell at least ' + r.notice + ' hours before' + (r.short ? ', or ৳' + r.short + ' is taken off' : '') + '. After the free days ' + (r.mode === 'percent' ? r.pct + '% of a day\'s pay' : '৳' + r.first) + ' for each day. An excused leave costs nothing. On an approved full day no calls are needed.</div><div class="acts"><button class="btn p" data-qw="leaveform">Ask For Leave</button></div></div>' + (d.items.map(function (x) { return '<div class="card"><b>' + E(x.what) + '</b><div class="mut">' + E(x.kind) + ': ' + E(x.reason) + (x.note ? '<br>Answer: ' + E(x.note) : '') + (x.why && !x.free ? '<br>' + E(x.why) : '') + '</div><div style="margin-top:8px"><span class="pill ' + (x.st === 'ok' ? 'grn' : '') + '">' + (x.st === 'wait' ? 'Waiting' : x.st === 'ok' ? 'Approved' : 'Not Approved') + '</span> ' + (x.st === 'ok' ? '<span class="pill">' + (x.free ? 'Excused' : lvCost(x) || 'No Deduction') + '</span>' : '') + '</div>' + (x.st === 'wait' ? '<div class="acts"><button class="btn" data-qw="leaveback|' + x.id + '">Take Back</button></div>' : '') + '</div>'; }).join('') || '<div class="card mut">No leave asked yet.</div>');
  }
  function leaveGo(sub, o, then) { return ask('leave/' + sub, o).then(function (r) { if (!r.ok) throw r; then(r); }).catch(function (e) { var t = (e && e.error) || 'No connection. Please try again.', x = q('.qlx'); if (x) x.textContent = t; else if (W.l && W.l.d) say(t, true); else { W.l = { err: t }; view(); } }); }
  function leaveList() { W.l = { wait: 1 }; view(); return leaveGo('mine', {}, function (r) { W.l = { d: r }; view(); }); }
  function leaveBody(dry) { return { d1: q('#qlA').value, d2: q('#qlZ').value || q('#qlA').value, half: !!(q('#qlH') && q('#qlH').checked), kind: q('#qlK').value, reason: q('#qlR').value, dry: dry }; }
  function leavePrice() { var go = function () { if (q('#qlZ').value < q('#qlA').value) q('#qlZ').value = q('#qlA').value; q('.qlx').textContent = ''; q('#qlP').textContent = ''; leaveGo('ask', leaveBody(true), function (p) { var c = q('#qlP'); if (c) c.innerHTML = '<b>' + (p.amt || p.pct ? 'This costs ' + lvCost(p) : 'No deduction') + '</b>, ' + lvN(p.n) + (p.n === 1 ? ' day' : ' days') + (p.why.length ? ': ' + E(p.why.join(', ')) + '. Write a serious reason, it can be excused.' : '.'); }); }; ['#qlA', '#qlZ', '#qlH'].forEach(function (i) { var e = q(i); if (e) e.onchange = go; }); go(); }
  /* ---- mailbox: every e-mail from QEC to this person, also in the own Gmail ---- */
  function mailMarks() {
    var n = W.d ? W.d.mail : -1, rail = q('#app>aside.rail .box'), tabs = q('#app .tabs'), a = q('#qwMail'), b = q('#qwMailT'), bd = n > 0 ? '<span class="bd">' + n + '</span>' : '', on = W.on && W.pg === 'mail'; if (n == null || n < 0) { if (a) a.remove(); if (b) b.remove(); return; } var lv = q('#qwLv'); if (rail && !lv && a) { lv = document.createElement('button'); lv.id = 'qwLv'; lv.className = 'nv'; lv.setAttribute('data-qw', 'leave'); a.parentNode.insertBefore(lv, a.nextSibling); lv.innerHTML = '<span class="i"></span>Leave'; } if (lv) lv.classList.toggle('on', W.on && W.pg === 'leave');
    if (rail && !a) { a = document.createElement('button'); a.id = 'qwMail'; a.className = 'nv'; a.setAttribute('data-qw', 'mail|in'); var w = q('#qwNav'); if (w) w.parentNode.insertBefore(a, w.nextSibling); else rail.appendChild(a); }
    if (a) { a.innerHTML = '<span class="i"></span>Mailbox' + bd; a.classList.toggle('on', on); }
    if (tabs && !b) { b = document.createElement('button'); b.id = 'qwMailT'; b.className = 'tb'; b.setAttribute('data-qw', 'mail|in'); tabs.appendChild(b); }
    if (b) { b.innerHTML = '<span></span>Mail' + bd; b.classList.toggle('on', on); }
  }
  function mails() {
    var M = W.m, seen = function (x) { return x.seen ? '<span class="pill ' + (x.seen[0] ? 'grn' : '') + '">' + (x.seen[0] ? 'Seen' : 'Not seen') + '</span>' : ''; }; if (!M || M.wait) return '<div class="card mut">Loading…</div>'; if (M.err) return '<div class="card">' + E(M.err) + ' <button class="btn" data-qw="mail|in">Try Again</button></div>';
    if (M.write) return '<div class="card"><b>' + (M.write.reply ? 'Reply' : 'New E-mail') + '</b><div class="mut">From ' + E(M.a) + '</div>' + (M.write.ext != null ? '<label class="fl" for="qmT">To</label><input class="in" id="qmT" type="email" maxlength="120" autocomplete="off" placeholder="E-mail of the guardian" value="' + E(M.write.ext) + '"><div class="mut">It leaves with your name. The answer comes to your own QEC address.</div><div hidden>' : '<div class="qmo">') + M.offices.map(function (o) { return '<label class="qfk"><input type="checkbox" data-to="' + o.id + '"' + (M.write.to === o.a ? ' checked' : '') + '> ' + E(o.n) + '</label>'; }).join('') + '</div><label class="fl" for="qmS">Subject</label><input class="in" id="qmS" maxlength="200" value="' + E(M.write.subject || '') + '"><label class="fl" for="qmB" style="margin-top:12px">Message</label><textarea class="in" id="qmB" rows="8" maxlength="20000"></textarea><div class="qfe qmx" role="alert"></div><div class="acts"><button class="btn p" data-qw="mailsend">Send</button><button class="btn" data-qw="mail|in">Cancel</button></div></div>';
    if (M.one) { var x = M.one; return '<div class="card"><button class="btn" data-qw="mail|' + M.f + '">Back</button><h2 class="qmh">' + E(x.subject || 'No Subject') + '</h2><div class="mut">' + join([x.sent ? 'To ' + (x.track || []).map(function (t) { return t.n; }).join(', ') : x.from_name, when(x.at)]) + '</div>' + (x.sent ? '<div style="margin-top:8px">' + (x.track || []).map(function (t) { return '<span class="pill ' + (t.r ? 'grn' : '') + '">' + E(t.n) + ': ' + (t.r ? 'read ' + when(t.r) : 'not seen yet') + '</span>'; }).join(' ') + '</div>' : '') + '<iframe id="qmF" title="E-mail text" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer"></iframe>' + (x.files.length ? '<div class="mut">Attached: ' + E(x.files.join(', ')) + '. Open the same e-mail in your Gmail to download.</div>' : '') + (x.sent || !(M.out && /@/.test(x.from || '') || M.offices.some(function (o) { return o.a === x.from; })) ? '' : '<div class="acts"><button class="btn p" data-qw="mailreply">Reply</button></div>') + '</div>'; }
    return '<div class="qwt"><button class="' + (M.f === 'in' ? 'on' : '') + '" data-qw="mail|in">Inbox</button><button class="' + (M.f === 'sent' ? 'on' : '') + '" data-qw="mail|sent">Sent</button><button data-qw="mailnew">Write To The Office</button>' + (M.out ? '<button data-qw="mailext">Write To A Guardian</button><button data-qw="leave">Ask For Leave</button>' : '') + '</div><div class="card mut">' + E(M.a) + ' · every e-mail from QEC arrives here and in your own Gmail.</div>' + (M.items.map(function (x) { return '<button class="card qmr' + (x.unread ? ' un' : '') + '" data-qw="mailopen|' + x.id + '"><span class="mut">' + join([x.who, when(x.at)]) + ' ' + seen(x) + '</span><b>' + E(x.subject || 'No Subject') + '</b><span class="mut qmt">' + E(x.text) + '</span></button>'; }).join('') || '<div class="card mut">' + (M.f === 'in' ? 'No e-mail yet.' : 'Nothing sent yet.') + '</div>') + (M.more ? '<button class="btn" data-qw="mailmore">Show Older</button>' : '');
  }
  function mailFrame() { var f = q('#qmF'); if (!f) return; var fit = function () { try { f.style.height = '0px'; f.style.height = Math.max(40, f.contentDocument.documentElement.scrollHeight + 4) + 'px'; } catch (e) {} }; f.onload = function () { fit(); [].forEach.call(f.contentDocument.images, function (g) { g.addEventListener('load', fit); }); setTimeout(fit, 400); }; f.srcdoc = '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src https: data:; style-src \'unsafe-inline\'"><meta name="referrer" content="no-referrer"><base target="_blank"><style>body{margin:0;font:15px/1.6 Arial,sans-serif;color:#1F1A24;overflow-wrap:anywhere}img{max-width:100%;height:auto}table{max-width:100%}</style>' + W.m.one.html; }
  function mailGo(sub, o, then) { return ask('mail/' + sub, o).then(function (r) { if (!r.ok) throw r; then(r); view(); }).catch(function (e) { var t = (e && e.error) || 'No connection. Please try again.'; if (W.m && (W.m.write || W.m.items)) { W.m.wait = 0; var x = q('.qmx'); if (x) x.textContent = t; else say(t, true); } else { W.m = { err: t, f: 'in' }; view(); } }); }
  function mailList(f) { W.m = { wait: 1, f: f }; view(); return mailGo('list', { f: f }, function (r) { W.m = { f: f, a: r.a, out: r.out, offices: r.offices, items: r.items, more: r.more }; }); }
  /* a card on every page, every day, until it is done; closing it hides it for two hours, for half an hour when something is overdue */
  function fixNews(r) {
    r = { me: r.me, fix: (r.fix || []).filter(function (x) { return !x.soft; }) }; var n = r.fix.length, late = r.fix.filter(fixLate).length, old = q('.qwn[data-id="fix"]'); if (!n || r.me.view || (W.on && W.pg === 'fix')) { if (old) old.remove(); return; } if (old || q('.qwn') || Date.now() < (W.fx || 0)) return;
    var c = document.createElement('div'); c.className = 'qwn qwf' + (late ? ' qfl' : ''); c.setAttribute('role', 'status'); c.setAttribute('data-id', 'fix'); c.innerHTML = '<button class="qwx" data-qw="fixhide" aria-label="Close">×</button><small>' + (late ? 'Overdue: Complete Now' : 'Complete Today') + '</small><b>' + n + ' Student' + (n > 1 ? 's' : '') + ' With Missing Details</b><span>' + E(r.fix.slice(0, 3).map(function (x) { return x.name + ' (' + x.w + ')'; }).join(', ')) + (n > 3 ? ' and ' + (n - 3) + ' more' : '') + '</span><div><button class="btn p" data-qw="fix">Complete</button></div>'; document.body.appendChild(c);
  }
  function act(a, id, note, btn) {
    if (btn) btn.disabled = true;
    return ask('act', { id: +id, act: a, note: note || '' }).then(function (r) { if (!r.ok) { say(r.error || 'Could not save.', true); if (btn) btn.disabled = false; if (r.taken) refresh(1); return false; } return refresh(1).then(function () { return true; }); }, function () { say('Connection problem. Please try again.', true); if (btn) btn.disabled = false; });
  }
  function sell(id) {
    var x = W.d.mine.filter(function (y) { return y.id === +id; })[0]; if (!x) return; W.on = false;
    try { S.tab = 'add'; S.addTab = 'sell'; S.pref = ''; render(); window.scrollTo(0, 0); } catch (e) { say('Open Add / Record, then Sell a book.', true); return; }
    setTimeout(function () { var put = function (i, v) { var e = document.getElementById(i); if (e && v) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } }, s = document.getElementById('ps_prod'); if (s) { var n = String(x.items || '').toLowerCase(), hit = [].filter.call(s.options, function (o) { return o.value && n.indexOf(o.value.toLowerCase()) >= 0; })[0]; if (hit) { s.value = hit.value; s.dispatchEvent(new Event('change', { bubbles: true })); } } put('ps_cust', x.name); put('ps_phone', x.phone); put('ps_qty', String(x.copies || 1)); put('ps_note', 'Website request #' + x.id); say('Check the book and price, add the payment, then save. The request closes by itself.'); }, 60);
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-qw]') : null;
    if (!t) { if (W.on && e.target.closest && e.target.closest('[data-tab],[data-quick],[data-log],[data-pay],[data-plan],[data-go],[data-add],[data-open],[data-editlead],[data-flt]') && !e.target.closest('#qwBox')) W.on = false; return; }
    e.preventDefault(); e.stopPropagation(); var p = t.getAttribute('data-qw').split('|');
    if (p[0] === 'hide') { var c = t.closest('.qwn'); if (c) c.remove(); return; }
    if (p[0] === 'leave') { W.on = true; W.pg = 'leave'; leaveList(); window.scrollTo(0, 0); return; }
    if (p[0] === 'leaveform') { W.l.form = 1; view(); return; }
    if (p[0] === 'leavesend') { t.disabled = true; leaveGo('ask', leaveBody(false), function () { say('Sent to the COO.'); leaveList(); }).then(function () { t.disabled = false; }); return; }
    if (p[0] === 'leaveback') { t.disabled = true; leaveGo('cancel', { id: +p[1] }, function () { say('Taken back.'); leaveList(); }).then(function () { t.disabled = false; }); return; }
    if (p[0] === 'mail') { W.on = true; W.pg = 'mail'; mailList(p[1]); window.scrollTo(0, 0); return; }
    if (p[0] === 'mailopen') { mailGo('get', { id: +p[1] }, function (r) { W.m.one = r.mail; window.scrollTo(0, 0); setTimeout(function () { refresh(1); }, 300); }); return; }
    if (p[0] === 'mailmore') { t.disabled = true; mailGo('list', { f: W.m.f, before: W.m.items[W.m.items.length - 1].id }, function (r) { W.m.items = W.m.items.concat(r.items); W.m.more = r.more; }); return; }
    if (p[0] === 'mailnew' || p[0] === 'mailreply' || p[0] === 'mailext') { var y = W.m.one, R = crypto.getRandomValues(new Uint8Array(10)); W.m.write = { to: p[0] === 'mailreply' ? y.from : '', subject: p[0] === 'mailreply' ? (/^re:/i.test(y.subject) ? y.subject : 'Re: ' + y.subject) : '', reply: p[0] === 'mailreply' ? y.id : 0, rid: [].map.call(R, function (v) { return ('0' + v.toString(16)).slice(-2); }).join('') }; if (p[0] === 'mailext') W.m.write.ext = ''; if (p[0] === 'mailreply' && !W.m.offices.some(function (o) { return o.a === y.from; })) W.m.write.ext = y.from; W.m.one = null; view(); return; }
    if (p[0] === 'mailsend') { t.disabled = true; mailGo('send', { ext: q('#qmT') ? q('#qmT').value.trim() || '-' : '', to: all('[data-to]').filter(function (z) { return z.checked; }).map(function (z) { return z.getAttribute('data-to'); }), subject: q('#qmS').value, text: q('#qmB').value, reply: W.m.write.reply, rid: W.m.write.rid }, function () { say('Sent.'); q('#qmB').remove(); W.m.write = null; mailList('sent'); }).then(function () { t.disabled = false; }); return; }
    if (p[0] === 'inv') { W.on = true; W.pg = 'inv'; if (p[1]) W.iv.f = p[1]; view(); if (!p[1]) window.scrollTo(0, 0); invLoad(); return; }
    if (p[0] === 'fix') { W.on = true; W.pg = 'fix'; view(); window.scrollTo(0, 0); refresh(1); return; }
    if (p[0] === 'invlead') { W.on = false; try { openLead(p[1]); } catch (z) { say('Search for the student in My Leads.', true); } return; }
    if (p[0] === 'fixhide') { W.fx = Date.now() + ((W.d && W.d.fix || []).some(fixLate) ? 18e5 : 72e5); var z = t.closest('.qwn'); if (z) z.remove(); return; }
    if (p[0] === 'fixsave') { fixSave(p[1], t); return; }
    if (p[0] === 'open') { W.on = true; W.pg = 'web'; view(); window.scrollTo(0, 0); refresh(1); return; }
    if (p[0] === 'again') { W.wait = 0; W.err = ''; view(); refresh(1); return; }
    if (p[0] === 'tab') { W.tab = p[1]; view(); return; }
    if (p[0] === 'grab') { t.disabled = true; t.textContent = 'Grabbing…'; ask('grab', { id: +p[1] }).then(function (r) { if (r.ok) { say('It is yours. Call now.'); W.tab = 'mine'; W.on = true; W.pg = 'web'; view(); } else say(r.error || 'Could not grab it.', true); t.disabled = false; t.textContent = 'Grab'; return refresh(1).then(function () { if (W.on) view(); }); }, function () { say('Connection problem. Please try again.', true); t.disabled = false; t.textContent = 'Grab'; }); return; }
    if (p[0] === 'sell') { sell(p[1]); return; }
    if (p[0] === 'called') { act('called', p[1], '', t).then(function (k) { if (k) say('Saved.'); }); return; }
    if (p[0] === 'sold') { act('sold', p[1], '', t).then(function (k) { if (k) say('Closed as sold.'); }); return; }
    if (p[0] === 'ask') { var b = q('.qwask', t.closest('[data-item]')); b.innerHTML = '<label class="fl">' + (p[1] === 'nobuy' ? 'Why? (a few words)' : 'Note (optional)') + '</label><input class="in" maxlength="200"><div class="acts"><button class="btn p" data-qw="send|' + p[1] + '|' + p[2] + '">Save</button><button class="btn" data-qw="tab|mine">Cancel</button></div>'; q('input', b).focus(); return; }
    if (p[0] === 'send') { act(p[1], p[2], q('input', t.closest('.qwask')).value, t).then(function (k) { if (k) { say('Saved.'); view(); } }); }
  }, true);

  /* the portal draws its page again after every change; the menu entry and this page are put back each time */
  function hook() {
    if (typeof window.render !== 'function') return setTimeout(hook, 300);
    var r0 = window.render; window.render = function () { var x = r0.apply(this, arguments); try { if (W.on) view(); else marks(); } catch (e) {} return x; };
    var lo = window.logout; if (typeof lo === 'function') window.logout = function () { var k = W.k; W.on = false; W.d = null; W.k = ''; W.seen = null; W.tag = ''; keep(); all('.qwn').forEach(function (n) { n.remove(); }); if (k) post('end', { k: k }).catch(function () {}); return lo.apply(this, arguments); };
    setInterval(function () { if (!document.hidden && signed()) { if (!q('#qwNav')) marks(); refresh(); } }, EV);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(refresh, 500); });
    (function first() { if (signed()) { marks(); setTimeout(refresh, 2500); } else setTimeout(first, 1500); })();
  }
  var st = document.createElement('style');
  document.addEventListener('change', function (e) { var v = e.target; if (v.matches && v.matches('[data-fix] [data-f=version]')) { var b = q('[data-f=batch_id]', v.closest('[data-fix]')); b.innerHTML = fixOpts(v.value, b.value); } });
  st.textContent = '.qfh{display:flex;flex-wrap:wrap;gap:6px 12px;justify-content:space-between;align-items:flex-start}.qfh>div{flex:1 1 230px;min-width:0;overflow-wrap:anywhere}.qfg{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:12px;margin-top:12px}.card.qfl{border-left:5px solid #C62828}.qwn.qfl{border-left-color:#C62828}.qwn.qfl small{color:#C62828}.qlg{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin-top:10px}#qwLv{--ic:url("data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23000\' stroke-width=\'1.8\' stroke-linecap=\'round\' stroke-linejoin=\'round\'><rect x=\'3.5\' y=\'5\' width=\'17\' height=\'15\' rx=\'2\'/><path d=\'M3.5 10h17M8 3v4M16 3v4M9.5 17.500l5-4.500M9.500 13l5 4.500\'/></svg>")}#qwInv,#qwInvT{--ic:url("data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23000\' stroke-width=\'1.8\' stroke-linecap=\'round\' stroke-linejoin=\'round\'><path d=\'M6 3h12v18l-3-1.8-3 1.8-3-1.8-3 1.8zM9 8h6M9 12h6M9 16h3\'/></svg>")}#qwMail,#qwMailT{--ic:url("data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23000\' stroke-width=\'1.8\' stroke-linecap=\'round\' stroke-linejoin=\'round\'><rect x=\'3\' y=\'5\' width=\'18\' height=\'14\' rx=\'2\'/><path d=\'M3 7l9 6 9-6\'/></svg>")}#qwMailT,#qwInvT{position:relative}.qmr{display:block;width:100%;text-align:left;font:inherit;color:inherit;cursor:pointer}.qmr b{display:block;margin:4px 0;font-weight:500}.qmr.un{border-left:5px solid var(--p,#6B2C71)}.qmr.un b{font-weight:700}.qmt{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.qmh{font-size:19px!important;text-transform:none!important;letter-spacing:0!important;color:inherit!important;margin:14px 0 6px;overflow-wrap:anywhere}#qmF{width:100%;border:0;display:block;height:120px;margin-top:14px}.qmo{display:flex;flex-wrap:wrap;gap:4px 18px;margin:8px 0 12px}#qwFix,#qwFixT{--ic:url("data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23000\' stroke-width=\'1.8\' stroke-linecap=\'round\' stroke-linejoin=\'round\'><circle cx=\'9.5\' cy=\'8\' r=\'3.5\'/><path d=\'M3.5 20c.5-3.6 3-5.4 6-5.4M13 20.5l.5-2.4 5-5 2 2-5 5z\'/></svg>")}#qwFixT{position:relative}.qfe{color:#B3261E;font-size:13px;margin-top:5px;overflow-wrap:anywhere}.qfk{display:flex;gap:8px;align-items:center;margin-top:9px;font-size:14px}.qfk input{width:20px;height:20px;flex:none}.qwf{border-left-color:#C0392B}#qwNav,#qwTab{--ic:url("data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23000\' stroke-width=\'1.8\' stroke-linecap=\'round\' stroke-linejoin=\'round\'><circle cx=\'12\' cy=\'12\' r=\'9\'/><path d=\'M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18\'/></svg>")}.nv[data-tab="sell"],.tb[data-tab="sell"]{--ic:url("data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23000\' stroke-width=\'1.8\' stroke-linecap=\'round\' stroke-linejoin=\'round\'><path d=\'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11\'/></svg>")}#qwTab{position:relative}#qwTab>.bd,#qwFixT>.bd,#qwMailT>.bd{position:absolute;top:2px;right:14%;font-size:10px!important;width:auto;min-width:16px;height:16px;line-height:16px;padding:0 4px;box-sizing:border-box;border-radius:9px;text-align:center;color:#2A0F2F;-webkit-mask:none;mask:none;opacity:1;background:var(--gold,#D3AD6B)}' +
    '.qwt{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 14px}.qwt button{border:1px solid var(--line,#ddd);background:#fff;border-radius:999px;min-height:40px;padding:8px 16px;font-weight:600;font-size:14px;color:var(--mut,#666);cursor:pointer}.qwt button.on{background:var(--p,#6B2C71);border-color:var(--p,#6B2C71);color:#fff}' +
    '.qwc{display:flex;gap:14px;align-items:center;justify-content:space-between}.qwc>div:first-child{min-width:0;flex:1}.qwc b{overflow-wrap:anywhere}.qwc p,#qwBox .card p{margin:8px 0 0;overflow-wrap:anywhere;white-space:pre-wrap}.qwc>.btn,.qwc>.pill{flex:none}#qwBox .acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.qwask .in{margin-top:6px}.qwask .fl{display:block;margin-top:12px}' +
    '.qwn{position:fixed;right:18px;bottom:22px;z-index:60;width:min(340px,calc(100vw - 28px));box-sizing:border-box;background:#fff;color:#1F1A24;border-radius:16px;border-left:6px solid var(--gold,#D3AD6B);box-shadow:0 18px 50px -12px rgba(42,15,47,.45);padding:16px 18px;animation:qwin .45s cubic-bezier(.2,1.2,.4,1),qwpu 2.4s ease-in-out .6s 3}.qwn small{display:block;font-weight:700;font-size:12px;color:var(--p,#6B2C71)}.qwn b{display:block;margin:4px 24px 2px 0;font-size:16px;line-height:1.35;overflow-wrap:anywhere}.qwn span{font-size:13px;color:#6E6878;overflow-wrap:anywhere}.qwn>div{display:flex;gap:8px;margin-top:12px}.qwx{position:absolute;top:8px;right:8px;width:34px;height:34px;border:0;background:none;font-size:22px;color:#6E6878;cursor:pointer}' +
    '@keyframes qwin{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}@keyframes qwpu{50%{box-shadow:0 18px 50px -12px rgba(42,15,47,.45),0 0 0 8px rgba(211,173,107,.28)}}@media(max-width:899px){.qwn{right:14px;bottom:96px}}@media(prefers-reduced-motion:reduce){.qwn{animation:none}}';
  document.head.appendChild(st); hook();
})();
