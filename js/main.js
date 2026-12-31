(function () {
  var nav = document.getElementById('nav');
  var burger = document.getElementById('burger');
  var menu = document.getElementById('menu');
  var t = window.I18N || {};

  function onScroll() { nav.classList.toggle('solid', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  burger.addEventListener('click', function () {
    var open = menu.classList.toggle('open');
    burger.setAttribute('aria-expanded', String(open));
  });
  menu.addEventListener('click', function (e) {
    if (e.target.closest('a')) {
      menu.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
    }
  });

  document.getElementById('year').textContent = new Date().getFullYear();

  // Map: load Google only after an explicit click (privacy).
  var map = document.getElementById('map');
  var loadBtn = document.getElementById('loadMap');
  if (map && loadBtn) {
    loadBtn.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = map.getAttribute('data-src');
      f.title = map.getAttribute('data-title') || '';
      f.loading = 'lazy';
      f.referrerPolicy = 'no-referrer-when-downgrade';
      map.appendChild(f);
      var c = map.querySelector('.map-consent');
      if (c) c.remove();
    });
  }

  // Hero photo row: the centre photo opens wide, then hands over to the next one.
  // Each photo is a full-size image cut to a rounded pill, so nothing is stretched.
  var row = document.getElementById('heroRow');
  if (row) {
    var pills = Array.prototype.slice.call(row.children);
    var count = pills.length, half = count / 2;
    var focus = pills.map(function (p) { return parseFloat(p.getAttribute('data-focus')); });
    var calm = !!window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    // pill size by distance from the centre: [distance, width, height] as a share of the row height
    var SIZES = [[0, 1.2, 1], [1, 0.33, 0.84], [2, 0.235, 0.7], [3, 0.15, 0.56], [3.5, 0, 0.48]];
    var HOLD = 2900, MOVE = 1100;
    var at = 0, from = 0, to = 0, started = 0, nextAt = performance.now() + 1900, held = false, seen = true, raf = 0, H = 0, W = 0;
    var sizeAt = function (d) {
      d = Math.abs(d);
      var i = 1; while (i < SIZES.length - 1 && d > SIZES[i][0]) i++;
      var a = SIZES[i - 1], b = SIZES[i], k = Math.min(1, (d - a[0]) / (b[0] - a[0]));
      return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    };
    var around = function (d) { return ((d + half) % count + count) % count - half; };
    var loadPhoto = function (p) {
      var img = p.firstElementChild, src = img.getAttribute('data-src');
      if (src) { img.src = src; img.removeAttribute('data-src'); }
    };
    var draw = function () {
      var fit = window.innerWidth < 700 ? Math.min(1, window.innerWidth / (H * 2.35)) : 1, gap = H * 0.022;
      var list = pills.map(function (p, i) {
        var d = around(i - at), z = sizeAt(d);
        if (Math.abs(d) < 5) loadPhoto(p);
        return { i: i, d: d, w: z[0] * H * fit, k: z[1], g: gap * Math.min(1, z[0] / 0.1) };
      }).sort(function (a, b) { return a.d - b.d; });
      var x = -list.reduce(function (s, o) { return s + o.w + o.g; }, 0) / 2;
      list.forEach(function (o) {
        var w = Math.min(W, o.w / o.k), left = Math.max(0, Math.min(W - w, focus[o.i] * W - w / 2));
        var r = Math.min(w / 2, H * (o.w / H > 0.6 ? 0.09 : 0.17)), st = pills[o.i].style;
        st.transform = 'translateX(' + (x + o.g / 2 - left * o.k) + 'px) scale(' + o.k + ')';
        st.clipPath = 'inset(0 ' + (W - w - left) + 'px 0 ' + left + 'px round ' + r + 'px)';
        st.visibility = o.w < 2 ? 'hidden' : 'visible';
        x += o.w + o.g;
      });
    };
    var ease = function (u) { return u < 0.5 ? 8 * Math.pow(u, 4) : 1 - Math.pow(-2 * u + 2, 4) / 2; };
    var tick = function (now) {
      if (started) {
        var u = calm ? 1 : Math.max(0, Math.min(1, (now - started) / MOVE));
        at = from + (to - from) * ease(u);
        if (u === 1) { at = ((to % count) + count) % count; started = 0; }
        draw();
      } else if (!calm && !held && now > nextAt) { turn(1); }
      raf = seen ? requestAnimationFrame(tick) : 0;
    };
    var turn = function (k) { from = at; to = at + k; started = performance.now(); nextAt = started + HOLD; };
    var measure = function () { H = row.clientHeight; W = H * 1.2; draw(); };
    pills.forEach(function (p, i) {
      p.addEventListener('click', function () { var k = Math.round(around(i - at)); if (!started && k) turn(k); });
    });
    var startX = null;
    row.addEventListener('pointerdown', function (e) { startX = e.clientX; });
    window.addEventListener('pointerup', function (e) {
      if (startX !== null && Math.abs(e.clientX - startX) > 40 && !started) turn(e.clientX < startX ? 1 : -1);
      startX = null;
    });
    // stay still while someone points at the photos or moves through them with the keyboard
    var hold = function () { held = true; };
    var release = function () { held = false; nextAt = Math.max(nextAt, performance.now() + 900); };
    row.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hold(); });
    row.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') release(); });
    row.addEventListener('focusin', function (e) { if (e.target.matches(':focus-visible')) hold(); });
    row.addEventListener('focusout', release);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        seen = en[en.length - 1].isIntersecting;
        if (seen && !raf) raf = requestAnimationFrame(tick);
      }).observe(row);
    }
    window.addEventListener('load', function () { pills.forEach(loadPhoto); });
    window.addEventListener('resize', measure);
    row.classList.add('on');
    measure();
    raf = requestAnimationFrame(tick);
  }

  // Photo gallery lightbox
  var lb = document.getElementById('lightbox');
  var thumbs = Array.prototype.slice.call(document.querySelectorAll('a[data-lightbox]'));
  if (lb && thumbs.length) {
    var lbImg = lb.querySelector('.lb-img');
    var lbCount = lb.querySelector('.lb-count');
    var idx = 0, opener = null;
    var show = function (i) {
      idx = (i + thumbs.length) % thumbs.length;
      lbImg.src = thumbs[idx].getAttribute('href');
      lbImg.alt = thumbs[idx].getAttribute('data-alt') || '';
      lbCount.textContent = (idx + 1) + ' / ' + thumbs.length;
      var nx = new Image(); nx.src = thumbs[(idx + 1) % thumbs.length].getAttribute('href');
    };
    var open = function (i, from) {
      opener = from; show(i); lb.hidden = false; document.body.style.overflow = 'hidden';
      lb.querySelector('.lb-close').focus();
    };
    var close = function () {
      lb.hidden = true; document.body.style.overflow = ''; lbImg.removeAttribute('src');
      if (opener) opener.focus();
    };
    thumbs.forEach(function (a, i) { a.addEventListener('click', function (e) { e.preventDefault(); open(i, a); }); });
    lb.querySelector('.lb-close').addEventListener('click', close);
    lb.querySelector('.lb-prev').addEventListener('click', function () { show(idx - 1); });
    lb.querySelector('.lb-next').addEventListener('click', function () { show(idx + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.classList.contains('lb-figure')) close(); });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(idx - 1);
      else if (e.key === 'ArrowRight') show(idx + 1);
      else if (e.key === 'Tab') {
        var f = lb.querySelectorAll('button'); var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    var tx = null;
    lb.addEventListener('touchstart', function (e) { tx = e.changedTouches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (tx === null) return; var dx = e.changedTouches[0].clientX - tx; tx = null;
      if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  // About-section video: silent loop, loaded only when near the viewport, paused when off-screen.
  // Reduced-motion and data-saver visitors keep the still poster image.
  var av = document.getElementById('aboutVideo');
  if (av) {
    var avConn = navigator.connection || {};
    var avSkip = (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || avConn.saveData;
    if (!avSkip && 'IntersectionObserver' in window) {
      var avLoaded = false;
      var avIo = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            if (!avLoaded) {
              avLoaded = true;
              av.src = (window.matchMedia && matchMedia('(max-width: 860px)').matches) ? av.getAttribute('data-small') : av.getAttribute('data-large');
            }
            var pr = av.play(); if (pr && pr.catch) pr.catch(function () {});
          } else if (avLoaded) { av.pause(); }
        });
      }, { rootMargin: '200px 0px', threshold: 0.15 });
      avIo.observe(av);
    }
  }

  // Preachings: the YouTube player loads only after a click; earlier messages play in the same player; live banner
  var vf = document.getElementById('vidFrame');
  if (vf) {
    var vlang = document.documentElement.lang || 'en';
    var LOC = { en: 'en-GB', de: 'de-AT', fr: 'fr-FR' };
    var stage = vf.querySelector('.vid-stage');
    var vThumb = document.getElementById('vidThumb');
    var vPlay = document.getElementById('vidPlay');
    var vCap = document.getElementById('vidCap');
    var vKicker = document.getElementById('vidKicker');
    var shareBtn = document.getElementById('shareBtn');
    var vGrid = document.getElementById('vGrid');
    var svcTpl = vf.getAttribute('data-all') || '{date}';
    var nowLive = vf.getAttribute('data-now-live') || 'LIVE';
    var shareText = vf.getAttribute('data-share-text') || '';
    var latestKicker = vKicker ? vKicker.textContent : '';
    var curId = (vPlay.href.match(/[?&]v=([A-Za-z0-9_-]{11})/) || [])[1];
    var fmtD = function (iso) { return new Date(iso + 'T00:00:00Z').toLocaleDateString(LOC[vlang] || 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); };
    var capFor = function (v) { return /\d{2}\/\d{2}\/\d{4}/.test(v.title || '') ? svcTpl.replace('{date}', fmtD(v.date)) : (v.title || ''); };
    // A preview picture that fails is asked for once more, then hidden: the purple background is better than a broken-picture sign
    var thumbFail = function (img) {
      var src = img.getAttribute('src') || '';
      if (/[?&]r=1/.test(src)) { img.style.visibility = 'hidden'; return; }
      setTimeout(function () { if (img.getAttribute('src') === src) img.src = src + (src.indexOf('?') < 0 ? '?' : '&') + 'r=1'; }, 1500);
    };
    var isThumb = function (t) { return t && t.tagName === 'IMG' && /thumb\//.test(t.getAttribute('src') || ''); };
    document.addEventListener('error', function (e) { if (isThumb(e.target)) thumbFail(e.target); }, true);
    document.addEventListener('load', function (e) { if (isThumb(e.target)) e.target.style.visibility = ''; }, true);
    document.querySelectorAll('img[src*="thumb/"]').forEach(function (i) { if (i.complete && !i.naturalWidth && i.currentSrc) thumbFail(i); });
    var stopEmbed = function () {
      var f = stage.querySelector('iframe'); if (f) f.remove();
      vf.classList.remove('playing');
    };
    var showVideo = function (v, kicker, caption) {
      stopEmbed();
      curId = v.id;
      vThumb.src = '/thumb/' + v.id + '.jpg';
      vPlay.href = 'https://www.youtube.com/watch?v=' + v.id;
      vCap.textContent = caption || capFor(v);
      if (vKicker) vKicker.textContent = kicker || '';
      shareBtn.href = 'https://wa.me/?text=' + encodeURIComponent(shareText + ' https://youtu.be/' + v.id);
    };
    var embed = function (id) {
      stopEmbed();
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&hl=' + vlang;
      f.title = vf.getAttribute('data-embed-title') || 'YouTube';
      f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      f.setAttribute('allowfullscreen', '');
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      stage.appendChild(f);
      vf.classList.add('playing');
    };
    vPlay.addEventListener('click', function (e) { e.preventDefault(); embed(curId); });
    if (vGrid) {
      vGrid.addEventListener('click', function (e) {
        var a = e.target.closest('.vcard'); if (!a) return;
        e.preventDefault();
        var v = { id: a.getAttribute('data-id'), date: a.getAttribute('data-date'), title: a.getAttribute('data-title') };
        showVideo(v, '');
        embed(v.id);
        var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
        vf.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
      });
    }
    // Keep the page fresh without a redeploy: ask the worker for the current channel list and live status
    if (window.fetch) {
      fetch('/api/videos', { headers: { Accept: 'application/json' } }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (!d || !d.videos || !d.videos.length) return;
        var playing = vf.classList.contains('playing');
        if (!playing && d.videos[0].id !== curId) {
          showVideo(d.videos[0], latestKicker);
          if (vGrid) {
            var html = d.videos.slice(1, 7).map(function (v) {
              var label = /\d{2}\/\d{2}\/\d{4}/.test(v.title || '') ? svcTpl.split(' · ')[0] : v.title;
              return '<a class="vcard" href="https://www.youtube.com/watch?v=' + v.id + '" data-id="' + v.id + '" data-date="' + v.date + '" data-title="' + String(v.title || '').replace(/"/g, '&quot;') + '" target="_blank" rel="noopener">' +
                '<div class="vthumb"><img src="/thumb/' + v.id + '.jpg?q=mq" alt="" width="320" height="180" loading="lazy"><i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></i></div>' +
                '<div class="vmeta"><b>' + fmtD(v.date) + '</b><span></span></div></a>';
            }).join('');
            vGrid.innerHTML = html;
            vGrid.querySelectorAll('.vmeta span').forEach(function (s, i) {
              var v = d.videos[i + 1]; s.textContent = /\d{2}\/\d{2}\/\d{4}/.test(v.title || '') ? svcTpl.split(' · ')[0] : (v.title || '');
            });
          }
        }
        if (d.live && !playing) {
          var row = document.getElementById('liveRow'); if (row) row.hidden = false;
          showVideo({ id: d.live, date: '', title: '' }, '', nowLive);
        }
      }).catch(function () {});
    }
  }

  // Offerings flow: gift type -> amount -> pay
  var gf = document.getElementById('giveFlow');
  if (gf) {
    var cfg = JSON.parse(gf.getAttribute('data-cfg'));
    gf.classList.add('js');
    var panels = gf.querySelectorAll('.gf-panel');
    var stepLis = gf.querySelectorAll('.gf-steps li');
    var state = { type: null, amount: null };
    var cur = 1;
    var lang = document.documentElement.lang || 'en';
    var fmt = function (n) {
      try { return new Intl.NumberFormat(lang, { style: 'currency', currency: cfg.currency }).format(n); } catch (e) { return n + ' ' + cfg.currency; }
    };
    var go = function (n) {
      cur = n;
      panels.forEach(function (p) { p.hidden = Number(p.getAttribute('data-step')) !== n; });
      stepLis.forEach(function (li) {
        var s = Number(li.getAttribute('data-s'));
        li.classList.toggle('on', s === n); li.classList.toggle('done', s < n);
      });
      var h = gf.querySelector('.gf-panel[data-step="' + n + '"] h3');
      if (h) h.focus({ preventScroll: true });
      gf.scrollIntoView({ block: 'start', behavior: 'smooth' });
    };
    var err = function (n, msg) { gf.querySelector('.gf-panel[data-step="' + n + '"] .gf-err').textContent = msg || ''; };
    var customWrap = gf.querySelector('.gf-custom');
    var customIn = document.getElementById('gf-custom');
    gf.querySelectorAll('input[name="gf-amt"]').forEach(function (r) {
      r.addEventListener('change', function () {
        var other = r.value === 'other' && r.checked;
        customWrap.hidden = !other;
        if (other) customIn.focus();
        err(2, '');
      });
    });
    gf.querySelectorAll('input[name="gf-type"]').forEach(function (r) { r.addEventListener('change', function () { err(1, ''); }); });

    var readAmount = function () {
      var sel = gf.querySelector('input[name="gf-amt"]:checked');
      if (!sel) return null;
      var v = sel.value === 'other' ? parseFloat(String(customIn.value).replace(',', '.')) : parseFloat(sel.value);
      if (!isFinite(v) || v < 1) return null;
      return Math.round(v * 100) / 100;
    };
    var setMethod = function (el, href) {
      if (href) { el.setAttribute('href', href); el.removeAttribute('aria-disabled'); }
      else { el.removeAttribute('href'); el.setAttribute('aria-disabled', 'true'); }
    };
    var prepareStep3 = function () {
      document.getElementById('gf-sum').textContent = cfg.names[state.type] + ' · ' + fmt(state.amount);
      var stripeUrl = cfg.stripe[state.type] || '';
      setMethod(gf.querySelector('[data-m="card"]'), stripeUrl);
      document.getElementById('gf-stripe-note').hidden = !stripeUrl;
      var pp = cfg.paypalMe ? 'https://www.paypal.me/' + encodeURIComponent(cfg.paypalMe) + '/' + state.amount + cfg.currency : '';
      setMethod(gf.querySelector('[data-m="paypal"]'), pp);
      document.getElementById('gf-holder').textContent = cfg.bank.holder;
      document.getElementById('gf-iban').textContent = cfg.bank.iban;
      var bicEl = document.getElementById('gf-bic'); if (bicEl) bicEl.textContent = cfg.bank.bic;
      document.getElementById('gf-ref').textContent = cfg.names[state.type];
    };
    gf.addEventListener('click', function (e) {
      var b = e.target.closest('button, a');
      if (!b || !gf.contains(b)) return;
      if (b.hasAttribute('data-back')) { go(cur - 1); return; }
      if (b.hasAttribute('data-next')) {
        if (cur === 1) {
          var t = gf.querySelector('input[name="gf-type"]:checked');
          if (!t) { err(1, gf.getAttribute('data-err-type')); return; }
          state.type = t.value; go(2);
        } else if (cur === 2) {
          var a = readAmount();
          if (a === null) { err(2, gf.getAttribute('data-err-amount')); return; }
          state.amount = a; prepareStep3(); go(3);
        }
        return;
      }
      if (b.getAttribute('data-m') === 'bank') {
        var box = document.getElementById('gf-bank');
        var open = box.hidden;
        box.hidden = !open; b.setAttribute('aria-expanded', String(open));
        return;
      }
      if (b.classList.contains('gf-copy')) {
        var txt = document.getElementById(b.getAttribute('data-copy-target')).textContent;
        var done = function () {
          var old = b.textContent; b.textContent = gf.getAttribute('data-copied');
          setTimeout(function () { b.textContent = old; }, 1500);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () {});
        return;
      }
      if (b.tagName === 'A' && b.getAttribute('aria-disabled') === 'true') e.preventDefault();
    });
    customIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); gf.querySelector('.gf-panel[data-step="2"] [data-next]').click(); } });
  }

  // Language switch: stay on the same page and scroll position; preload the other languages so it feels instant
  var logicalPage = function () { return location.pathname.replace(/^\/(de|fr)(\/|$)/, '/'); };
  try {
    var savedPos = sessionStorage.getItem('lgm-lang-scroll');
    if (savedPos) {
      sessionStorage.removeItem('lgm-lang-scroll');
      var sp = JSON.parse(savedPos);
      if (sp.page === logicalPage() && sp.y > 0 && !location.hash) window.scrollTo({ top: sp.y, left: 0, behavior: 'instant' });
    }
  } catch (e) {}
  var langLinks = document.querySelectorAll('.nav-langs a[hreflang], .menu .lang a[hreflang]');
  langLinks.forEach(function (a) {
    a.addEventListener('click', function () {
      try { sessionStorage.setItem('lgm-lang-scroll', JSON.stringify({ page: logicalPage(), y: window.scrollY })); } catch (e) {}
    });
  });
  var prefetchLangs = function () {
    var seen = {};
    langLinks.forEach(function (a) {
      if (a.getAttribute('aria-current') || seen[a.href]) return;
      seen[a.href] = 1;
      var l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.href; document.head.appendChild(l);
    });
  };
  if ('requestIdleCallback' in window) requestIdleCallback(prefetchLangs, { timeout: 3000 }); else setTimeout(prefetchLangs, 1500);

  // Scroll reveal
  var items = document.querySelectorAll('.card, .about-grid > *, .visit-grid > *, .leader-grid > *, .watch .wrap > *, .social-link');
  items.forEach(function (i) { i.classList.add('reveal'); });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    items.forEach(function (i) { io.observe(i); });
  } else {
    items.forEach(function (i) { i.classList.add('in'); });
  }
})();
