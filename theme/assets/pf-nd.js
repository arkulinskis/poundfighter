/* PoundFighter's 3D desk (window.PFDesk), the first thing on Home.
   mount(el, {mode, id, n, total, monsters, look}) -> handle {hit(n, done), set(opts), dispose()}
     hide    a monster hides under a cardboard box behind five things from the desk. Every rep (hit) knocks one off.
     office  the player's own office: up to 12 monsters they caught, on the desk, the shelf and the window sill.
     rest    the same office on a rest day: lamp low, moon up, everybody asleep.
   Clicks on the scene send a "pf-desk-hit" event (Home has a real button for the same thing).
   look: "" (the free office) or loft, greenhouse, cabin, neon (Fighter Pack). Monsters are the game's own drawings
   (PF.art) on upright cards. Reduced motion: things are simply gone, nothing flies. */
(function () {
  if (window.PFDesk) return;
  var LOOKS = {
    '': { wall: '#3b241a', edge: '#140e0c', desk: '#7a4527', side: '#4e2a18', lamp: '#ffb45c', sky: ['#3a1c3f', '#c2503a', '#f2a04a'], frame: '#5b3522', accent: '#ff6b2c' },
    loft: { wall: '#5a2a1e', edge: '#140e0c', desk: '#8f6a45', side: '#3a2c22', lamp: '#ffc97a', sky: ['#22355c', '#6d7fae', '#f0b98a'], frame: '#1f1a18', accent: '#ffc531', brick: 1 },
    greenhouse: { wall: '#1f3a2a', edge: '#140e0c', desk: '#a07446', side: '#5b3f25', lamp: '#ffe2a0', sky: ['#2c6b6a', '#7fc3a1', '#e9e2a0'], frame: '#dfe8dc', accent: '#5ad17a', plants: 1 },
    cabin: { wall: '#4a3222', edge: '#140e0c', desk: '#6a4a30', side: '#3d2a1b', lamp: '#ff9a4a', sky: ['#0e1a33', '#24406b', '#6f93bd'], frame: '#efe6d8', accent: '#3fa9ff', snow: 1 },
    neon: { wall: '#241536', edge: '#140e0c', desk: '#2b2440', side: '#1a1428', lamp: '#ff6bd0', sky: ['#0a0820', '#3b1466', '#d0368f'], frame: '#121020', accent: '#38e1ff', neon: 1 },
  };

  function mount(el, opts) {
    if (!el || !window.ND) return null;
    var api = null, state = Object.assign({ mode: 'hide', id: 'desk-slug', n: 0, total: 5, monsters: [], look: '' }, typeof opts === 'string' ? JSON.parse(opts) : opts);
    var stage = window.ND.stage(el, { fov: 32, camera: [0, 2.7, 11], look: [0, 1.35, 0], build: function (ctx) { api = build(ctx, el, function () { return state; }); return api; } });
    if (!stage) return null;
    var redraw = function () { stage.redraw(); };
    el.addEventListener('pf-desk-redraw', redraw);
    return {
      hit: function (n, done) { state.n = n; if (done) state.done = true; if (api) api.hit(n, done); redraw(); },
      set: function (o) { Object.assign(state, typeof o === 'string' ? JSON.parse(o) : o); if (api) { api.rebuild(); redraw(); } },
      dispose: function () { el.removeEventListener('pf-desk-redraw', redraw); stage.dispose(); },
    };
  }

  function build(ctx, el, get) {
    var T = ctx.THREE, scene = ctx.scene, room = new T.Group(), covers = [], actors = [], bits = [], zeds = [], flakes = null, box = null, hero = null, eyes = [], wide = 1, lampOn = 1, t0 = 0;
    scene.add(room);
    var hemi = new T.HemisphereLight(0xfff0e0, 0x3a2218, 1.5), key = new T.DirectionalLight(0xfff2df, 1.6), lampLight = new T.PointLight(0xffb45c, 26, 14, 1.6);
    key.position.set(-3, 6, 8); lampLight.position.set(-3.1, 2.6, 1.1);
    scene.add(hemi, key);

    var mat = function (c, r) { return new T.MeshStandardMaterial({ color: c, roughness: r == null ? 0.75 : r, metalness: 0 }); };
    function mesh(geo, m, x, y, z, to) { var o = new T.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); (to || room).add(o); return o; }
    function rbox(w, h, d, m, x, y, z, to) { return mesh(rounded(w, h, d), m, x, y, z, to); }
    function rounded(w, h, d) {
      var r = Math.min(0.06, w / 4, h / 4), s = new T.Shape(), a = w / 2 - r, b = h / 2 - r;
      s.moveTo(-a - r, -b); s.lineTo(-a - r, b); s.quadraticCurveTo(-a - r, b + r, -a, b + r); s.lineTo(a, b + r); s.quadraticCurveTo(a + r, b + r, a + r, b);
      s.lineTo(a + r, -b); s.quadraticCurveTo(a + r, -b - r, a, -b - r); s.lineTo(-a, -b - r); s.quadraticCurveTo(-a - r, -b - r, -a - r, -b);
      var bev = Math.min(0.03, d / 4), g = new T.ExtrudeGeometry(s, { depth: d - bev * 2, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: 4 });
      g.translate(0, 0, -d / 2 + bev); return g;
    }
    function canvasTex(w, h, draw) {
      var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
      var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
    }
    var shadowTex = canvasTex(128, 64, function (g, w, h) { var a = g.createRadialGradient(w / 2, w / 2, 4, w / 2, w / 2, w / 2); a.addColorStop(0, 'rgba(0,0,0,.55)'); a.addColorStop(1, 'rgba(0,0,0,0)'); g.scale(1, h / w); g.fillStyle = a; g.fillRect(0, 0, w, w); });
    function shadow(w, d, x, y, z, to) {
      var o = mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }), x, y + 0.012, z, to); o.rotation.x = -Math.PI / 2; return o;
    }

    // ---- one monster: the game's own drawing on an upright card
    function monster(id, size, x, y, z, asleep, to) {
      var g = new T.Group(), m = new T.MeshBasicMaterial({ transparent: true, alphaTest: 0.35, toneMapped: false, side: T.DoubleSide, visible: false });
      var p = mesh(new T.PlaneGeometry(size, size), m, 0, size * 0.41, 0, g);
      shadow(size * 0.8, size * 0.3, 0, 0, 0, g);
      g.position.set(x, y, z); (to || room).add(g); g.userData = { card: p, y: y, phase: (id.length * 1.7 + x * 2) % 6.28, asleep: asleep };
      var img = new Image(), svg = String(window.PF.art(id, asleep ? 'asleep' : '')).replace(/<svg /, '<svg width="512" height="512" ');
      img.onload = function () { m.map = canvasTex(512, 512, function (c) { c.drawImage(img, 0, 0, 512, 512); }); m.visible = true; m.needsUpdate = true; el.dispatchEvent(new Event('pf-desk-redraw')); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      return g;
    }

    // ---- things from the desk
    function papers(to) {
      var g = new T.Group(), paper = mat('#f4ead9', 0.9), marks = mat('#b9a48f', 0.9);
      for (var i = 0; i < 13; i++) { var s = rbox(1.25, 0.075, 0.95, i % 4 === 2 ? mat('#ffd98a', 0.9) : paper, Math.sin(i * 2.3) * 0.05, 0.05 + i * 0.082, Math.cos(i * 1.7) * 0.04, g); s.rotation.y = Math.sin(i * 1.3) * 0.09; }
      for (var k = 0; k < 4; k++) mesh(new T.BoxGeometry(0.8 - (k % 2) * 0.25, 0.008, 0.035), marks, -0.1, 1.09, -0.25 + k * 0.14, g);
      shadow(1.7, 1.3, 0, 0, 0, g); to.add(g); return g;
    }
    function plant(to, s) {
      var g = new T.Group(), leaf = mat('#4f9a55', 0.7), leaf2 = mat('#76bd62', 0.7);
      mesh(new T.CylinderGeometry(0.42, 0.31, 0.62, 28), mat('#d9693a', 0.8), 0, 0.31, 0, g); mesh(new T.CylinderGeometry(0.46, 0.46, 0.12, 28), mat('#e98350', 0.8), 0, 0.62, 0, g); mesh(new T.CylinderGeometry(0.4, 0.4, 0.02, 24), mat('#3a241a'), 0, 0.685, 0, g);
      var shape = new T.Shape(); shape.moveTo(0, 0); shape.quadraticCurveTo(0.26, 0.45, 0, 1.15); shape.quadraticCurveTo(-0.26, 0.45, 0, 0);
      var geo = new T.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1 });
      for (var i = 0; i < 11; i++) { var h = new T.Group(), l = mesh(geo, i % 2 ? leaf : leaf2, 0, 0, 0, h); l.scale.setScalar(0.75 + (i % 3) * 0.18); h.rotation.set(0, i * 2.4, 0); l.rotation.x = 0.16 + (i % 4) * 0.17; h.position.y = 0.66; g.add(h); }
      shadow(1.2, 1, 0, 0, 0, g); g.scale.setScalar(s || 1); to.add(g); return g;
    }
    function binders(to) {
      var g = new T.Group();
      ['#ff6b2c', '#3f6f9e', '#ffc531'].forEach(function (c, i) { var b = rbox(0.36, 1.45 - (i === 1 ? 0.12 : 0), 1, mat(c, 0.6), -0.4 + i * 0.4, 0.72 - (i === 1 ? 0.06 : 0), 0, g); rbox(0.2, 0.5, 0.02, mat('#fff3ea', 0.9), 0, 0.2, 0.51, b); mesh(new T.TorusGeometry(0.06, 0.018, 8, 18), mat('#2a1d16', 0.4), 0, -0.42, 0.515, b); });
      shadow(1.7, 1.5, 0, 0, 0, g); to.add(g); return g;
    }
    function laptop(to) {
      var g = new T.Group(), shell = mat('#59616b', 0.45);
      rbox(1.9, 0.08, 1.2, shell, 0, 0.05, 0.1, g);
      var keys = canvasTex(256, 128, function (c, w, h) { c.fillStyle = '#3b424a'; c.fillRect(0, 0, w, h); c.fillStyle = '#20252b'; for (var r = 0; r < 4; r++) for (var k = 0; k < 11; k++) c.fillRect(10 + k * 22, 8 + r * 20, 18, 15); c.fillRect(74, 92, 108, 30); });
      var kb = mesh(new T.PlaneGeometry(1.7, 0.95), new T.MeshStandardMaterial({ map: keys, roughness: 0.7 }), 0, 0.095, 0.14, g); kb.rotation.x = -Math.PI / 2;
      var lid = new T.Group(); lid.position.set(0, 0.09, -0.48); lid.rotation.x = -0.24; g.add(lid); rbox(1.9, 1.22, 0.06, shell, 0, 0.61, 0, lid);
      var scr = canvasTex(512, 320, function (c, w, h) { c.fillStyle = '#f6efe6'; c.fillRect(0, 0, w, h); c.fillStyle = '#217346'; c.fillRect(0, 0, w, 34); for (var r = 0; r < 8; r++) for (var k = 0; k < 6; k++) { c.fillStyle = (r * 7 + k * 3) % 5 ? '#d9cbbb' : '#ff9a63'; c.fillRect(16 + k * 82, 54 + r * 32, 40 + ((r + k * 5) % 4) * 9, 11); } });
      mesh(new T.PlaneGeometry(1.76, 1.08), new T.MeshBasicMaterial({ map: scr, toneMapped: false, color: '#d8d8d8' }), 0, 0.61, 0.035, lid);
      shadow(2.4, 1.8, 0, 0, 0.1, g); to.add(g); return g;
    }
    function mug(to) {
      var g = new T.Group(), m = mat('#fff3ea', 0.5);
      mesh(new T.CylinderGeometry(0.27, 0.25, 0.56, 32), m, 0, 0.29, 0, g); mesh(new T.CylinderGeometry(0.235, 0.235, 0.02, 28), mat('#3b2113', 0.3), 0, 0.565, 0, g);
      var h = mesh(new T.TorusGeometry(0.15, 0.045, 10, 24), m, 0.3, 0.3, 0, g); h.scale.x = 0.8; mesh(new T.CylinderGeometry(0.272, 0.268, 0.12, 32), mat('#ff6b2c', 0.5), 0, 0.3, 0, g);
      shadow(0.9, 0.7, 0, 0, 0, g); to.add(g); return g;
    }
    function carton(to) {
      var g = new T.Group(), c1 = mat('#c08a55', 0.95), c2 = mat('#a87443', 0.95), w = 2.5, h = 2.05, d = 1.7;
      var face = canvasTex(512, 420, function (c, W, H) { c.fillStyle = '#c08a55'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(80,45,20,.10)'; for (var i = 0; i < 40; i++) c.fillRect(0, i * 11, W, 2); c.fillStyle = '#e2bf8d'; c.fillRect(W / 2 - 34, 0, 68, 96); c.fillStyle = '#2a170c';
        c.beginPath(); c.ellipse(186, 190, 42, 32, 0, 0, 7); c.ellipse(326, 190, 42, 32, 0, 0, 7); c.fill(); c.font = '700 40px Rubik, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#6d3f1d'; c.fillText('OLD CABLES', W / 2, 330); });
      var mats = [c2, c2, c1, c2, new T.MeshStandardMaterial({ map: face, roughness: 0.95 }), c2]; mesh(new T.BoxGeometry(w, h, d), mats, 0, h / 2, 0, g);
      eyes = [-0.341, 0.341].map(function (x) { var e = new T.Group(); mesh(new T.CircleGeometry(0.12, 24), new T.MeshBasicMaterial({ color: '#fff8ee' }), 0, 0, 0, e); mesh(new T.CircleGeometry(0.055, 18), new T.MeshBasicMaterial({ color: '#1d1412' }), 0, 0, 0.004, e); e.position.set(x, 1.125, d / 2 + 0.008); g.add(e); return e; });
      shadow(3.2, 2.4, 0, 0, 0, g); to.add(g); return g;
    }

    // ---- the room
    function clear() { [].slice.call(room.children).forEach(function (c) { room.remove(c); c.traverse(function (o) { if (o.geometry) o.geometry.dispose(); [].concat(o.material || []).forEach(function (m) { if (m.map && m.map !== shadowTex) m.map.dispose(); m.dispose(); }); }); }); covers = []; actors = []; bits = []; zeds = []; flakes = null; box = hero = null; eyes = []; ctx.pickables.length = 0; }
    function office(s, L) {
      var night = s.mode === 'rest';
      var wall = canvasTex(1024, 512, function (c, w, h) {
        var a = c.createRadialGradient(w / 2, h * 0.52, 30, w / 2, h * 0.52, w * 0.5); a.addColorStop(0, L.wall); a.addColorStop(1, L.edge); c.fillStyle = a; c.fillRect(0, 0, w, h);
        if (L.brick) { c.strokeStyle = 'rgba(20,14,12,.35)'; c.lineWidth = 2; for (var r = 0; r < 26; r++) { c.beginPath(); c.moveTo(0, r * 20); c.lineTo(w, r * 20); c.stroke(); for (var k = 0; k < 24; k++) { c.beginPath(); c.moveTo(k * 46 + (r % 2) * 23, r * 20); c.lineTo(k * 46 + (r % 2) * 23, r * 20 + 20); c.stroke(); } } var e = c.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.5); e.addColorStop(0, 'rgba(20,14,12,0)'); e.addColorStop(1, 'rgba(20,14,12,1)'); c.fillStyle = e; c.fillRect(0, 0, w, h); }
      });
      mesh(new T.PlaneGeometry(30, 14), new T.MeshBasicMaterial({ map: wall, toneMapped: false, color: night ? '#9a93b0' : '#ffffff' }), 0, 2, -2.6);
      // window
      var sky = canvasTex(384, 320, function (c, w, h) {
        var a = c.createLinearGradient(0, 0, 0, h), k = night ? ['#070a1c', '#141b3d', '#2b3566'] : L.sky; a.addColorStop(0, k[0]); a.addColorStop(0.65, k[1]); a.addColorStop(1, k[2]); c.fillStyle = a; c.fillRect(0, 0, w, h);
        if (night || L.snow) { c.fillStyle = '#fff8dc'; c.beginPath(); c.arc(290, 70, 28, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.8)'; for (var i = 0; i < 30; i++) c.fillRect((i * 97) % w, (i * 53) % 170, 2, 2); }
        for (var b = 0; b < 9; b++) { var bw = 34 + (b * 13) % 22, bh = 70 + (b * 47) % 120, x = b * 44 - 6; c.fillStyle = b % 2 ? '#1b1420' : '#251a28'; c.fillRect(x, h - bh, bw, bh); c.fillStyle = '#ffd27a'; for (var q = 0; q < 14; q++) if ((q * 7 + b * 3) % 4 === 0) c.fillRect(x + 6 + (q % 3) * 10, h - bh + 10 + Math.floor(q / 3) * 16, 5, 7); }
      });
      var fr = mat(L.frame, 0.7); mesh(new T.PlaneGeometry(3.1, 2.4), new T.MeshBasicMaterial({ map: sky, toneMapped: false }), 1.6, 3.05, -2.5);
      [[3.4, 0.16, 1.6, 4.3], [3.4, 0.16, 1.6, 1.82]].forEach(function (b) { rbox(b[0], b[1], 0.2, fr, b[2], b[3], -2.42); }); [0, 1.6, 3.2].forEach(function (x) { rbox(0.13, 2.5, 0.16, fr, x, 3.05, -2.42); }); rbox(3.7, 0.12, 0.62, fr, 1.6, 1.74, -2.2);
      // shelf
      var wood = mat(L.desk, 0.8); [1.95, 3.25].forEach(function (y) { rbox(3.4, 0.12, 0.75, wood, -2.5, y, -2.1); [-3.9, -1.1].forEach(function (x) { rbox(0.09, 0.32, 0.5, mat(L.side), x, y - 0.2, -2.2); }); });
      if (s.mode === 'hide') { ['#ff6b2c', '#ffc531', '#8e5a9e', '#4f86a8', '#d8c3a5', '#6da06a'].forEach(function (c, i) { rbox(0.2, 0.75 + (i % 3) * 0.13, 0.5, mat(c, 0.7), -3.8 + i * 0.25, 2.4 + (i % 3) * 0.065, -2.1); }); var tr = new T.Group(); mesh(new T.CylinderGeometry(0.28, 0.12, 0.42, 24), mat('#ffc531', 0.35), 0, 0.5, 0, tr); mesh(new T.CylinderGeometry(0.05, 0.05, 0.2, 12), mat('#d8940c', 0.35), 0, 0.22, 0, tr); mesh(new T.CylinderGeometry(0.2, 0.24, 0.12, 24), mat('#5b3522', 0.6), 0, 0.06, 0, tr); tr.position.set(-1.5, 3.31, -2.1); room.add(tr); }
      if (L.plants) { [[-3.7, 3.31, -2.1, 0.8], [3.0, 1.8, -2.1, 0.7], [-5.1, 0, -0.9, 1.25], [4.9, 0, -0.8, 1.2]].forEach(function (p) { plant(room, p[3]).position.set(p[0], p[1], p[2]); }); }
      if (L.neon) { var tube = new T.TorusGeometry(0.55, 0.035, 8, 48); mesh(tube, new T.MeshBasicMaterial({ color: '#38e1ff' }), -4.9, 3.4, -2.4); var z = [[-0.18, 0.32], [0.14, 0.04], [-0.1, 0.02], [0.18, -0.34]].map(function (p) { return new T.Vector3(p[0], p[1], 0); }); mesh(new T.TubeGeometry(new T.CatmullRomCurve3(z, false, 'catmullrom', 0.05), 24, 0.04, 8), new T.MeshBasicMaterial({ color: '#ffc531' }), -4.9, 3.4, -2.38); }
      if (L.snow) { var pos = new Float32Array(210); for (var i = 0; i < 70; i++) { pos[i * 3] = 0.1 + ((i * 0.617) % 1) * 3; pos[i * 3 + 1] = 1.95 + ((i * 0.381) % 1) * 2.2; pos[i * 3 + 2] = -2.46; } var fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(pos, 3)); flakes = new T.Points(fg, new T.PointsMaterial({ color: '#ffffff', size: 0.05 })); room.add(flakes); }
      // desk
      rbox(11.6, 0.24, 3.9, wood, 0, -0.12, 0.2); rbox(11, 3.2, 0.2, mat(L.side, 0.85), 0, -1.8, 1.5); [-3.6, 3.6].forEach(function (x) { rbox(2.7, 0.75, 0.1, wood, x, -0.78, 1.64); mesh(new T.SphereGeometry(0.09, 16, 12), mat('#ffc531', 0.35), x, -0.78, 1.74); });
      // lamp
      var lp = new T.Group(), dark = mat(L.accent, 0.5); mesh(new T.CylinderGeometry(0.42, 0.46, 0.1, 30), dark, 0, 0.05, 0, lp); var a1 = rbox(0.09, 1.5, 0.09, dark, -0.22, 0.78, 0, lp); a1.rotation.z = 0.3; var a2 = rbox(0.09, 1.25, 0.09, dark, 0.02, 1.95, 0, lp); a2.rotation.z = -0.65;
      var head = new T.Group(); mesh(new T.CylinderGeometry(0.16, 0.44, 0.5, 30, 1, true), Object.assign(mat(L.accent, 0.5), { side: T.DoubleSide }), 0, 0, 0, head); mesh(new T.SphereGeometry(0.17, 20, 14), new T.MeshBasicMaterial({ color: night ? '#8a5a30' : '#fff1cf' }), 0, -0.12, 0, head); head.position.set(0.5, 2.38, 0); head.rotation.z = 0.35; lp.add(head); lp.position.set(-4.1, 0, 0.2); shadow(1.4, 1, 0, 0, 0, lp); room.add(lp);
      lampLight.color.set(L.lamp); lampOn = night ? 0.15 : 1; lampLight.intensity = 26 * lampOn; room.add(lampLight); hemi.intensity = night ? 0.8 : 1.5; key.intensity = night ? 0.7 : 1.6; key.color.set(night ? '#a9b8ff' : '#fff2df');
    }

    function rebuild() {
      var s = get(), L = LOOKS[s.look] || LOOKS['']; clear(); office(s, L);
      if (s.mode === 'hide') {
        hero = monster(s.id, 2.7, 0, 0, -0.2, false); hero.visible = false;
        box = carton(room); box.position.set(0, 0, -0.4);
        var a = papers(room); a.position.set(-1.55, 0, 1.0); a.rotation.y = 0.25;
        var p = plant(room, 1.15); p.position.set(1.75, 0, 0.95);
        var b = binders(room); b.position.set(-2.5, 0, 0.1); b.rotation.y = 0.2;
        var l = laptop(room); l.position.set(0.3, 0, 1.4); l.rotation.y = -0.12; l.scale.setScalar(0.86);
        mug(room).position.set(2.95, 0, 1.0);
        covers = [l, a, p, b, box];
        covers.forEach(function (c, i) { c.userData.home = c.position.clone(); if (i < s.n) c.visible = false; });
        if (s.n >= s.total) reveal(true);
        ctx.pickables.push(box, a, p, b, l, hero);
      } else {
        var rest = s.mode === 'rest', S = [[0.1, 0, 0.55, 2.3], [-1.75, 0, 0.35, 1.8], [1.95, 0, 0.4, 1.9], [3.6, 0, 0.1, 1.6], [-2.95, 2.01, -2.05, 1.2], [-1.75, 2.01, -2.05, 1.2], [1.1, 1.8, -2.1, 1.25], [2.4, 1.8, -2.1, 1.2], [-3.5, 3.31, -2.05, 1.1], [-2.5, 3.31, -2.05, 1.1], [-1.5, 3.31, -2.05, 1.1], [4.75, 0, 0.7, 1.35]];
        s.monsters.slice(0, S.length).forEach(function (m, i) { var q = S[i], g = monster(m.id, q[3], q[0], q[1], q[2], rest); actors.push(g); if (rest) g.children[0].rotation.z = (i % 2 ? 1 : -1) * 0.16; ctx.pickables.push(g); });
        plant(room, 0.85).position.set(-3.0, 0, 0.95); mug(room).position.set(1.1, 0, 1.45);
        if (rest) { var zt = canvasTex(64, 64, function (c) { c.font = '700 54px Rubik, sans-serif'; c.fillStyle = '#ffe9c9'; c.textAlign = 'center'; c.fillText('z', 32, 48); }); actors.slice(0, 5).forEach(function (g, i) { for (var k = 0; k < 2; k++) { var z = mesh(new T.PlaneGeometry(0.4, 0.4), new T.MeshBasicMaterial({ map: zt, transparent: true, depthWrite: false }), 0, 0, 0.4); z.userData = { g: g, o: i * 0.37 + k * 0.5, s: g.userData.card.geometry.parameters.width }; zeds.push(z); } }); }
      }
    }

    function reveal(quick) {
      hero.visible = true; hero.userData.born = quick ? -9 : t0; actors = [hero]; covers.forEach(function (c) { if (quick) c.visible = false; });
      if (quick || ctx.still) return;
      for (var i = 0; i < 26; i++) { var s = mesh(new T.OctahedronGeometry(0.07 + (i % 3) * 0.03), new T.MeshBasicMaterial({ color: ['#ffc531', '#ff6b2c', '#fff4c2'][i % 3] }), 0, 1.3, 0.5); var a = i * 2.4; s.userData = { v: [Math.cos(a) * (1.8 + (i % 4) * 0.8), 3.2 + (i % 5) * 0.7, Math.sin(a) * 1.4 + 0.8], life: 1.5 }; bits.push(s); }
    }
    function hit(n, done) {
      var c = covers[n - 1]; if (!c) return;
      for (var i = 0; i < n - 1; i++) if (!covers[i].userData.fly) covers[i].visible = false;
      if (ctx.still) c.visible = false;
      else { var side = c === box ? 0.6 : c.position.x < 0 ? -1 : 1; c.userData.fly = { v: [side * (3.4 + n * 0.3), 6.2, c === box ? -0.4 : 1.4], r: [2.5, side * 3, -side * 5.5] }; if (box && c !== box) box.userData.shake = 1; }
      if (done || n >= covers.length) reveal(false);
    }

    rebuild();
    return {
      hit: hit, rebuild: rebuild, pick: function () { el.dispatchEvent(new CustomEvent('pf-desk-hit')); },
      resize: function (w, h) {
        wide = w >= 860; var cam = ctx.camera, a = w / h; cam.fov = 32;
        // the whole desk group stays in view: further away on narrow screens, to the right of the words on wide ones
        cam.position.set(0, wide ? 2.7 : 3.1, wide ? 11.4 : Math.max(11.5, 7.6 / Math.tan(Math.PI * 16 / 180) / a / 1.0 * 0.52)); room.position.x = wide ? Math.min(3.1, 1.15 * a) : 0; room.position.y = wide ? -0.35 : -0.4;
        cam.lookAt(0, wide ? 1.55 : 1.2, 0); cam.updateProjectionMatrix();
      },
      frame: function (t, dt) {
        t0 = t; var slow = get().mode === 'rest';
        covers.forEach(function (c) { var f = c.userData.fly; if (!f || !c.visible) return; f.v[1] -= 15 * dt; c.position.x += f.v[0] * dt; c.position.y += f.v[1] * dt; c.position.z += f.v[2] * dt; c.rotation.x += f.r[0] * dt; c.rotation.y += f.r[1] * dt; c.rotation.z += f.r[2] * dt; if (c.position.y < -6) c.visible = false; });
        if (box && !box.userData.fly) { var k = box.userData.shake || 0; if (k > 0) { box.userData.shake = Math.max(0, k - dt * 2.2); } box.rotation.z = Math.sin(t * 34) * 0.05 * k; box.position.y = k * 0.16 * Math.abs(Math.sin(t * 17)); if (!ctx.still && !k) box.rotation.y = Math.sin(t * 0.9) * 0.03;
          var look = Math.sin(t * 0.8) * 0.045, shut = !ctx.still && (t % 3.7) < 0.13 ? 0.1 : 1; eyes.forEach(function (e) { e.scale.y = shut; e.children[1].position.x = look; }); }
        actors.forEach(function (g) {
          var u = g.userData, w = ctx.still ? 0 : t * (slow ? 1.1 : 2.4) + u.phase, s = 1; if (u.born > 0) { var q = Math.min(1, (t - u.born) / 0.55); s = q >= 1 ? 1 : 1 + 2.7 * Math.pow(q - 1, 3) + 1.7 * Math.pow(q - 1, 2); }
          u.card.scale.set(s * (1 + Math.sin(w) * 0.014), s * (1 - Math.sin(w) * (slow ? 0.03 : 0.022)), 1); g.position.y = u.y + (slow || ctx.still ? 0 : Math.max(0, Math.sin(w * 0.5)) * 0.05);
        });
        bits = bits.filter(function (b) { var u = b.userData; u.life -= dt; u.v[1] -= 8 * dt; b.position.x += u.v[0] * dt; b.position.y += u.v[1] * dt; b.position.z += u.v[2] * dt; b.rotation.x += 6 * dt; b.scale.setScalar(Math.max(0.01, Math.min(1, u.life))); if (u.life <= 0) { room.remove(b); b.geometry.dispose(); b.material.dispose(); return false; } return true; });
        zeds.forEach(function (z) { var u = z.userData, q = ctx.still ? 0.4 + u.o % 0.4 : (t * 0.22 + u.o) % 1; z.position.set(u.g.position.x + u.s * 0.35 + q * 0.4, u.g.position.y + u.s * 0.75 + q * 0.8, u.g.position.z + 0.2); z.scale.setScalar(0.5 + q * 0.7); z.material.opacity = Math.sin(q * Math.PI) * 0.9; });
        if (flakes) { var p = flakes.geometry.attributes.position; for (var i = 0; i < p.count; i++) { var y = p.getY(i) - dt * (0.18 + (i % 5) * 0.04); p.setY(i, y < 1.9 ? 4.2 : y); } p.needsUpdate = true; }
      },
    };
  }
  window.PFDesk = { mount: mount, looks: Object.keys(LOOKS) };
})();
