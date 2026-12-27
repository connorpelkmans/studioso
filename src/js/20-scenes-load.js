/* ===== module: 20-scenes-load.js ===== */
/* The scenes come in each Pro theme's pack (20-packs.js, THEME-PACKS.md): SCN20 is the one way the app reaches them. A scene is
   asked for by its scene id; a theme drawn under another name (SCENE_ALIAS in 20-scenes.js) is in the pack of the theme's own id. */
const SCN20 = (() => {
  const P = SBPACKS;
  // every theme with a scene (the packs this build knows), so the theme list is whole before any pack is here
  const SCENES = {}, ENGINES = {};
  Object.keys(P.LIST).forEach(id => { if (P.LIST[id].js) SCENES[id] = true; });
  let alias = {}, back = {};
  const packOf = sc => back[sc] || sc;
  const lib = sc => P.lib(packOf(sc));
  // an engine is known once its scene's pack is here
  const sync = sc => { const L = lib(sc); if (L && L.ENGINES && L.ENGINES[sc] && !ENGINES[sc]) ENGINES[sc] = L.ENGINES[sc]; if (!L && ENGINES[sc]) delete ENGINES[sc]; return L; };
  P.onChange(id => { const sc = alias[id] || id; sync(sc); });
  const need = sc => { const L = sync(sc); if (!L) throw new Error("the scene for " + sc + " isn't here"); return L; };
  let anim = null;
  return {SCENES, ENGINES,
    // theme id -> the scene it draws (from 20-scenes.js)
    alias(map){ alias = Object.assign({}, map); back = {}; Object.entries(alias).forEach(([t, s]) => { back[s] = t; if (P.LIST[t] && P.LIST[t].js) SCENES[s] = true; }); },
    ready: sc => !!sync(sc),
    // resolves true once the scene's pack is here, false if it can't come (no Pro, offline with nothing kept, a server problem)
    load: sc => P.want(packOf(sc)).then(ok => { sync(sc); return ok; }),
    js: sc => P.js(packOf(sc)),
    pack: packOf,
    buildSceneAt: function (sc) { const L = need(sc); L.setAnim(anim); return L.buildSceneAt.apply(null, arguments); },
    buildScene: function (sc) { const L = need(sc); L.setAnim(anim); return L.buildScene.apply(null, arguments); },
    setAnim: a => { anim = a; },
    // how many pixels one unit of the scene covers here: said before its engine is made, for the pictures it draws once and moves about
    setScale: (sc, s) => { const L = need(sc); if (L.setScale) L.setScale(s); }};
})();
