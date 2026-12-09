/* STRATECH × FdA — motor de escenas (sin módulos: abre con doble clic desde file://) */
(function () {
  "use strict";
  gsap.registerPlugin(SplitText, CustomEase);
  CustomEase.create("st", "0.16,1,0.3,1");
  var EASE = "st";

  var scenes = Array.prototype.slice.call(document.querySelectorAll(".scene"));
  var cur = -1, busy = false, step = 0, splits = new Map();
  var hudBar = document.querySelector("#hud i"), count = document.getElementById("count");
  var notes = document.getElementById("notes"), help = document.getElementById("help"), start = document.getElementById("start");

  /* ── Escala del lienzo 1920×1080 ── */
  function fit() {
    var s = Math.min(innerWidth / 1920, innerHeight / 1080);
    document.documentElement.style.setProperty("--s", s);
  }
  addEventListener("resize", fit); fit();

  /* ── Mapa de calor (valores leídos de la plataforma: Lun→Dom × 0–23 h) ── */
  var HEAT = [
    [0,0,0,0,0,0,0,.16,.16,.37,.37,.37,.64,.64,.64,.64,.64,.93,.93,1,.93,.37,.16,0],
    [0,0,0,0,0,0,0,.15,.15,.37,.37,.37,.64,.64,.64,.64,.64,.64,.93,.93,.64,.37,.15,0],
    [0,0,0,0,0,0,0,.15,.15,.37,.37,.64,.64,.64,.64,.64,.64,.64,.93,.93,.64,.37,.15,0],
    [0,0,0,0,0,0,0,.16,.16,.37,.37,.37,.64,.64,.64,.64,.64,.64,.93,.93,.64,.37,.16,0],
    [0,0,0,0,0,0,0,.16,.16,.37,.37,.37,.64,.64,.64,.64,.64,.64,.93,.64,.64,.37,.16,0],
    [0,0,0,0,0,0,0,.16,.16,.15,.37,.64,.64,.64,.64,.64,.64,.64,.64,.64,.37,.37,.16,0],
    [0,0,0,0,0,0,0,0,0,.16,.16,.37,.37,.37,.37,.37,.37,.37,.64,.64,.37,.37,.16,.03]
  ];
  var DAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
  (function buildHeat() {
    var el = document.getElementById("heat"); if (!el) return;
    var html = "";
    HEAT.forEach(function (row, d) {
      html += '<span class="d">' + DAYS[d] + "</span>";
      row.forEach(function (v, h) {
        html += '<span class="c' + (d === 0 && h === 19 ? " peak" : "") + '" data-v="' + v + '" style="opacity:0"></span>';
      });
    });
    html += "<span></span>";
    for (var h = 0; h < 24; h++) html += '<span class="h">' + (h % 3 === 0 ? h + "h" : "") + "</span>";
    el.innerHTML = html;
  })();

  /* ── Texto dividido en líneas con máscara ── */
  function prepSplits() {
    document.querySelectorAll("[data-split]").forEach(function (el) {
      var s = SplitText.create(el, { type: "lines", mask: "lines", linesClass: "ln" });
      splits.set(el, s);
    });
  }

  /* ── Contadores ── */
  function fmt(v, dec) {
    return v.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
  }
  function counter(el, delay) {
    var to = parseFloat(el.dataset.count), dec = parseInt(el.dataset.dec || "0", 10);
    var pre = el.dataset.pre || "", suf = el.dataset.suf || "", o = { v: 0 };
    el.textContent = pre + fmt(0, dec) + suf;
    return gsap.to(o, { v: to, duration: 2.2, delay: delay, ease: "power3.out",
      onUpdate: function () { el.textContent = pre + fmt(o.v, dec) + suf; } });
  }

  /* ── Entrada de una escena ── */
  function enter(sc) {
    var tl = gsap.timeline();
    var base = 0.25;
    var bg = sc.querySelector(".bg.kb img, .bg.kb video");
    if (bg) tl.fromTo(bg, { scale: 1.14, xPercent: -1.5 }, { scale: 1.02, xPercent: 0, duration: 14, ease: "sine.out" }, 0);
    sc.querySelectorAll("video").forEach(function (vid) { try { vid.currentTime = 0; var pr = vid.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {} });

    sc.querySelectorAll("[data-split]").forEach(function (el) {
      var s = splits.get(el); if (!s) return;
      var d = base + parseFloat(el.dataset.d || 0);
      tl.fromTo(s.lines, { yPercent: 105 }, { yPercent: 0, duration: 1.25, stagger: 0.12, ease: EASE }, d);
    });
    sc.querySelectorAll("[data-a]").forEach(function (el) {
      var d = base + parseFloat(el.dataset.d || 0), a = el.dataset.a;
      if (a === "up") tl.fromTo(el, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 1.1, ease: EASE }, d);
      else if (a === "fade") tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.2, ease: "power2.out" }, d);
      else if (a === "rise") tl.fromTo(el, { autoAlpha: 0, y: 80, clipPath: "inset(18% 0% 0% 0%)" }, { autoAlpha: 1, y: 0, clipPath: "inset(0% 0% 0% 0%)", duration: 1.4, ease: EASE }, d);
    });
    sc.querySelectorAll("[data-count]").forEach(function (el) {
      var host = el.closest("[data-d]"); var d = base + 0.2 + parseFloat(host ? host.dataset.d : 0);
      tl.add(counter(el, 0), d);
    });
    sc.querySelectorAll(".fill").forEach(function (el, i) {
      var w = parseFloat(el.dataset.w) / 36; /* el máximo llena la barra */
      tl.fromTo(el, { scaleX: 0 }, { scaleX: w, duration: 1.6, ease: EASE }, base + 0.5 + i * 0.1);
    });
    sc.querySelectorAll("[data-ring]").forEach(function (el, i) {
      var arc = el.querySelector(".arc"), C = 2 * Math.PI * 46, p = parseFloat(el.dataset.ring) / 100;
      arc.setAttribute("stroke-dasharray", C);
      tl.fromTo(arc, { attr: { "stroke-dashoffset": C } }, { attr: { "stroke-dashoffset": C * (1 - p) }, duration: 2.2, ease: "power3.out" }, base + 0.7 + i * 0.2);
    });
    var cells = sc.querySelectorAll("#heat .c");
    if (cells.length) {
      gsap.set(cells, { opacity: 0, scale: 0.6 });
      cells.forEach(function (c, i) {
        var v = parseFloat(c.dataset.v), h = i % 24;
        tl.to(c, { opacity: Math.max(0.06, v), scale: 1, duration: 0.6, ease: "power2.out" }, base + 0.6 + h * 0.035 + Math.floor(i / 24) * 0.02);
      });
      placeHeatCall();
    }
    var q = sc.querySelector("#iris-q");
    if (q) {
      var full = q.dataset.type, o = { n: 0 }; q.textContent = "";
      tl.to(o, { n: full.length, duration: 2.0, ease: "none", onUpdate: function () { q.textContent = full.slice(0, Math.round(o.n)); } }, base + 0.9);
    }
    var shots = sc.querySelectorAll("#shots img");
    if (shots.length) {
      gsap.set(shots, { autoAlpha: 0 }); gsap.set(shots[0], { autoAlpha: 1 });
      var st = gsap.timeline({ repeat: -1, delay: 2.5 });
      shots.forEach(function (img, i) {
        var nx = shots[(i + 1) % shots.length];
        st.to(img, { y: -40, duration: 2.6, ease: "sine.inOut" })
          .to(nx, { autoAlpha: 1, duration: 0.9 }, "+=0.2").set(img, { autoAlpha: 0, y: 0 });
        gsap.set(nx, { zIndex: i + 2 });
      });
      sc._loop = st;
    }
    return tl;
  }

  function placeHeatCall() {
    var peak = document.querySelector("#heat .peak"), call = document.getElementById("heat-call");
    if (!peak || !call) return;
    call.style.left = (peak.offsetLeft + 170 - 160) + "px";
    call.style.top = (430 - 96) + "px";
  }

  /* ── Pasos internos (línea de tiempo) ── */
  function stepsOf(sc) { return sc.dataset.steps === "tl" ? sc.querySelectorAll(".tl-item").length : 1; }
  function moveTl(sc, i, instant) {
    var track = sc.querySelector("#tl"), items = track.querySelectorAll(".tl-item");
    var it = items[i]; var target = it.offsetLeft + it.offsetWidth / 2 - 960;
    var max = track.scrollWidth - 1920 + 160; target = Math.max(0, Math.min(target, max));
    gsap.to(track, { x: -target, duration: instant ? 0 : 1.6, ease: EASE });
    items.forEach(function (el, k) { gsap.to(el, { opacity: k === i ? 1 : 0.35, duration: instant ? 0 : 0.8 }); });
    updateHud();
  }

  /* ── Navegación ── */
  function go(n, dir) {
    if (n < 0 || n >= scenes.length || n === cur || busy) return;
    busy = true;
    var prev = scenes[cur], next = scenes[n];
    if (prev) {
      gsap.killTweensOf(prev.querySelectorAll("*"));
      if (prev._loop) { prev._loop.kill(); prev._loop = null; }
      prev.querySelectorAll("video").forEach(function (pv) { pv.pause(); });
    }
    next.classList.add("on");
    gsap.set(next, { zIndex: 2, autoAlpha: 0 });
    if (prev) gsap.set(prev, { zIndex: 1 });
    /* esconder antes de pintar */
    next.querySelectorAll("[data-a]").forEach(function (el) { gsap.set(el, { autoAlpha: 0 }); });
    next.querySelectorAll("[data-split]").forEach(function (el) { var s = splits.get(el); if (s) gsap.set(s.lines, { yPercent: 105 }); });

    var t = gsap.timeline({ onComplete: function () {
      if (prev) { prev.classList.remove("on"); gsap.set(prev, { autoAlpha: 0, scale: 1 }); }
      busy = false;
    } });
    if (prev) t.to(prev, { autoAlpha: 0, scale: dir > 0 ? 0.985 : 1.015, duration: 0.7, ease: "power2.inOut" }, 0);
    t.to(next, { autoAlpha: 1, duration: 0.9, ease: "power2.out" }, prev ? 0.35 : 0);
    t.add(function () { enter(next); }, prev ? 0.35 : 0);
    cur = n;
    step = dir < 0 ? stepsOf(next) - 1 : 0;
    if (next.dataset.steps === "tl") { gsap.set(next.querySelector("#tl"), { x: 0 }); moveTl(next, step, true); }
    notes.querySelector("span").textContent = next.dataset.note || "";
    updateHud();
    try { history.replaceState(null, "", "#" + (n + 1)); } catch (e) {}
  }
  function next() {
    var sc = scenes[cur];
    if (sc && step < stepsOf(sc) - 1 && !busy) { step++; moveTl(sc, step); return; }
    go(cur + 1, 1);
  }
  function prev() {
    var sc = scenes[cur];
    if (sc && step > 0 && !busy) { step--; moveTl(sc, step); return; }
    go(cur - 1, -1);
  }
  function updateHud() {
    hudBar.style.width = ((cur + 1) / scenes.length * 100) + "%";
    count.textContent = String(cur + 1).padStart(2, "0") + " / " + scenes.length;
  }
  function fullscreen() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(function () {});
    else document.exitFullscreen();
  }

  var typed = "";
  addEventListener("keydown", function (e) {
    if (start && start.parentNode) { begin(); if (e.key === "f" || e.key === "F") fullscreen(); e.preventDefault(); return; }
    var k = e.key;
    if (k === "ArrowRight" || k === " " || k === "PageDown" || k === "ArrowDown") { e.preventDefault(); next(); }
    else if (k === "ArrowLeft" || k === "PageUp" || k === "ArrowUp" || k === "Backspace") { e.preventDefault(); prev(); }
    else if (k === "f" || k === "F") fullscreen();
    else if (k === "n" || k === "N") notes.classList.toggle("show");
    else if (k === "?" || k === "h" || k === "H") help.classList.toggle("show");
    else if (k === "Escape") help.classList.remove("show");
    else if (k === "Home") go(0, -1);
    else if (k === "End") go(scenes.length - 1, 1);
    else if (/^[0-9]$/.test(k)) { typed += k; }
    else if (k === "Enter" && typed) { go(Math.min(scenes.length, parseInt(typed, 10)) - 1, 1); typed = ""; }
  });
  addEventListener("click", function (e) {
    if (start && start.parentNode) { begin(); return; }
    if (help.classList.contains("show")) { help.classList.remove("show"); return; }
    if (e.clientX < innerWidth * 0.2) prev(); else next();
  });
  addEventListener("contextmenu", function (e) { e.preventDefault(); prev(); });

  /* cursor se esconde al no moverse */
  var idleT; addEventListener("mousemove", function () {
    document.body.classList.remove("idle"); clearTimeout(idleT);
    idleT = setTimeout(function () { document.body.classList.add("idle"); }, 1800);
  });

  function begin() {
    if (!start || !start.parentNode) return;
    gsap.to(start, { autoAlpha: 0, duration: 0.6, onComplete: function () { start.remove(); start = null; } });
    var h = parseInt((location.hash || "#1").slice(1), 10) || 1;
    go(Math.max(0, Math.min(scenes.length - 1, h - 1)), 1);
  }

  gsap.set(scenes, { autoAlpha: 0 });
  document.fonts.ready.then(function () {
    /* las escenas deben estar en el layout para medir líneas */
    scenes.forEach(function (s) { s.style.visibility = "hidden"; s.style.display = "block"; });
    prepSplits();
    scenes.forEach(function (s) { s.style.visibility = ""; s.style.display = ""; });
    if (/[?&]auto/.test(location.search)) begin();
    /* revisión: ?shot=segundos adelanta las animaciones para capturar la escena */
    var m = /[?&]shot=([\d.]+)/.exec(location.search);
    if (m) { begin(); var adv = function (t) { gsap.globalTimeline.time(gsap.globalTimeline.time() + t); }; var ns = /[?&]step=(\d+)/.exec(location.search); ns = ns ? parseInt(ns[1], 10) : 0;
      setTimeout(function () { adv(1.5); setTimeout(function () { adv(parseFloat(m[1]));
        for (var k = 0; k < ns; k++) { next(); adv(3); } }, 150); }, 300); }
  });
})();
