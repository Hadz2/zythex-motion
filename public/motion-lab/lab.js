/* Zythex Labs · Motion lab. Plain JS, no dependencies. Animates transform and opacity only. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var mqRM = matchMedia("(prefers-reduced-motion: reduce)");
  var fine = matchMedia("(hover: hover) and (pointer: fine)");
  var RM = function () { return root.classList.contains("rm"); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var money = function (n) { return Number.isInteger(n) ? "$" + n : "$" + n.toFixed(2); };
  var reflow = function (el) { return el.offsetWidth; };

  /* ------------------------------------------------ saved choices */
  var KEY = "zx-motion-lab";
  var state = { v: {}, keep: {} };
  try { var saved = JSON.parse(localStorage.getItem(KEY)); if (saved && saved.v) state = saved; } catch (e) {}
  var save = function () { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };

  if (mqRM.matches) root.classList.add("rm");
  mqRM.addEventListener && mqRM.addEventListener("change", function (e) { root.classList.toggle("rm", e.matches); syncRM(); });

  /* ------------------------------------------------ rolling digits */
  function roll(el, text) {
    text = String(text);
    var cols = el.querySelectorAll(".dg>span");
    var shape = text.replace(/\d/g, "0");
    if (el.dataset.shape !== shape) {
      el.dataset.shape = shape;
      el.setAttribute("aria-label", text);
      var html = "";
      for (var i = 0; i < text.length; i++) {
        var ch = text[i];
        if (/\d/.test(ch)) {
          html += '<span class="dg" aria-hidden="true"><span style="--n:0">';
          for (var d = 0; d < 10; d++) html += "<i>" + d + "</i>";
          html += "</span></span>";
        } else html += '<span aria-hidden="true">' + ch + "</span>";
      }
      el.innerHTML = html;
      cols = el.querySelectorAll(".dg>span");
      reflow(el);
    }
    el.setAttribute("aria-label", text);
    var k = 0;
    for (var j = 0; j < text.length; j++) if (/\d/.test(text[j])) cols[k++].style.setProperty("--n", text[j]);
  }

  /* ------------------------------------------------ text reveal */
  function splitText(el, mode) {
    var txt = el.dataset.txt || (el.dataset.txt = el.textContent.trim());
    el.setAttribute("aria-label", txt);
    el.dataset.mode = mode;
    var words = txt.split(/\s+/);
    if (mode === "b") {
      el.innerHTML = words.map(function (w) { return '<span class="rt-m" aria-hidden="true">' + w + "</span>"; }).join(" ");
      var lines = [], top = null;
      $$(".rt-m", el).forEach(function (s, i) {
        if (top === null || s.offsetTop > top + 2) { lines.push([]); top = s.offsetTop; }
        lines[lines.length - 1].push(words[i]);
      });
      el.innerHTML = lines.map(function (l, i) {
        return '<span class="rt-line" aria-hidden="true"><span class="rt-l" style="--i:' + i + '">' + l.join(" ") + "</span></span>";
      }).join("");
    } else {
      el.innerHTML = words.map(function (w, i) {
        var inner = '<span class="rt-w" style="--i:' + i + '">' + w + "</span>";
        return mode === "a" ? '<span class="rt-mask" aria-hidden="true">' + inner + "</span>" : '<span aria-hidden="true">' + inner + "</span>";
      }).join(" ");
    }
  }
  function playText(el) {
    el.classList.remove("in");
    reflow(el);
    requestAnimationFrame(function () { el.classList.add("in"); });
  }
  var textIO = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { playText(e.target); textIO.unobserve(e.target); } });
  }, { rootMargin: "0px 0px -15% 0px" });

  var introH = $(".intro h1");
  splitText(introH, "a");
  textIO.observe(introH);
  var demoTexts = [$("#demoHead"), $("#demoSub")];
  function setTextMode(v, replay) {
    demoTexts.forEach(function (el) { splitText(el, v); if (replay) playText(el); else textIO.observe(el); });
  }
  var rsT;
  addEventListener("resize", function () {
    clearTimeout(rsT);
    rsT = setTimeout(function () {
      demoTexts.forEach(function (el) { if (el.dataset.mode === "b") { var was = el.classList.contains("in"); splitText(el, "b"); if (was) el.classList.add("in"); } });
    }, 150);
  });

  /* ------------------------------------------------ magnetic buttons */
  function magnetize(btn) {
    var r;
    btn.addEventListener("pointerenter", function (e) {
      r = btn.getBoundingClientRect();
      btn.style.setProperty("--px", ((e.clientX - r.left) / r.width * 100) + "%");
      btn.style.setProperty("--py", ((e.clientY - r.top) / r.height * 100) + "%");
    });
    btn.addEventListener("pointermove", function (e) {
      if (!fine.matches || RM() || btn.disabled) return;
      r = r || btn.getBoundingClientRect();
      var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      btn.classList.add("moving");
      btn.style.setProperty("--mx", clamp(dx * 0.18, -10, 10).toFixed(2) + "px");
      btn.style.setProperty("--my", clamp(dy * 0.3, -6, 6).toFixed(2) + "px");
    });
    btn.addEventListener("pointerleave", function (e) {
      r = btn.getBoundingClientRect();
      btn.style.setProperty("--px", ((e.clientX - r.left) / r.width * 100) + "%");
      btn.style.setProperty("--py", ((e.clientY - r.top) / r.height * 100) + "%");
      btn.classList.remove("moving");
      btn.style.setProperty("--mx", "0px");
      btn.style.setProperty("--my", "0px");
      r = null;
    });
  }
  $$(".mbtn").forEach(magnetize);

  /* ------------------------------------------------ 08 announcement bar */
  var MSGS = [
    "<b>Site Opening Sale</b> · buy one, get one free through Dec 25",
    "Free shipping on orders over <b>$120</b>",
    "Free BAC Water at $100 · free GHK-Cu 50 mg at $200",
    "Order by <b>2 PM CT</b> for same-day dispatch, 7 days a week"
  ];
  var ann = $("#announce"), anTrack = $("#anTrack"), anRow = $("#anRow");
  anTrack.innerHTML = MSGS.map(function (m, i) { return '<p class="an-msg' + (i === 0 ? " on" : "") + '">' + m + "</p>"; }).join("");
  var half = MSGS.map(function (m) { return "<span>" + m + "</span>"; }).join("");
  anRow.innerHTML = half + half;
  var anI = 0, anTimer = null, anPaused = false;
  function anNext() {
    if (anPaused || document.hidden || ann.dataset.v === "c") return;
    var ms = $$(".an-msg", anTrack), cur = ms[anI];
    anI = (anI + 1) % ms.length;
    var nx = ms[anI];
    cur.classList.remove("on"); cur.classList.add("out");
    nx.classList.remove("out");
    if (ann.dataset.v === "a") { nx.style.transition = "none"; reflow(nx); nx.style.transition = ""; }
    nx.classList.add("on");
    setTimeout(function () { cur.classList.remove("out"); }, 700);
  }
  function anStart() { clearInterval(anTimer); anTimer = setInterval(anNext, 4200); }
  var anResume;
  ann.addEventListener("pointerenter", function () { anPaused = true; ann.classList.add("paused"); });
  ann.addEventListener("pointerleave", function () { anPaused = false; ann.classList.remove("paused"); });
  ann.addEventListener("touchstart", function () {
    anPaused = true; ann.classList.add("paused"); clearTimeout(anResume);
    anResume = setTimeout(function () { anPaused = false; ann.classList.remove("paused"); }, 4000);
  }, { passive: true });
  anStart();

  /* ------------------------------------------------ 01 nav + scroll loop */
  var nav = $("#nav"), lastY = scrollY, ticking = false, bgEl = $("#bg");
  var para = $("#para"), paraImgs = $$("#paraImg img"), paraSteps = $$(".para-step"), paraS = $("#paraS"), paraWrap = $("#paraImg");
  var menuOpen = false;
  function onScroll() {
    ticking = false;
    var y = scrollY, d = y - lastY;
    nav.style.setProperty("--nav-y", Math.max(10, 46 - y) + "px");
    nav.classList.toggle("sc", y > 8);
    if (nav.dataset.v === "a" && !menuOpen) {
      if (y > 140 && d > 6) nav.classList.add("hide");
      else if (d < -6 || y < 140) nav.classList.remove("hide");
    } else nav.classList.remove("hide");
    if (Math.abs(d) > 6 || y < 140) lastY = y;
    if (document.body.dataset.bg === "c" && !RM()) bgEl.style.setProperty("--sy", y.toFixed(0));
    paraTick();
  }
  function paraTick() {
    var r = para.getBoundingClientRect();
    if (r.bottom < -100 || r.top > innerHeight + 100) return;
    var p = clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
    var v = para.dataset.v, rm = RM();
    var py = rm ? 0 : (0.5 - p) * (v === "c" ? 30 : 70);
    var ps = 1;
    if (v === "b" && !rm) { var q = clamp(p * 1.6, 0, 1); ps = 1.16 - 0.16 * (1 - Math.pow(1 - q, 3)); }
    paraWrap.style.setProperty("--py", py.toFixed(1) + "px");
    paraWrap.style.setProperty("--ps", ps.toFixed(4));
    var idx = v === "c" ? clamp(Math.floor(p * 4), 0, 3) : 0;
    paraImgs.forEach(function (im, i) { im.classList.toggle("on", i === idx); });
    paraS.textContent = paraImgs[idx].dataset.s;
    paraSteps.forEach(function (s) { s.classList.toggle("on", p >= +s.dataset.at); });
  }
  addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  /* menu + index */
  var menuBtn = $("#menuBtn"), navMenu = $("#navMenu"), specs = $$(".spec");
  navMenu.innerHTML = specs.map(function (s) {
    return '<a href="#' + s.id + '"><span>' + $(".num", s).textContent + "</span>" + s.dataset.title + "</a>";
  }).join("");
  function setMenu(open) {
    menuOpen = open;
    navMenu.hidden = !open;
    menuBtn.setAttribute("aria-expanded", String(open));
    if (open) nav.classList.remove("hide");
  }
  menuBtn.addEventListener("click", function () { setMenu(!menuOpen); });
  $("#idxBtn").addEventListener("click", function () { setMenu(!menuOpen); });
  navMenu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && menuOpen) { setMenu(false); menuBtn.focus(); } });
  document.addEventListener("click", function (e) { if (menuOpen && !e.target.closest("#nav") && !e.target.closest("#idxBtn")) setMenu(false); });

  /* chips */
  var chips = $("#chips");
  chips.innerHTML = specs.map(function (s) {
    return '<a href="#' + s.id + '" data-k="' + s.dataset.key + '"><span>' + $(".num", s).textContent + "</span>" + s.dataset.title + "</a>";
  }).join("");

  /* ------------------------------------------------ 04 floating vials */
  var floatStage = $("#floatStage"), fvImgs = $$("#floatStage .fv-in img"), depth = [0.7, 1, 0.8];
  floatStage.addEventListener("pointermove", function (e) {
    if (floatStage.dataset.v !== "c" || RM()) return;
    var r = floatStage.getBoundingClientRect();
    var nx = ((e.clientX - r.left) / r.width - 0.5) * 2, ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
    fvImgs.forEach(function (im, i) {
      im.style.setProperty("--fx", (nx * 10 * depth[i]).toFixed(1) + "px");
      im.style.setProperty("--fy", (ny * 6 * depth[i]).toFixed(1) + "px");
    });
  });
  function resetFloat() { fvImgs.forEach(function (im) { im.style.setProperty("--fx", "0px"); im.style.setProperty("--fy", "0px"); }); }
  floatStage.addEventListener("pointerleave", resetFloat);

  /* ------------------------------------------------ 06 certificate */
  var certStage = $("#certStage"), certBtn = $("#certBtn"), purity = $("#purity"), cert = $("#cert");
  $$(".cert-tests li").forEach(function (li, i) { li.style.setProperty("--i", i); });
  var countRaf;
  function countUp() {
    cancelAnimationFrame(countRaf);
    var to = +purity.dataset.val, t0 = performance.now(), dur = 1100;
    if (RM()) { purity.textContent = to.toFixed(2); return; }
    (function step(t) {
      var p = clamp((t - t0 - 350) / dur, 0, 1), e = 1 - Math.pow(1 - p, 4);
      purity.textContent = (to * e).toFixed(2);
      if (p < 1) countRaf = requestAnimationFrame(step);
    })(t0);
  }
  function setCert(open) {
    var was = certStage.classList.contains("open");
    if (!open && was && certStage.dataset.v === "b" && !RM()) {
      certStage.classList.add("closing");
      setTimeout(function () { certStage.classList.remove("closing"); }, 720);
    }
    if (open) certStage.classList.remove("closing");
    certStage.classList.toggle("open", open);
    certBtn.setAttribute("aria-pressed", String(open));
    cert.setAttribute("aria-hidden", String(!open));
    $(".mlabel", certBtn).textContent = open ? "Hide certificate" : "Show certificate";
    if (open && certStage.dataset.v === "c") countUp(); else { cancelAnimationFrame(countRaf); purity.textContent = purity.dataset.val; }
  }
  certBtn.addEventListener("click", function () { setCert(!certStage.classList.contains("open")); });
  new IntersectionObserver(function (es, io) {
    es.forEach(function (e) { if (e.isIntersecting) { setTimeout(function () { setCert(true); }, 300); io.disconnect(); } });
  }, { threshold: 0.6 }).observe(certStage);

  /* ------------------------------------------------ 09 cart (state shared with cards) */
  var cart = [
    { id: "bpc-157-10mg", name: "BPC-157", s: "10 mg", price: 35, qty: 1 },
    { id: "ghk-cu-100mg", name: "GHK-Cu", s: "100 mg", price: 40, qty: 1 },
    { id: "semax-10mg", name: "Semax", s: "10 mg", price: 25, qty: 1 }
  ];
  var drawer = $("#drawer"), panel = $(".dr-panel", drawer), drItems = $("#drItems"), badge = $("#badge");
  var lastFocus = null;
  function itemHTML(it) {
    return '<li class="dr-it" data-id="' + it.id + '"><img src="img/' + it.id + '-r1.webp" alt="" width="56" height="56" loading="lazy">' +
      "<div><p>" + it.name + "</p><small>" + it.s + "</small></div>" +
      '<div class="r"><b class="mono roll line"></b><span class="qty"><button data-q="-1" aria-label="Decrease ' + it.name + '">−</button><b class="mono roll q"></b><button data-q="1" aria-label="Increase ' + it.name + '">+</button></span></div></li>';
  }
  function renderCart(rebuild) {
    if (rebuild) drItems.innerHTML = cart.map(itemHTML).join("");
    cart.forEach(function (it) {
      var li = drItems.querySelector('[data-id="' + it.id + '"]');
      if (!li) return;
      roll($(".q", li), it.qty);
      roll($(".line", li), money(it.price * it.qty));
    });
    var sub = cart.reduce(function (a, it) { return a + it.price * it.qty; }, 0);
    var n = cart.reduce(function (a, it) { return a + it.qty; }, 0);
    roll($("#drSub"), money(sub));
    $("#drCount").textContent = n;
    if (badge.textContent !== String(n)) {
      badge.textContent = n;
      badge.classList.remove("pop"); reflow(badge); badge.classList.add("pop");
    }
    var msg;
    if (sub >= 200) msg = "<b>Free shipping and both gifts unlocked</b>";
    else if (sub >= 120) msg = "<b>Free shipping unlocked</b> · " + money(200 - sub) + " to a free GHK-Cu 50 mg";
    else msg = "Add <b>" + money(120 - sub) + "</b> for free shipping";
    $("#shipMsg").innerHTML = msg;
    $("#shipFill").style.setProperty("--p", clamp(sub / 200, 0, 1).toFixed(3));
    $$(".tick,.tiers li", drawer).forEach(function (t) { t.classList.toggle("hit", sub >= +t.dataset.t); });
  }
  drItems.addEventListener("click", function (e) {
    var b = e.target.closest("[data-q]");
    if (!b) return;
    var li = b.closest(".dr-it"), it = cart.filter(function (x) { return x.id === li.dataset.id; })[0];
    it.qty += +b.dataset.q;
    if (it.qty <= 0) {
      it.qty = 0;
      li.classList.add("leaving");
      var h = li.offsetHeight;
      li.animate([{ height: h + "px" }, { height: "0px", paddingTop: "0px", paddingBottom: "0px" }], { duration: RM() ? 1 : 360, delay: RM() ? 0 : 180, easing: "cubic-bezier(.22,1,.36,1)", fill: "forwards" })
        .onfinish = function () { cart = cart.filter(function (x) { return x !== it; }); renderCart(true); };
      renderCart(false);
      return;
    }
    renderCart(false);
  });
  function addToCart(p, v) {
    var id = v[2], it = cart.filter(function (x) { return x.id === id; })[0];
    if (it) it.qty++;
    else { cart.push({ id: id, name: p.name, s: v[0], price: v[1], qty: 1 }); }
    renderCart(!it);
  }
  function trap(e) {
    if (e.key === "Escape") return closeCart();
    if (e.key !== "Tab") return;
    var f = $$("button:not([disabled]),[href]", panel);
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }
  function openCart() {
    var v = drawer.dataset.v, sheet = v === "b" || (v === "c" && innerWidth < 640);
    lastFocus = document.activeElement;
    drawer.classList.remove("open");
    drawer.classList.toggle("sheet", sheet);
    drawer.classList.toggle("side", !sheet);
    panel.style.transform = "";
    drawer.hidden = false;
    renderCart(true);
    reflow(panel);
    drawer.classList.add("open");
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", trap);
    setTimeout(function () { panel.focus({ preventScroll: true }); }, 50);
  }
  function closeCart() {
    drawer.classList.remove("open");
    panel.style.transform = "";
    document.removeEventListener("keydown", trap);
    document.body.style.overflow = "";
    setTimeout(function () { if (!drawer.classList.contains("open")) drawer.hidden = true; }, RM() ? 0 : 640);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  drawer.addEventListener("click", function (e) { if (e.target.closest("[data-close]")) closeCart(); });
  $("#cartBtn").addEventListener("click", openCart);
  $("#openCart").addEventListener("click", openCart);
  /* drag the sheet down to close */
  (function () {
    var y0 = null, dy = 0;
    panel.addEventListener("pointerdown", function (e) {
      if (!drawer.classList.contains("sheet") || e.target.closest("button,.dr-items")) return;
      y0 = e.clientY; dy = 0; panel.style.transition = "none"; panel.setPointerCapture(e.pointerId);
    });
    panel.addEventListener("pointermove", function (e) {
      if (y0 === null) return;
      dy = Math.max(0, e.clientY - y0);
      panel.style.transform = "translate3d(0," + dy + "px,0)";
    });
    var end = function () {
      if (y0 === null) return;
      y0 = null; panel.style.transition = "";
      if (dy > 110) closeCart(); else panel.style.transform = "";
    };
    panel.addEventListener("pointerup", end);
    panel.addEventListener("pointercancel", end);
  })();
  renderCart(true);

  /* ------------------------------------------------ 07 product cards */
  var PRODUCTS = [
    { name: "ZL-R3", lot: "R30011", v: [["10 mg", 55, "glp3-rt-10mg"], ["20 mg", 95, "glp3-rt-20mg"], ["30 mg", 130, "glp3-rt-30mg"], ["60 mg", 225, "glp3-rt-60mg"]] },
    { name: "GHK-Cu", lot: "GHK0008", v: [["50 mg", 25, "ghk-cu-50mg"], ["100 mg", 40, "ghk-cu-100mg"]] },
    { name: "MOTS-C", lot: "MTC0006", v: [["10 mg", 32, "mots-c-10mg"], ["40 mg", 120, "mots-c-40mg"]] },
    { name: "BPC-157", lot: "BPC0005", v: [["10 mg", 35, "bpc-157-10mg"]] }
  ];
  var cards = $("#cards");
  cards.innerHTML = PRODUCTS.map(function (p, pi) {
    return '<article class="pc" data-p="' + pi + '"><div class="pc-img">' +
      p.v.map(function (v, i) { return '<img src="img/' + v[2] + '-r1.webp" alt="' + p.name + " " + v[0] + ' vial" width="800" height="800"' + (i ? ' loading="lazy"' : ' class="on"') + ">"; }).join("") +
      '</div><p class="pc-n">' + p.name + '</p><div class="pc-row"><b class="mono roll pc-p"></b><span class="mono pc-lot">Lot ' + p.lot + "</span></div>" +
      '<div class="pc-s" role="group" aria-label="Strength">' + p.v.map(function (v, i) { return '<button aria-pressed="' + (i === 0) + '" data-i="' + i + '">' + v[0] + "</button>"; }).join("") + "</div>" +
      '<button class="pc-add">Add to cart</button></article>';
  }).join("");
  $$(".pc", cards).forEach(function (card) {
    var p = PRODUCTS[+card.dataset.p], sel = 0, price = $(".pc-p", card), imgs = $$(".pc-img img", card), raf = 0;
    roll(price, money(p.v[0][1]));
    $(".pc-s", card).addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      sel = +b.dataset.i;
      $$(".pc-s button", card).forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      imgs.forEach(function (im, i) { im.classList.toggle("on", i === sel); });
      roll(price, money(p.v[sel][1]));
    });
    var add = $(".pc-add", card), addT;
    add.addEventListener("click", function () {
      addToCart(p, p.v[sel]);
      add.classList.add("done"); add.textContent = "Added";
      clearTimeout(addT);
      addT = setTimeout(function () { add.classList.remove("done"); add.textContent = "Add to cart"; }, 1400);
    });
    card.addEventListener("pointermove", function (e) {
      var v = cards.dataset.v;
      if (!fine.matches || RM() || v === "b") return;
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        var r = card.getBoundingClientRect();
        var nx = ((e.clientX - r.left) / r.width - 0.5) * 2, ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
        var max = v === "c" ? 6 : 4;
        card.classList.add("live");
        card.style.setProperty("--ry", (nx * max).toFixed(2) + "deg");
        card.style.setProperty("--rx", (-ny * max).toFixed(2) + "deg");
        if (v === "c") { card.style.setProperty("--ix", (-nx * 6).toFixed(1) + "px"); card.style.setProperty("--iy", (-ny * 6).toFixed(1) + "px"); }
      });
    });
    card.addEventListener("pointerleave", function () {
      cancelAnimationFrame(raf); raf = 0;
      card.classList.remove("live");
      ["--rx", "--ry"].forEach(function (k) { card.style.setProperty(k, "0deg"); });
      ["--ix", "--iy"].forEach(function (k) { card.style.setProperty(k, "0px"); });
    });
  });

  /* ------------------------------------------------ 10 FAQ */
  var FAQ = [
    ["What does research use only mean?", "Products are sold for laboratory research. They are not for human or veterinary use, and not drugs, foods or supplements."],
    ["How do I find a certificate?", "Open Lab Results and search by compound or batch number, or open a product and see its certificate."],
    ["How fast do orders ship?", "Orders placed by 2 PM CT ship the same day, 7 days a week."],
    ["Do I need an account to order?", "Yes. We ask you to confirm research use when you create it."],
    ["Where do you ship?", "See the Shipping & Handling page for how orders are processed, shipped and protected."]
  ];
  var faq = $("#faq");
  faq.innerHTML = FAQ.map(function (f, i) {
    return '<div class="fq"><button class="fq-q" aria-expanded="false" aria-controls="fa' + i + '" id="fqq' + i + '">' + f[0] + '<span class="fq-i" aria-hidden="true"></span></button>' +
      '<div class="fq-a" id="fa' + i + '" role="region" aria-labelledby="fqq' + i + '"><div><p>' + f[1].replace("&", "&amp;") + "</p></div></div></div>";
  }).join("");
  faq.addEventListener("click", function (e) {
    var q = e.target.closest(".fq-q"); if (!q) return;
    var item = q.parentNode, open = !item.classList.contains("open");
    if (faq.dataset.v === "c") $$(".fq.open", faq).forEach(function (o) { if (o !== item) { o.classList.remove("open"); $(".fq-q", o).setAttribute("aria-expanded", "false"); } });
    item.classList.toggle("open", open);
    q.setAttribute("aria-expanded", String(open));
  });

  /* ------------------------------------------------ 11 page transitions */
  var PG = [["Semax", "10 mg · $25", "semax-10mg"], ["MOTS-C", "10 mg · $32", "mots-c-10mg"], ["Zythex H2O", "10 mL · $12", "zythex-h2o-10ml"]];
  var phone = $("#phone"), pgShop = $("#pgShop"), pgProd = $("#pgProd"), pgImg = $("#pgImg"), wipe = $(".pg-wipe", phone);
  var pgFrom = 0, pgBusy = false;
  var EO = "cubic-bezier(.22,1,.36,1)", EIO = "cubic-bezier(.65,0,.35,1)";
  function showPage(to, from) {
    from.classList.remove("on"); from.setAttribute("aria-hidden", "true");
    to.classList.add("on"); to.removeAttribute("aria-hidden");
  }
  function fly(fromImg, toImg, dur) {
    var a = fromImg.getBoundingClientRect(), b = toImg.getBoundingClientRect();
    var c = fromImg.cloneNode(); c.className = "pg-fly"; c.removeAttribute("id");
    c.style.cssText = "left:" + a.left + "px;top:" + a.top + "px;width:" + a.width + "px;height:" + a.height + "px";
    document.body.appendChild(c);
    var s = b.height / a.height;
    return c.animate([{ transform: "translate3d(0,0,0) scale(1)" }, { transform: "translate3d(" + (b.left - a.left) + "px," + (b.top - a.top) + "px,0) scale(" + s + ")" }],
      { duration: dur, easing: EIO, fill: "forwards" }).finished.then(function () { return c; });
  }
  function go(toProd, cardIdx) {
    if (pgBusy) return; pgBusy = true;
    var v = phone.dataset.v, from = toProd ? pgShop : pgProd, to = toProd ? pgProd : pgShop;
    if (toProd) { pgFrom = cardIdx; pgImg.src = "img/" + PG[cardIdx][2] + "-r1-cut.webp"; $("#pgName").textContent = PG[cardIdx][0]; $("#pgMeta").textContent = PG[cardIdx][1]; }
    var done = function () { pgBusy = false; (toProd ? $("#pgBack") : $$(".pg-card", phone)[pgFrom]).focus({ preventScroll: true }); };
    if (RM()) {
      showPage(to, from);
      to.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 });
      return done();
    }
    if (v === "a") {
      from.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translate3d(0,-8px,0)" }], { duration: 200, easing: "ease-in", fill: "forwards" }).finished.then(function () {
        showPage(to, from);
        from.getAnimations().forEach(function (an) { an.cancel(); });
        return to.animate([{ opacity: 0, transform: "translate3d(0,14px,0)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: EO }).finished;
      }).then(done);
    } else if (v === "b") {
      wipe.animate([{ transform: "translate3d(0,101%,0)" }, { transform: "translate3d(0,0,0)" }], { duration: 340, easing: EIO, fill: "forwards" }).finished.then(function () {
        showPage(to, from);
        return wipe.animate([{ transform: "translate3d(0,0,0)" }, { transform: "translate3d(0,-101%,0)" }], { duration: 420, easing: EIO, fill: "forwards" }).finished;
      }).then(function () { wipe.getAnimations().forEach(function (an) { an.cancel(); }); done(); });
    } else {
      var cardImg = $$(".pg-card img", phone)[pgFrom];
      var srcImg = toProd ? cardImg : pgImg, dstImg = toProd ? pgImg : cardImg;
      to.classList.add("on"); to.style.opacity = "0"; dstImg.style.opacity = "0";
      var flight = fly(srcImg, dstImg, 620);
      srcImg.style.opacity = "0";
      from.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: "ease-out", fill: "forwards" });
      to.animate([{ opacity: 0, transform: "translate3d(0,10px,0)" }, { opacity: 1, transform: "none" }], { duration: 460, delay: 180, easing: EO, fill: "forwards" });
      flight.then(function (c) {
        dstImg.style.opacity = ""; srcImg.style.opacity = ""; c.remove(); to.style.opacity = "";
        showPage(to, from);
        from.getAnimations().forEach(function (an) { an.cancel(); });
        to.getAnimations().forEach(function (an) { an.cancel(); });
        done();
      });
    }
  }
  $$(".pg-card", phone).forEach(function (b) { b.addEventListener("click", function () { go(true, +b.dataset.p); }); });
  $("#pgBack").addEventListener("click", function () { go(false); });
  function resetPhone() { if (pgProd.classList.contains("on")) showPage(pgShop, pgProd); }

  /* ------------------------------------------------ 12 section reveals */
  var tiles = $("#tiles"), rvs = $$(".rv", tiles), tilesSeen = false;
  rvs.forEach(function (t, i) { t.style.setProperty("--i", i); });
  function playTiles() {
    rvs.forEach(function (t) { t.classList.remove("in"); });
    reflow(tiles);
    setTimeout(function () { rvs.forEach(function (t) { t.classList.add("in"); }); }, 60);
  }
  new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting && !tilesSeen) { tilesSeen = true; playTiles(); } });
  }, { threshold: 0.25 }).observe(tiles);

  /* ------------------------------------------------ 13 mix & match */
  var MIX = [["BPC-157", 35, "bpc-157-10mg"], ["GHK-Cu", 40, "ghk-cu-100mg"], ["TB-500", 35, "tb-500-10mg"], ["Semax", 25, "semax-10mg"], ["MOTS-C", 32, "mots-c-10mg"], ["ZL-R3", 55, "glp3-rt-10mg"]];
  var mix = $("#mix"), mixPick = $("#mixPick"), slots = $$(".slot", mix), set = [null, null, null];
  mixPick.innerHTML = MIX.map(function (m, i) {
    return '<button class="mp" data-i="' + i + '"><img src="img/' + m[2] + '-r1-cut.webp" alt="" width="180" height="400">' + m[0] + "<b>" + money(m[1]) + "</b></button>";
  }).join("");
  var mps = $$(".mp", mixPick);
  function mixUpdate() {
    var chosen = set.filter(function (x) { return x !== null; }), n = chosen.length;
    var sum = chosen.reduce(function (a, i) { return a + MIX[i][1]; }, 0);
    var full = n === 3, msg = $("#mixMsg"), was = $("#mixWas");
    msg.textContent = full ? "15% off unlocked" : n === 0 ? "Choose 3 compounds to unlock 15% off." : (3 - n) + " more to unlock 15% off.";
    msg.classList.toggle("ok", full);
    was.textContent = full ? money(sum) : "";
    was.classList.toggle("on", full);
    roll($("#mixTotal"), money(full ? Math.round(sum * 85) / 100 : sum));
    mps.forEach(function (b, i) {
      var inSet = set.indexOf(i) > -1;
      b.classList.toggle("in", inSet);
      b.setAttribute("aria-pressed", String(inSet));
      b.disabled = full && !inSet;
      b.setAttribute("aria-label", MIX[i][0] + (inSet ? ", in your set. Tap to remove." : ", add to set"));
    });
    slots.forEach(function (s, i) { s.setAttribute("aria-label", set[i] === null ? "Empty slot " + (i + 1) : MIX[set[i]][0] + ", tap to remove"); });
  }
  function fillSlot(si, mi, anim) {
    var s = slots[si];
    s.classList.add("full");
    s.innerHTML = '<img src="img/' + MIX[mi][2] + '-r1-cut.webp" alt="" width="180" height="400"' + (anim ? ' class="enter"' : "") + '><span class="nm">' + MIX[mi][0] + '</span><span class="x" aria-hidden="true">✕</span>';
  }
  function clearSlot(si) {
    var s = slots[si], im = $("img", s);
    set[si] = null;
    if (im && !RM()) { im.classList.remove("enter"); reflow(im); im.classList.add("leave"); }
    setTimeout(function () { if (set[si] === null) { s.classList.remove("full"); s.innerHTML = ""; } }, RM() ? 0 : 340);
    mixUpdate();
  }
  mixPick.addEventListener("click", function (e) {
    var b = e.target.closest(".mp"); if (!b || b.disabled) return;
    var mi = +b.dataset.i, at = set.indexOf(mi);
    if (at > -1) return clearSlot(at);
    var si = set.indexOf(null); if (si < 0) return;
    set[si] = mi;
    var v = mix.dataset.v;
    if (v === "a" && !RM()) {
      var src = $("img", b), a = src.getBoundingClientRect(), t = slots[si].getBoundingClientRect();
      var c = src.cloneNode(); c.className = "mix-fly";
      c.style.cssText = "left:" + a.left + "px;top:" + a.top + "px;width:" + a.width + "px;height:" + a.height + "px";
      document.body.appendChild(c);
      var dx = t.left + t.width / 2 - (a.left + a.width / 2), dy = t.top + t.height / 2 - (a.top + a.height / 2), sc = 40 / a.width;
      slots[si].classList.add("full");
      c.animate([
        { transform: "translate3d(0,0,0) rotate(0deg) scale(1)" },
        { transform: "translate3d(" + dx * 0.5 + "px," + (dy * 0.5 - 36) + "px,0) rotate(-40deg) scale(" + (1 + sc) / 2 + ")", offset: 0.5 },
        { transform: "translate3d(" + dx + "px," + dy + "px,0) rotate(-90deg) scale(" + sc + ")" }
      ], { duration: 680, easing: "cubic-bezier(.45,0,.2,1)", fill: "forwards" }).onfinish = function () {
        if (set[si] === mi) fillSlot(si, mi, false);
        c.remove();
      };
    } else fillSlot(si, mi, !RM());
    mixUpdate();
  });
  slots.forEach(function (s, i) { s.addEventListener("click", function () { if (set[i] !== null) clearSlot(i); }); });
  function resetMix() { set = [null, null, null]; slots.forEach(function (s) { s.classList.remove("full"); s.innerHTML = ""; }); mixUpdate(); }
  mixUpdate();

  /* ------------------------------------------------ 14 background particles */
  var cv = $("#grain"), cx = cv.getContext("2d"), parts = [], grainRaf = 0, dpr = 1;
  function sizeGrain() {
    dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  }
  function seed() {
    parts = [];
    var n = innerWidth < 640 ? 22 : 40;
    for (var i = 0; i < n; i++) parts.push({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: 0.8 + Math.random() * 1.1, v: 0.08 + Math.random() * 0.16, ph: Math.random() * 6.28 });
  }
  function drawGrain(t) {
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, innerWidth, innerHeight);
    cx.fillStyle = "rgba(8,123,89,.22)";
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      p.y += p.v; if (p.y > innerHeight + 4) { p.y = -4; p.x = Math.random() * innerWidth; }
      var x = p.x + Math.sin(t / 2600 + p.ph) * 6;
      cx.beginPath(); cx.arc(x, p.y, p.r, 0, 6.283); cx.fill();
    }
    grainRaf = requestAnimationFrame(drawGrain);
  }
  function grain() {
    cancelAnimationFrame(grainRaf); grainRaf = 0;
    if (document.body.dataset.bg !== "b") return;
    sizeGrain(); if (!parts.length) seed();
    if (RM() || document.hidden) { drawGrain(0); cancelAnimationFrame(grainRaf); return; }
    grainRaf = requestAnimationFrame(drawGrain);
  }
  addEventListener("resize", function () { if (document.body.dataset.bg === "b") { sizeGrain(); seed(); } });
  document.addEventListener("visibilitychange", grain);

  /* ------------------------------------------------ variants + keep */
  var NAMES = {};
  var APPLY = {
    nav: function (v) { nav.dataset.v = v; nav.classList.remove("hide"); onScroll(); },
    btn: function (v) { $(".btn-stage").dataset.v = v; },
    text: function (v, user) { setTextMode(v, user); },
    float: function (v) { floatStage.dataset.v = v; resetFloat(); },
    para: function (v) { para.dataset.v = v; paraTick(); },
    cert: function (v, user) {
      certStage.dataset.v = v;
      if (user) { setCert(false); setTimeout(function () { setCert(true); }, RM() ? 0 : 450); }
    },
    cards: function (v) { cards.dataset.v = v; },
    announce: function (v) { ann.dataset.v = v; anStart(); },
    cart: function (v, user) { drawer.dataset.v = v; if (user) openCart(); },
    faq: function (v) { faq.dataset.v = v; $$(".fq", faq).forEach(function (f) { f.classList.remove("open"); $(".fq-q", f).setAttribute("aria-expanded", "false"); }); },
    page: function (v) { phone.dataset.v = v; resetPhone(); },
    reveal: function (v, user) { tiles.dataset.v = v; if (user) playTiles(); },
    mix: function (v) { mix.dataset.v = v; resetMix(); },
    bg: function (v) { document.body.dataset.bg = v; grain(); onScroll(); }
  };
  function placeThumb(seg) {
    var on = $('[aria-checked="true"]', seg), th = $(".thumb", seg);
    if (!on || !th) return;
    th.style.width = on.offsetWidth + "px";
    th.style.transform = "translate3d(" + (on.offsetLeft - 4) + "px,0,0)";
  }
  $$(".seg").forEach(function (seg) {
    var key = seg.dataset.target, btns = $$("button", seg);
    seg.setAttribute("role", "radiogroup");
    seg.setAttribute("aria-label", "Version");
    var th = document.createElement("i"); th.className = "thumb"; th.style.left = "4px"; seg.insertBefore(th, seg.firstChild);
    NAMES[key] = {};
    btns.forEach(function (b) { NAMES[key][b.dataset.v] = b.textContent; b.setAttribute("role", "radio"); });
    var cur = state.v[key] && NAMES[key][state.v[key]] ? state.v[key] : btns[0].dataset.v;
    function select(v, user) {
      btns.forEach(function (b) { var on = b.dataset.v === v; b.setAttribute("aria-checked", String(on)); b.tabIndex = on ? 0 : -1; });
      placeThumb(seg);
      state.v[key] = v; save();
      APPLY[key](v, user);
      renderPicks();
    }
    seg.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) select(b.dataset.v, true); });
    seg.addEventListener("keydown", function (e) {
      var i = btns.indexOf(document.activeElement); if (i < 0) return;
      var n = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : null;
      if (n === null) return;
      e.preventDefault(); n = (n + btns.length) % btns.length; btns[n].focus(); select(btns[n].dataset.v, true);
    });
    select(cur, false);
  });
  addEventListener("resize", function () { $$(".seg").forEach(placeThumb); });
  document.fonts && document.fonts.ready.then(function () { $$(".seg").forEach(placeThumb); });

  specs.forEach(function (s) {
    var k = s.dataset.key, b = document.createElement("button");
    b.className = "keep"; b.textContent = "Keep";
    b.setAttribute("aria-pressed", String(!!state.keep[k]));
    b.setAttribute("aria-label", "Keep " + s.dataset.title);
    b.addEventListener("click", function () {
      state.keep[k] = !state.keep[k]; save();
      b.setAttribute("aria-pressed", String(state.keep[k]));
      renderPicks();
    });
    $(".spec-h", s).appendChild(b);
  });

  function picksText() {
    var kept = specs.filter(function (s) { return state.keep[s.dataset.key]; });
    if (!kept.length) return "No picks yet.";
    return "Zythex motion picks:\n" + kept.map(function (s) {
      var k = s.dataset.key;
      return $(".num", s).textContent + " " + s.dataset.title + ": " + NAMES[k][state.v[k]];
    }).join("\n");
  }
  function renderPicks() {
    var list = $("#pickList");
    if (!list) return;
    list.innerHTML = specs.map(function (s) {
      var k = s.dataset.key, kept = !!state.keep[k];
      return "<li>" + s.dataset.title + " · " + (NAMES[k] ? NAMES[k][state.v[k]] : "") + (kept ? " <b>✓ keep</b>" : " <em>(not kept)</em>") + "</li>";
    }).join("");
    $$("a", chips).forEach(function (a) { a.classList.toggle("kept", !!state.keep[a.dataset.k]); });
  }
  renderPicks();
  $("#copyPicks").addEventListener("click", function () {
    var t = picksText(), out = $("#copied");
    var ok = function () { out.textContent = "Copied. Paste it in the chat."; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, fallback); else fallback();
    function fallback() {
      var ta = document.createElement("textarea"); ta.value = t; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); ok(); } catch (e) { out.textContent = t; }
      ta.remove();
    }
  });

  /* replays + misc */
  $$("[data-replay]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (b.dataset.replay === "text") demoTexts.forEach(playText);
      if (b.dataset.replay === "reveal") playTiles();
    });
  });
  $("#toTop").addEventListener("click", function () { scrollTo({ top: 0, behavior: RM() ? "auto" : "smooth" }); });

  var rmBtn = $("#rmBtn");
  function syncRM() {
    rmBtn.setAttribute("aria-pressed", String(RM()));
    grain(); onScroll(); resetFloat();
  }
  rmBtn.addEventListener("click", function () { root.classList.toggle("rm"); syncRM(); });
  syncRM();
})();
