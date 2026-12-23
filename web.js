/* QEC Sales Portal: website requests (23 Dec 2026).
   Book requests from qecacademy.com show to the whole sales team at once; the first person who presses Grab gets it.
   Also shows the demo classes the COO / CEO fixed for this person's own leads.
   Data comes from the QEC backend (admin.<domain>/api/fast/web), not from the CRM sheet, so it is instant and never
   makes the CRM wait. The screen of the CRM itself is not changed; removing this file's line in index.html removes it. */
(function () {
  if (window.__qecWeb || !/^sales\./i.test(location.hostname) && !window.QEC_WEB_API) return; window.__qecWeb = 1;
  var API = window.QEC_WEB_API || 'https://admin.' + location.hostname.replace(/^sales\./i, '') + '/api/fast/web/';
  var W = { on: false, d: null, k: '', tag: '', err: '', seen: null, busy: 0, wait: 0, tab: 'open' }, EV = 45000;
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
      W.err = ''; news(r); var same = JSON.stringify(W.d) === JSON.stringify(r); W.d = r; if (!same) { marks(); if (W.on && !typing()) view(); }
    }, function (e) { W.busy = 0; W.wait = Date.now() + (e && e.signin ? 600000 : 60000); W.err = (e && e.error) || 'No connection. Trying again.'; if (W.on && !W.d) view(); });
  }
  function typing() { var a = document.activeElement; return !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.closest('#qwBox')); }

  /* ---- a new request: moving card with a Grab button, and a short sound ---- */
  function news(r) {
    var ids = r.open.map(function (x) { return x.id; }), old = W.seen; W.seen = ids;
    all('.qwn').forEach(function (n) { if (ids.indexOf(+n.getAttribute('data-id')) < 0) n.remove(); });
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
  function marks() {
    if (!signed()) return;
    var rail = q('#app>aside.rail .box'), tabs = q('#app .tabs'), a = q('#qwNav'), b = q('#qwTab');
    if (rail && !a) { a = document.createElement('button'); a.id = 'qwNav'; a.className = 'nv'; a.setAttribute('data-qw', 'open'); var after = q('.nv[data-tab="dues"]', rail) || q('.nv', rail); if (after) after.parentNode.insertBefore(a, after.nextSibling); }
    if (a) { a.innerHTML = '<span class="i"></span>Website Requests' + badge(); a.classList.toggle('on', W.on); }
    if (tabs && !b) { b = document.createElement('button'); b.id = 'qwTab'; b.className = 'tb'; b.setAttribute('data-qw', 'open'); tabs.appendChild(b); }
    if (b) { b.innerHTML = '<span></span>Website' + badge(); b.classList.toggle('on', W.on); }
    if (W.on) all('#app .nv.on,#app .tb.on').forEach(function (x) { if (x !== a && x !== b) x.classList.remove('on'); });
  }

  /* ---- the page ---- */
  function wa(p, t) { return 'https://wa.me/88' + E(p) + '?text=' + encodeURIComponent(t); }
  function line(x) { return join([x.items && x.items + (x.copies > 1 ? ' × ' + x.copies : ''), x.cls, x.area]); }
  function view() {
    var m = q('#app main'); if (!m || !signed()) return; marks(); var h1 = q('#app .dtop h1'); if (h1) h1.textContent = 'Website Requests';
    all('.qwn').forEach(function (n) { n.remove(); });
    var d = W.d, o = '<div id="qwBox">';
    if (!d) { m.innerHTML = o + '<div class="card">' + (W.err ? E(W.err) + ' <button class="btn" data-qw="again">Try Again</button>' : 'Loading…') + '</div></div>'; return; }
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
    if (p[0] === 'open') { W.on = true; view(); window.scrollTo(0, 0); refresh(1); return; }
    if (p[0] === 'again') { W.wait = 0; W.err = ''; view(); refresh(1); return; }
    if (p[0] === 'tab') { W.tab = p[1]; view(); return; }
    if (p[0] === 'grab') { t.disabled = true; t.textContent = 'Grabbing…'; ask('grab', { id: +p[1] }).then(function (r) { if (r.ok) { say('It is yours. Call now.'); W.tab = 'mine'; W.on = true; view(); } else say(r.error || 'Could not grab it.', true); t.disabled = false; t.textContent = 'Grab'; return refresh(1).then(function () { if (W.on) view(); }); }, function () { say('Connection problem. Please try again.', true); t.disabled = false; t.textContent = 'Grab'; }); return; }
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
  st.textContent = '#qwNav,#qwTab{--ic:url("data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23000\' stroke-width=\'1.8\' stroke-linecap=\'round\' stroke-linejoin=\'round\'><circle cx=\'12\' cy=\'12\' r=\'9\'/><path d=\'M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18\'/></svg>")}.nv[data-tab="sell"],.tb[data-tab="sell"]{--ic:url("data:image/svg+xml,<svg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23000\' stroke-width=\'1.8\' stroke-linecap=\'round\' stroke-linejoin=\'round\'><path d=\'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11\'/></svg>")}#qwTab{position:relative}#qwTab>.bd{position:absolute;top:2px;right:14%;font-size:10px!important;width:auto;min-width:16px;height:16px;line-height:16px;padding:0 4px;box-sizing:border-box;border-radius:9px;text-align:center;color:#2A0F2F;-webkit-mask:none;mask:none;opacity:1;background:var(--gold,#D3AD6B)}' +
    '.qwt{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 14px}.qwt button{border:1px solid var(--line,#ddd);background:#fff;border-radius:999px;min-height:40px;padding:8px 16px;font-weight:600;font-size:14px;color:var(--mut,#666);cursor:pointer}.qwt button.on{background:var(--p,#6B2C71);border-color:var(--p,#6B2C71);color:#fff}' +
    '.qwc{display:flex;gap:14px;align-items:center;justify-content:space-between}.qwc>div:first-child{min-width:0;flex:1}.qwc b{overflow-wrap:anywhere}.qwc p,#qwBox .card p{margin:8px 0 0;overflow-wrap:anywhere;white-space:pre-wrap}.qwc>.btn,.qwc>.pill{flex:none}#qwBox .acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.qwask .in{margin-top:6px}.qwask .fl{display:block;margin-top:12px}' +
    '.qwn{position:fixed;right:18px;bottom:22px;z-index:60;width:min(340px,calc(100vw - 28px));box-sizing:border-box;background:#fff;color:#1F1A24;border-radius:16px;border-left:6px solid var(--gold,#D3AD6B);box-shadow:0 18px 50px -12px rgba(42,15,47,.45);padding:16px 18px;animation:qwin .45s cubic-bezier(.2,1.2,.4,1),qwpu 2.4s ease-in-out .6s 3}.qwn small{display:block;font-weight:700;font-size:12px;color:var(--p,#6B2C71)}.qwn b{display:block;margin:4px 24px 2px 0;font-size:16px;line-height:1.35;overflow-wrap:anywhere}.qwn span{font-size:13px;color:#6E6878;overflow-wrap:anywhere}.qwn>div{display:flex;gap:8px;margin-top:12px}.qwx{position:absolute;top:8px;right:8px;width:34px;height:34px;border:0;background:none;font-size:22px;color:#6E6878;cursor:pointer}' +
    '@keyframes qwin{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}@keyframes qwpu{50%{box-shadow:0 18px 50px -12px rgba(42,15,47,.45),0 0 0 8px rgba(211,173,107,.28)}}@media(max-width:899px){.qwn{right:14px;bottom:96px}}@media(prefers-reduced-motion:reduce){.qwn{animation:none}}';
  document.head.appendChild(st); hook();
})();
