// Animated theme tiles on the home page
(function () {
  "use strict";
  var tiles = Array.prototype.slice.call(document.querySelectorAll(".tile[data-scene]"));
  if (!tiles.length || !("IntersectionObserver" in window)) return;
  var root = document.documentElement, SVGNS = "http://www.w3.org/2000/svg";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  var L = null, loading = false, queue = [], broken = {};
  var FRAME_MS = 33, F = {s: 1, a: 1}, F_GENTLE = {s: 0.7, a: 0.7};

  function isDark() {
    var t = root.getAttribute("data-theme");
    if (t === "dark") return true;
    if (t === "light") return false;
    return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  }
  function load(cb) {
    if (L) return cb();
    queue.push(cb);
    if (loading) return;
    loading = true;
    var s = document.createElement("script");
    s.src = "assets/scenes-lib.js";
    s.onload = function () { try { L = window.SCN20 || (typeof SCN20 !== "undefined" ? SCN20 : null); } catch (e) { L = null; } var q = queue.splice(0); if (L) q.forEach(function (f) { f(); }); };
    s.onerror = function () { queue = []; };
    document.head.appendChild(s);
  }

  function el(tag, cls, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  // most scenes' art comes as finished drawing (raw), as in the app's layerHtml (src/js/20-scenes.js). Every scene numbers its gradients
  // and clips from 1, and there are several tiles on the page, so each layer's get a name of their own
  var rawN = 0;
  function rawOf(raw, tag) { return raw.replace(/\bid="/g, 'id="' + tag).replace(/url\(#/g, "url(#" + tag).replace(/href="#/g, 'href="#' + tag); }
  function layer(Ly, pad, v, k, parent, tag) {
    var paths = [];
    "abcdefghijklmnopABCDEFGHIJKLMNOP".split("").forEach(function (key) { if (Ly[key] && Ly[key].d) paths.push({d: Ly[key].d, fill: Ly[key].c}); });
    ["s", "t"].forEach(function (key) { if (Ly[key].d) paths.push({d: Ly[key].d, stroke: Ly[key].c, w: Ly[key].w}); });
    if (!paths.length && !Ly.raw) return;
    var svg = document.createElementNS(SVGNS, "svg");
    svg.setAttribute("class", "scn-l"); svg.setAttribute("viewBox", pad ? v.vbPad : v.vb); svg.setAttribute("preserveAspectRatio", "none");
    paths.forEach(function (p) {
      var path = document.createElementNS(SVGNS, "path"); path.setAttribute("d", p.d);
      if (p.stroke) { path.setAttribute("fill", "none"); path.setAttribute("stroke", p.stroke); path.setAttribute("stroke-width", p.w); path.setAttribute("stroke-linecap", "round"); path.setAttribute("stroke-linejoin", "round"); }
      else path.setAttribute("fill", p.fill);
      svg.appendChild(path);
    });
    if (Ly.raw) { var g = document.createElementNS(SVGNS, "g"); g.innerHTML = rawOf(Ly.raw, tag); svg.appendChild(g); }
    var st = svg.style;
    if (pad) { st.left = (-40 * k) + "px"; st.top = (-40 * k) + "px"; st.width = (v.pw * k) + "px"; st.height = (v.phh * k) + "px"; }
    else { st.left = "0px"; st.top = "0px"; st.width = (v.bw * k) + "px"; st.height = (v.bh * k) + "px"; }
    if (Ly.blur) st.filter = "blur(" + (Ly.blur * k).toFixed(2) + "px)";
    parent.appendChild(svg);
  }

  var live = [];
  function teardown(rec) { if (rec.box && rec.box.parentNode) rec.box.parentNode.removeChild(rec.box); rec.tile.classList.remove("scn-on"); rec.eng = null; rec.ctx = []; }

  // The tile is a picture of the real app
  function build(rec) {
    if (!L || !rec.tile.isConnected) return;
    var tile = rec.tile, id = tile.getAttribute("data-scene"), dk = isDark(), geo = window.SB_TILE_GEO, g = geo && geo.themes[id] && geo.themes[id][dk ? "dark" : "light"];
    var W = Math.round(tile.clientWidth);
    if (!W || !g) return;
    var t = W / geo.w, H = Math.round(geo.h * t), sx = g.s[0] * t, sy = g.s[1] * t, sw = g.s[2] * t, sh = g.s[3] * t;
    var kApp = Math.max(0.8, Math.min(3, Math.min(g.s[2] / 1200, g.s[3] / 800))), bw = Math.round(g.s[2] / kApp), bh = Math.round(g.s[3] / kApp), desk = g.s[2] / g.s[3] >= 0.9, k = kApp * t;
    var A = null, v = null, eng = null, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (L.ENGINES[id] && !broken[id]) {
      try { A = {}; L.setAnim(A); v = L.buildSceneAt(id, dk, bw, bh, desk); L.setAnim(null); if (L.setScale) L.setScale(k * dpr); eng = L.ENGINES[id](A, v, dk); }
      catch (e) { L.setAnim(null); broken[id] = 1; v = null; eng = null; }
    }
    if (!v) { try { L.setAnim(null); v = L.buildSceneAt(id, dk, bw, bh, desk); } catch (e) { return; } }
    teardown(rec);
    var box = el("div", "scn"); box.setAttribute("aria-hidden", "true");
    var pad = Math.max(3, 10 * t), art = el("div", "scn-art", box), inner = el("div", "scn-in", art);
    art.style.left = (sx - pad) + "px"; art.style.top = sy + "px"; art.style.width = (sw + pad) + "px"; art.style.height = sh + "px"; art.style.background = v.sky;
    inner.style.left = pad + "px"; inner.style.top = "0px"; inner.style.width = sw + "px"; inner.style.height = sh + "px";
    // the band (sea or sand below the horizon) goes under the scene's layers, as in the app; on top it hid the waves and the beach
    if (v.band && v.band.h) { var b = el("div", "scn-band"); art.insertBefore(b, inner); b.style.top = (v.band.top * k) + "px"; b.style.height = (v.band.h * k) + "px"; b.style.background = v.band.bg; }
    var tag = "t" + (++rawN) + "-";   // (one name for the scene's layers: a layer can use another's)
    layer(v.far, true, v, k, inner, tag); layer(v.refl, true, v, k, inner, tag); layer(v.mid, true, v, k, inner, tag);
    var cA = eng ? el("canvas", "scn-cv", inner) : null;
    layer(v.near, false, v, k, inner, tag);
    var cS = eng && eng.stat ? el("canvas", "scn-cv", inner) : null;
    var cB = eng ? el("canvas", "scn-cv", inner) : null;
    var sc = k * dpr;
    [cA, cB].forEach(function (c) { if (c) { c.width = Math.round(sw * dpr); c.height = Math.round(sh * dpr); c.style.width = sw + "px"; c.style.height = sh + "px"; } });
    if (cS) { cS.width = eng.stat.width; cS.height = eng.stat.height; cS.style.width = sw + "px"; cS.style.height = sh + "px"; cS.getContext("2d").drawImage(eng.stat, 0, 0); eng.hosted = true; }
    var ui = el("img", "scn-ui-img", box); ui.alt = ""; ui.decoding = "async"; ui.src = "assets/screens/ui-" + id + "-" + (dk ? "dark" : "light") + ".webp";
    var comp = tile.getAttribute("data-comp"), host = null;
    if (comp) { host = el("div", "wcp-host", box); host.setAttribute("data-companion", comp); host.style.left = (g.c[0] / geo.w * 100) + "%"; host.style.top = (g.c[1] / geo.h * 100) + "%"; host.style.width = (g.c[2] / geo.w * 100) + "%"; }
    tile.insertBefore(box, tile.firstChild);
    if (host && window.SBWebComp) window.SBWebComp.mount(host);
    tile.classList.add("scn-on");
    rec.box = box; rec.W = W; rec.eng = eng; rec.ctx = eng ? [cA.getContext("2d"), cB.getContext("2d")] : []; rec.s = sc; rec.T = 0; rec.drawn = false; rec.dk = dk;
    if (eng) frame(rec, 1 / 30);
  }

  function frame(rec, dt) {
    var eng = rec.eng; if (!eng) return;
    try {
      rec.T += dt;
      var f = reduce && reduce.matches ? F_GENTLE : F;
      eng.step(dt, rec.T, f);
      if (rec.drawn && eng.idle && eng.idle(rec.T)) return;
      var uses = typeof eng.uses === "string" ? eng.uses : "ab";
      rec.ctx.forEach(function (x, i) {
        if (uses.indexOf(i ? "b" : "a") < 0) return;
        x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, x.canvas.width, x.canvas.height); x.setTransform(rec.s, 0, 0, rec.s, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
      });
      eng.draw(rec.ctx[0], rec.ctx[1], rec.T, f); rec.drawn = true;
    } catch (e) { broken[rec.tile.getAttribute("data-scene")] = 1; rec.eng = null; }
  }

  // One loop for all tiles on screen
  var raf = 0, last = 0;
  function tick(ts) {
    raf = 0;
    if (document.hidden) return;
    var any = live.some(function (r) { return r.visible && r.eng; });
    if (!any) { last = 0; return; }
    if (!last || ts - last >= FRAME_MS) {
      var dt = last ? Math.min(0.1, (ts - last) / 1000) : 1 / 30; last = ts;
      live.forEach(function (r) { if (r.visible && r.eng) frame(r, dt); });
    }
    raf = requestAnimationFrame(tick);
  }
  function run() { if (raf || document.hidden || (reduce && reduce.matches)) return; last = 0; raf = requestAnimationFrame(tick); }
  document.addEventListener("visibilitychange", run);
  if (reduce && reduce.addEventListener) reduce.addEventListener("change", function () { if (reduce.matches) { cancelAnimationFrame(raf); raf = 0; } else run(); });

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      var rec = en.target.__scn; if (!rec) return;
      rec.visible = en.isIntersecting;
      if (en.isIntersecting && !rec.box) load(function () { build(rec); run(); });
      else if (en.isIntersecting) run();
    });
  }, {rootMargin: "200px 0px"});
  function track(t) { var rec = {tile: t, visible: false}; t.__scn = rec; live.push(rec); io.observe(t); return rec; }
  tiles.forEach(track);

  // Click (or Enter) on a tile
  var zoom = null;
  function closeZoom() { if (zoom && zoom.open) zoom.close(); }
  function openZoom(tile) {
    if (!zoom) {
      zoom = el("dialog", "tile-zoom", document.body); zoom.setAttribute("aria-label", "Theme preview");
      var x = el("button", "tz-x", zoom); x.type = "button"; x.setAttribute("aria-label", "Close"); x.textContent = "\u00d7";
      x.addEventListener("click", closeZoom);
      zoom.addEventListener("click", function (e) { if (e.target === zoom) closeZoom(); });
      zoom.addEventListener("close", function () {
        var big = zoom.querySelector(".tile"); if (!big) return;
        var rec = big.__scn; io.unobserve(big); if (rec) { teardown(rec); live = live.filter(function (r) { return r !== rec; }); }
        big.parentNode.removeChild(big);
        if (zoom.__from) { try { zoom.__from.focus(); } catch (e) {} }
      });
    }
    var old = zoom.querySelector(".tile"); if (old) old.parentNode.removeChild(old);
    var big = el("figure", "tile tz-tile", zoom);
    ["data-scene", "data-comp"].forEach(function (a) { if (tile.hasAttribute(a)) big.setAttribute(a, tile.getAttribute(a)); });
    Array.prototype.forEach.call(tile.querySelectorAll(":scope > img, :scope > figcaption"), function (n) { var c = n.cloneNode(true); if (c.tagName === "IMG") c.loading = "eager"; big.appendChild(c); });
    zoom.__from = tile;
    zoom.showModal();
    track(big);
  }
  tiles.forEach(function (t) {
    var name = t.querySelector("figcaption"); name = name ? name.firstChild && name.firstChild.textContent : "";
    t.classList.add("tile-zoomable"); t.tabIndex = 0; t.setAttribute("role", "button"); t.setAttribute("aria-label", "Enlarge the " + (name || "theme") + " theme");
    t.addEventListener("click", function () { openZoom(t); });
    t.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openZoom(t); } });
  });

  // Light/dark switch and window size
  var redrawT = 0;
  function redraw(force) {
    clearTimeout(redrawT);
    redrawT = setTimeout(function () {
      live.forEach(function (r) {
        if (!r.box || !L) return;
        var w = Math.round(r.tile.clientWidth);
        if (force || isDark() !== r.dk || Math.abs(w - r.W) > 8) build(r);
      });
      run();
    }, 120);
  }
  new MutationObserver(function () { redraw(false); }).observe(root, {attributes: true, attributeFilter: ["data-theme"]});
  if (window.matchMedia) { var mq = window.matchMedia("(prefers-color-scheme: dark)"); if (mq.addEventListener) mq.addEventListener("change", function () { redraw(false); }); }
  window.addEventListener("resize", function () { redraw(false); });
})();
