/* Install App (v26, 25 Dec 2026): the same file for the staff, teacher, student and sales portals.
   - a small card offers the app after sign-in; "Not Now" keeps it quiet for 3, 7, then 14 days
   - every element with data-install opens the window; all of it is hidden inside the installed app
   - Chrome, Edge, Samsung Internet install with one press; other browsers get the exact steps of the device
   - /install is the same window as a page, to send as a link
   The page's <head> must hold the small catcher that keeps the browser's install event in window.__bip. */
(function () {
  if (window.__qecInst === document) return; window.__qecInst = document;
  var D = document, H = D.documentElement, UA = navigator.userAgent, KEY = 'qecInstall', framed = false; try { framed = window.top !== window.self; } catch (e) { framed = true; }
  var host = (location.hostname.match(/^(admin|teacher|student|sales)\./i) || [0, 'admin'])[1].toLowerCase();
  var APP = { admin: 'QEC Staff', teacher: 'QEC Teacher', student: 'QEC Student', sales: 'QEC Sales' }[host], SITE = location.origin + '/install';
  var FULL = { admin: 'Staff Portal', teacher: 'Teacher Portal', student: 'Student Portal', sales: 'Sales Portal' }[host];
  var iPad = /Macintosh/.test(UA) && navigator.maxTouchPoints > 1, ios = /iPhone|iPad|iPod/.test(UA) || iPad, andr = /Android/i.test(UA), mac = !ios && /Macintosh/.test(UA);
  var inapp = /FBAN|FBAV|FB_IAB|Instagram|Messenger|WhatsApp|Line\/|TikTok|Snapchat|GSA\//i.test(UA) || (andr && /; wv\)/.test(UA));
  var DEV = ios ? 'ios' : andr ? 'and' : mac ? 'mac' : 'win', page = D.getElementById('qecInstall'), sel = DEV, box = null, card = null, last = null, since = 0, busy = false;
  function isApp() { try { return navigator.standalone === true || ['standalone', 'minimal-ui', 'fullscreen', 'window-controls-overlay'].some(function (m) { return matchMedia('(display-mode: ' + m + ')').matches && (m !== 'fullscreen' || !D.fullscreenElement); }); } catch (e) { return false; } }
  var opened = isApp();
  function mem(o) { try { if (o) localStorage.setItem(KEY, JSON.stringify(o)); return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return o || {}; } }
  var M = mem(), lang = M.lang === 'bn' ? 'bn' : 'en'; if (typeof M.until !== 'number') M.until = 0;
  function put() { mem(M); }
  function quiet(days) { M.n = (M.n || 0) + 1; M.until = Date.now() + (days || [3, 7, 14][Math.min(M.n, 3) - 1]) * 864e5; put(); }
  var SV = function (p) { return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var I = { get: SV('<path d="M12 4v10M8 10.500l4 4 4-4M5 19.500h14"/>'), share: SV('<path d="M12 14V3.500M8.500 7L12 3.500 15.500 7M7 10.500H5.500v10h13v-10H17"/>'), dots: SV('<path d="M12 5.500v.01M12 12v.01M12 18.500v.01"/>'), plus: SV('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.500v7M8.500 12h7"/>'), ok: SV('<path d="M5 12.500l4.500 4.500L19 7.500"/>'), globe: SV('<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c5 5 5 12 0 17c-5-5-5-12 0-17"/>'), menu: SV('<rect x="3.500" y="5" width="17" height="14" rx="2"/><path d="M3.500 9.500h17"/>') };
  var T = {
    en: {
      title: 'Install ' + APP, sub: 'Opens from its own icon, in its own window. No store, almost no space.', card: 'Use the ' + FULL + ' like an app, with its own icon.', go: 'Install App', how: 'Show Me How', later: 'Not Now', close: 'Close', other: 'Another Device', dev: { and: 'Android', ios: 'iPhone / iPad', win: 'Windows', mac: 'Mac' },
      one: 'This browser can install it with one press.', done: 'Installed. Open ' + APP + ' from your home screen, taskbar or Dock.', had: 'Already installed on this device? Open ' + APP + ' from its icon.', no: 'Nothing was installed. You can do it any time.', signin: 'Sign in once inside the app; it then stays signed in like the browser.', link: 'Copy The Link', copied: 'Link Copied', chrome: 'Open In Chrome', open: 'Open The ' + FULL,
      wa: 'You are inside another app’s browser, which cannot install apps. Open this page in ' + (ios ? 'Safari' : 'Chrome') + ' first.', send: 'To install on another device, open this address there:',
      and: [['globe', 'Open this page in <b>Chrome</b>.'], ['dots', 'Press the <b>⋮</b> menu at the top right.'], ['plus', 'Press <b>Install app</b> or <b>Add to Home screen</b>, then <b>Install</b>.'], ['ok', 'Open <b>' + APP + '</b> from the home screen.']], andn: 'Samsung Internet: press ≡, then Add page to, then Home screen.',
      ios: [['share', 'Press <b>Share</b>. If you do not see it, press <b>•••</b> first.'], ['plus', 'Scroll down and press <b>Add to Home Screen</b>.'], ['ok', 'If it shows <b>Open as Web App</b>, keep it on. Press <b>Add</b>.'], ['get', 'Open <b>' + APP + '</b> from the home screen and sign in once.']], iosn: 'Safari is the surest choice. In Chrome, Share is beside the address.',
      win: [['globe', 'Open this page in <b>Chrome</b> or <b>Edge</b>.'], ['get', 'Press the <b>install icon</b> at the right end of the address bar.'], ['menu', 'No icon? Chrome: <b>⋮ › Cast, save and share › Install page as app</b>. Edge: <b>… › More tools › Apps › Install this site as an app</b>.'], ['ok', 'Press <b>Install</b>. You can pin it to the taskbar.']], winn: '',
      mac: [['share', '<b>Safari</b> (macOS Sonoma or newer): in the top menu press <b>File › Add to Dock</b>, then <b>Add</b>.'], ['get', '<b>Chrome</b> or <b>Edge</b>: press the <b>install icon</b> at the right end of the address bar, then <b>Install</b>.'], ['menu', 'No icon in Chrome? <b>⋮ › Cast, save and share › Install page as app</b>.'], ['ok', 'Open <b>' + APP + '</b> from the Dock or Launchpad.']], macn: ''
    },
    bn: {
      title: APP + ' অ্যাপ ইনস্টল করুন', sub: 'নিজের আইকন থেকে আলাদা উইন্ডোতে খুলবে। কোনো স্টোর লাগে না, জায়গাও প্রায় লাগে না।', card: 'পোর্টালটি অ্যাপের মতো ব্যবহার করুন, নিজের আইকনসহ।', go: 'ইনস্টল করুন', how: 'কীভাবে করব', later: 'এখন না', close: 'বন্ধ করুন', other: 'অন্য ডিভাইস', dev: { and: 'অ্যান্ড্রয়েড', ios: 'আইফোন / আইপ্যাড', win: 'উইন্ডোজ', mac: 'ম্যাক' },
      one: 'এই ব্রাউজারে এক চাপেই ইনস্টল হবে।', done: 'ইনস্টল হয়েছে। হোম স্ক্রিন, টাস্কবার বা ডক থেকে ' + APP + ' খুলুন।', had: 'আগেই ইনস্টল করা থাকলে আইকন থেকে ' + APP + ' খুলুন।', no: 'কিছু ইনস্টল হয়নি। যেকোনো সময় করতে পারবেন।', signin: 'অ্যাপের ভেতরে একবার সাইন ইন করুন; এরপর ব্রাউজারের মতোই সাইন ইন থাকবে।', link: 'লিংক কপি করুন', copied: 'লিংক কপি হয়েছে', chrome: 'ক্রোমে খুলুন', open: 'পোর্টাল খুলুন',
      wa: 'আপনি অন্য একটি অ্যাপের ব্রাউজারে আছেন, এখান থেকে ইনস্টল হয় না। আগে পেজটি ' + (ios ? 'সাফারিতে' : 'ক্রোমে') + ' খুলুন।', send: 'অন্য ডিভাইসে ইনস্টল করতে সেখানে এই ঠিকানা খুলুন:',
      and: [['globe', 'পেজটি <b>Chrome</b>-এ খুলুন।'], ['dots', 'উপরে ডানে <b>⋮</b> মেনু চাপুন।'], ['plus', '<b>Install app</b> বা <b>Add to Home screen</b> চাপুন, তারপর <b>Install</b>।'], ['ok', 'হোম স্ক্রিন থেকে <b>' + APP + '</b> খুলুন।']], andn: 'Samsung Internet: ≡ চাপুন, তারপর Add page to, তারপর Home screen।',
      ios: [['share', '<b>Share</b> চাপুন। না দেখলে আগে <b>•••</b> চাপুন।'], ['plus', 'নিচে নেমে <b>Add to Home Screen</b> চাপুন।'], ['ok', '<b>Open as Web App</b> দেখালে চালু রাখুন। <b>Add</b> চাপুন।'], ['get', 'হোম স্ক্রিন থেকে <b>' + APP + '</b> খুলে একবার সাইন ইন করুন।']], iosn: 'Safari ব্যবহার করাই সবচেয়ে নিশ্চিত। Chrome-এ Share থাকে ঠিকানার পাশে।',
      win: [['globe', 'পেজটি <b>Chrome</b> বা <b>Edge</b>-এ খুলুন।'], ['get', 'ঠিকানার ঘরের ডান পাশে <b>ইনস্টল আইকন</b> চাপুন।'], ['menu', 'আইকন নেই? Chrome: <b>⋮ › Cast, save and share › Install page as app</b>। Edge: <b>… › More tools › Apps › Install this site as an app</b>।'], ['ok', '<b>Install</b> চাপুন। চাইলে টাস্কবারে পিন করুন।']], winn: '',
      mac: [['share', '<b>Safari</b> (macOS Sonoma বা নতুন): উপরের মেনু থেকে <b>File › Add to Dock</b>, তারপর <b>Add</b> চাপুন।'], ['get', '<b>Chrome</b> বা <b>Edge</b>: ঠিকানার ঘরের ডান পাশে <b>ইনস্টল আইকন</b> চাপুন, তারপর <b>Install</b>।'], ['menu', 'Chrome-এ আইকন নেই? <b>⋮ › Cast, save and share › Install page as app</b>।'], ['ok', 'Dock বা Launchpad থেকে <b>' + APP + '</b> খুলুন।']], macn: ''
    }
  };
  var css = 'html.qiapp [data-install],html.qiapp .qi-only{display:none!important}' +
    '.qi-m,.qi-c,.qi-p{font:400 15px/1.5 Inter,"Noto Sans Bengali","Hind Siliguri",system-ui,-apple-system,"Segoe UI",sans-serif;color:#1F1A24;text-align:left;letter-spacing:0;box-sizing:border-box}.qi-m *,.qi-c *,.qi-p *{box-sizing:border-box}' +
    '.qi-m{position:fixed;inset:0;z-index:10050;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(24,12,30,.58)}' +
    '.qi-b{width:min(480px,100%);max-height:calc(100vh - 32px);max-height:calc(100dvh - 32px);overflow:auto;overscroll-behavior:contain;background:#fff;border-radius:20px;padding:20px;box-shadow:0 24px 70px rgba(20,8,28,.42);outline:0}' +
    '.qi-h{display:flex;gap:14px;align-items:center;margin:0 0 14px}.qi-h img,.qi-c img{flex:none;width:52px;height:52px;border-radius:13px;box-shadow:0 0 0 1px #E7E1EA}.qi-h div{flex:1;min-width:0}.qi-h b{display:block;font-size:19px;line-height:1.3}.qi-h small{display:block;font-size:14px;color:#675D70;margin-top:2px}' +
    '.qi-l{align-self:flex-start;border:1px solid #D9CEDD;background:#fff;color:#6B2C71;border-radius:10px;min-height:38px;padding:4px 11px;font-family:inherit;font-weight:600;font-size:14px;cursor:pointer;white-space:nowrap}' +
    '.qi-t{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin:16px 0 10px;padding:4px;border-radius:13px;background:#F3ECF5}.qi-t button{border:0;background:none;border-radius:10px;min-height:42px;padding:4px;font-family:inherit;font-weight:600;font-size:13.5px;line-height:1.2;color:#5B4B62;cursor:pointer}.qi-t button.qi-on{background:#fff;color:#6B2C71;box-shadow:0 1px 4px rgba(42,15,47,.18)}' +
    '.qi-s{list-style:none;margin:0;padding:0}.qi-s li{display:flex;gap:12px;align-items:flex-start;padding:9px 0;border-top:1px solid #F0EAF2}.qi-s li:first-child{border-top:0}.qi-s i{flex:none;width:36px;height:36px;border-radius:11px;background:#F3ECF5;color:#6B2C71;display:grid;place-items:center;font-style:normal}.qi-s li>span{flex:1;min-width:0;padding-top:6px;overflow-wrap:anywhere}' +
    '.qi-n{font-size:14px;color:#675D70;margin:8px 0 0}.qi-w{background:#FBF0D6;color:#5F3E00;border-radius:12px;padding:11px 13px;font-size:14.5px;margin:0 0 12px}.qi-ok{background:#E3F3EA;color:#155C37;border-radius:12px;padding:11px 13px;margin:0 0 12px}' +
    '.qi-a{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}.qi-x{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:9px 17px;border-radius:12px;border:1px solid #6B2C71;background:#fff;color:#6B2C71;font-family:inherit;font-weight:600;font-size:15px;line-height:1.2;text-decoration:none;cursor:pointer;flex:1 1 auto}.qi-x.qi-1{background:#6B2C71;color:#fff}.qi-x:hover{filter:brightness(.96)}.qi-m :focus-visible,.qi-c :focus-visible,.qi-p :focus-visible{outline:3px solid #D3AD6B;outline-offset:2px}' +
    '.qi-u{margin-top:12px;padding-top:12px;border-top:1px solid #F0EAF2;font-size:14px;color:#675D70}.qi-u b{display:block;color:#1F1A24;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all}' +
    '.qi-c{position:fixed;z-index:62;right:16px;top:78px;width:min(380px,calc(100vw - 24px));background:#fff;border:1px solid #E7E1EA;border-radius:18px;padding:14px;box-shadow:0 16px 44px rgba(42,15,47,.26);animation:qi .3s ease both}.qi-r{display:flex;gap:12px;align-items:center}.qi-c b{display:block;font-size:16px}.qi-c p{margin:2px 0 0;font-size:14px;line-height:1.4;color:#675D70}.qi-c .qi-a{margin-top:12px}.qi-c .qi-x{min-height:44px}' +
    '@keyframes qi{from{opacity:0;transform:translateY(10px)}}@media (prefers-reduced-motion:reduce){.qi-c{animation:none}}' +
    '@media (max-width:700px){.qi-c{left:12px;right:12px;top:auto;bottom:calc(12px + env(safe-area-inset-bottom));width:auto}' + (host === 'sales' ? '.qi-c{bottom:calc(84px + env(safe-area-inset-bottom))}' : '') + '}' +
    '@media (max-width:520px){.qi-m{align-items:flex-end;padding:0}.qi-b{border-radius:20px 20px 0 0;max-height:92vh;max-height:92dvh;padding-bottom:calc(20px + env(safe-area-inset-bottom))}.qi-t{grid-template-columns:repeat(2,1fr)}}@media print{.qi-c,.qi-m{display:none!important}}';
  var st = D.createElement('style'); st.textContent = css; D.head.appendChild(st);
  if (opened || framed) H.classList.add('qiapp');
  function bip() { return window.__bip || null; }
  function icon() { return '<img src="/icon-192.png" alt="" width="52" height="52">'; }
  function panel(msg, bad) {
    var t = T[lang], can = !!bip() && sel === DEV, L = t[sel], h = '<div class="qi-h">' + icon() + '<div><b id="qiT">' + t.title + '</b><small>' + t.sub + '</small></div><button type="button" class="qi-l" data-qi="lang" lang="' + (lang === 'en' ? 'bn' : 'en') + '">' + (lang === 'en' ? 'বাংলা' : 'English') + '</button></div>';
    if (msg) h += '<div class="' + (bad ? 'qi-w' : 'qi-ok') + '" role="status">' + msg + '</div>';
    if (inapp && !msg) h += '<div class="qi-w">' + t.wa + '</div><div class="qi-a" style="margin:0 0 4px">' + (andr ? '<a class="qi-x qi-1" href="intent://' + location.host + '/install#Intent;scheme=https;package=com.android.chrome;end">' + t.chrome + '</a>' : '') + '<button type="button" class="qi-x" data-qi="copy">' + t.link + '</button></div>';
    if (can) h += '<button type="button" class="qi-x qi-1" data-qi="go" style="width:100%;min-height:52px;font-size:16.5px">' + I.get + t.go + '</button><p class="qi-n" style="text-align:center">' + t.one + '</p>';
    var fin = msg && !bad; /* installed: no more steps */
    if (!fin) h += '<div class="qi-t" role="tablist" aria-label="' + t.other + '">' + ['and', 'ios', 'win', 'mac'].map(function (d) { return '<button type="button" role="tab" aria-selected="' + (d === sel) + '" class="' + (d === sel ? 'qi-on' : '') + '" data-qi="dev:' + d + '">' + t.dev[d] + '</button>'; }).join('') + '</div>';
    if (!can && !fin) h += '<ol class="qi-s">' + L.map(function (s) { return '<li><i>' + I[s[0]] + '</i><span>' + s[1] + '</span></li>'; }).join('') + '</ol>' + (t[sel + 'n'] ? '<p class="qi-n">' + t[sel + 'n'] + '</p>' : '') + (sel === DEV && !ios ? '<p class="qi-n">' + t.had + '</p>' : '') + (sel === 'mac' || sel === 'win' ? '<p class="qi-n">' + t.signin + '</p>' : '');
    if (sel !== DEV || page || fin) h += '<div class="qi-u">' + t.send + '<b>' + SITE + '</b></div>';
    h += '<div class="qi-a">' + (inapp && !msg ? '' : '<button type="button" class="qi-x" data-qi="copy">' + t.link + '</button>') + (page ? '<a class="qi-x qi-1" href="/">' + t.open + '</a>' : '<button type="button" class="qi-x" data-qi="close">' + t.close + '</button>') + '</div>';
    return h;
  }
  function draw(msg, bad) { var x = page || (box && box.firstChild); if (!x) return; var top = x.scrollTop; x.innerHTML = panel(msg, bad); x.scrollTop = msg ? 0 : top; }
  function shut() { if (!box) return; box.remove(); box = null; try { if (last && last.isConnected) last.focus({ preventScroll: true }); } catch (e) {} }
  function open() { if (page || framed) return; drop(); shut(); last = D.activeElement; sel = DEV; box = D.createElement('div'); box.className = 'qi-m'; box.innerHTML = '<div class="qi-b" role="dialog" aria-modal="true" aria-labelledby="qiT" tabindex="-1"></div>'; D.body.appendChild(box); draw(); box.firstChild.focus({ preventScroll: true }); }
  function go() {
    var e = bip(); if (!e) { open(); return; }
    window.__bip = null; /* an install event can be used once; the browser sends a new one when it may be asked again */
    var fail = function () { if (!box && !page) open(); else draw(); };
    try { Promise.resolve(e.prompt()).catch(function () {}); e.userChoice.then(function (r) { if (r && r.outcome === 'accepted') { M.done = 1; put(); drop(); if (box || page) draw(T[lang].done); } else { quiet(); drop(); if (box || page) draw(T[lang].no, 1); } }, fail); } catch (x) { fail(); }
  }
  function copy(b) { var ok = function () { b.textContent = T[lang].copied; }; var old = function () { var i = D.createElement('textarea'); i.value = SITE; i.style.cssText = 'position:fixed;opacity:0'; (box || D.body).appendChild(i); i.select(); try { if (D.execCommand('copy')) ok(); } catch (e) {} i.remove(); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(SITE).then(ok, old); else old(); }
  function drop() { if (card) { card.remove(); card = null; } }
  /* is a sign-in, loading screen, message or window open? then the card waits */
  function covered() { var n = D.querySelector('.ntoast,.qwn'); if (n && n.offsetWidth) return true; var p = D.querySelector('input[type=password]'); if (p && p.offsetParent !== null) return true; var e = D.elementFromPoint(innerWidth / 2, innerHeight / 2); for (; e && e !== D.body && e !== H; e = e.parentElement) if (e !== card && getComputedStyle(e).position === 'fixed') return true; return false; }
  function offer() {
    if (page || opened || framed || box || busy || D.body.classList.contains('vw') || M.done || Date.now() < M.until || D.hidden) { if (box) drop(); return; }
    if (covered() || (host === 'sales' && !D.querySelector('#app .tabs,#app aside.rail'))) { if (card) card.style.display = 'none'; return; }
    if (card) { card.style.display = ''; var gb = card.querySelector('[data-qi=card]'); if (gb) gb.textContent = T[lang][bip() ? 'go' : 'how']; return; }
    var a = D.activeElement; if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return;
    since = Date.now(); card = D.createElement('div'); card.className = 'qi-c'; card.setAttribute('role', 'region'); card.setAttribute('aria-label', T[lang].title);
    card.innerHTML = '<div class="qi-r">' + icon() + '<div><b>' + T[lang].title + '</b><p>' + T[lang].card + '</p></div></div><div class="qi-a"><button type="button" class="qi-x" data-qi="later">' + T[lang].later + '</button><button type="button" class="qi-x qi-1" data-qi="card">' + T[lang][bip() ? 'go' : 'how'] + '</button></div>'; D.body.appendChild(card);
  }
  D.addEventListener('click', function (e) {
    var c = e.target && e.target.closest; if (!c) return;
    if (card && !card.contains(e.target) && Date.now() - since > 2500) { busy = true; drop(); } /* the person is working: out of the way, back at the next visit */
    if (box && e.target === box) { shut(); return; }
    var o = e.target.closest('[data-install]'); if (o) { e.preventDefault(); e.stopPropagation(); open(); return; }
    var b = e.target.closest('[data-qi]'); if (!b) return; var k = b.getAttribute('data-qi');
    e.stopPropagation();
    if (k === 'close') shut(); else if (k === 'later') { quiet(); drop(); } else if (k === 'go') go(); else if (k === 'copy') copy(b);
    else if (k === 'card') { if (bip()) go(); else { quiet(7); open(); } }
    else if (k === 'lang') { lang = lang === 'en' ? 'bn' : 'en'; M.lang = lang; put(); draw(); }
    else if (k.indexOf('dev:') === 0) { sel = k.slice(4); draw(); }
  }, true);
  D.addEventListener('keydown', function (e) {
    if (!box) return; if (e.key === 'Escape') { e.stopPropagation(); shut(); return; }
    if (e.key === 'Tab') { var f = box.querySelectorAll('button,a[href]'), a = D.activeElement; if (e.shiftKey && (a === f[0] || a === box.firstChild)) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } }
  }, true);
  D.addEventListener('focusin', function (e) { if (card && !card.contains(e.target) && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { busy = true; drop(); } });
  addEventListener('popstate', shut);
  addEventListener('qec-bip', function () { if (M.done) { delete M.done; put(); } if (box || page) draw(); }); /* the browser offers it: so it is not installed (any more) */
  addEventListener('appinstalled', function () { M.done = 1; put(); window.__bip = null; drop(); if (box || page) draw(T[lang].done); });
  /* the sales portal draws its own screens: put the button on the sign-in, in the side menu and on My Account */
  function sales() {
    if (opened || framed) return; var ic = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v10M8 10.500l4 4 4-4M5 19.500h14"/></svg>') + '")';
    var add = function (p, cls, before, txt) { var b = D.createElement('button'); b.type = 'button'; b.className = cls; b.setAttribute('data-install', ''); b.innerHTML = txt; if (/nv/.test(cls)) b.style.setProperty('--ic', ic); p.insertBefore(b, before || null); return b; };
    var l = D.querySelector('.login .lc'); if (l && !l.querySelector('[data-install]')) add(l, 'btn', null, 'Install App').style.cssText = 'width:100%;margin-top:12px';
    var r = D.querySelector('#app>aside.rail .box'); if (r && !r.querySelector('[data-install]')) { var o = r.querySelector('[data-go="out"]'); add(o ? o.parentNode : r, 'nv', o, '<span class="i"></span>Install App'); }
    var on = false; try { on = S.tab === 'acct'; } catch (e) {} var c = on && D.querySelector('#app main .card,#app .main .card,#app .wrap .card'); if (c && !D.getElementById('qiAcct')) { var d = D.createElement('div'); d.id = 'qiAcct'; d.className = 'card qi-only'; d.innerHTML = '<h3>Install App</h3><p class="mut" style="margin:4px 0 10px">Open the portal from its own icon on this phone or computer.</p>'; add(d, 'btn p', null, 'Install App'); c.parentNode.insertBefore(d, c); }
  }
  if (host === 'sales' && !page) { var w = 0; new MutationObserver(function () { if (!w) w = requestAnimationFrame(function () { w = 0; sales(); }); }).observe(D.body, { childList: true, subtree: true }); sales(); }
  if (page) { if (opened) { location.replace('/'); return; } D.title = 'Install ' + APP + ' · QEC Academy'; draw(); }
  else if (!opened && !framed) setTimeout(function () { offer(); setInterval(offer, 900); }, 2500);
  if ('serviceWorker' in navigator && !framed) addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); });
})();
