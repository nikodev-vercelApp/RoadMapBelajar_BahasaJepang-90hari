/* map3d.js - 3D Fuji climb map. Classic script, IIFE, no new globals. */
(() => {
"use strict";
const panel = document.getElementById("mapPanel");
const canvas = document.getElementById("map3d");
const tip = document.getElementById("map3dTip");
if (!panel || !canvas || !tip) return;
const hide = () => { panel.style.display = "none"; };
if (typeof loadThree !== "function") { hide(); return; }
const RM = matchMedia("(prefers-reduced-motion:reduce)").matches;
const jq = () => window.JPQ || { level: "high", cap: 2, fps: 60, particles: 1 };
const TAU = Math.PI * 2;
const H = 3.2, RB = 2.55, RT = 0.55;
const radAt = t => RB + (RT - RB) * t;
const offAt = t => 0.17 - 0.07 * t;
const dayPoint = d => {
  const t = (d - 1) / 89, a = ((d - 1) / 30) * TAU, r = radAt(t) + offAt(t);
  return { x: Math.cos(a) * r, y: t * H, z: Math.sin(a) * r, a, t };
};
const stationName = d => d === 30 ? "Pos 1 - Hari 30" : d === 60 ? "Pos 2 - Hari 60" : d === 90 ? "Puncak - Hari 90" : "";

loadThree().then(THREE => {
  if (!THREE) { hide(); return; }
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: jq().level === "high", powerPreference: "high-performance" });
  } catch (e) { hide(); return; }
  try { init(THREE, renderer); } catch (e) { hide(); }
}).catch(hide);

function init(THREE, renderer) {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, jq().cap));
  renderer.setClearColor(0x000000, 0);
  if ("outputColorSpace" in renderer && THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
  scene.add(new THREE.HemisphereLight(0xeef5f7, 0x3c5563, 1.15));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(5, 8, 4);
  scene.add(sun);
  const G = new THREE.Group();
  scene.add(G);

  const low = () => jq().level === "low";
  const seg = low() ? 16 : 26;
  const toon = (c, o) => new THREE.MeshToonMaterial(Object.assign({ color: c, flatShading: true }, o || {}));

  // Truncated cone + snow cap on the upper 22%
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(RT, RB, H, seg, 1), toon(0x4f83a0));
  cone.position.y = H / 2; G.add(cone);
  const f0 = 0.78, r0 = radAt(f0);
  const snow = new THREE.Mesh(new THREE.CylinderGeometry(RT + 0.012, r0 + 0.012, H * 0.22, seg, 1), toon(0xffffff));
  snow.position.y = H * (f0 + 0.11); G.add(snow);
  const crater = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.07, seg), toon(0x075985));
  crater.position.y = H - 0.01; G.add(crater);

  // Island disc + sea rings
  const island = new THREE.Mesh(new THREE.CylinderGeometry(RB + 0.5, RB + 0.72, 0.34, seg), toon(0xfef3c7));
  island.position.y = -0.17; G.add(island);
  const sea = new THREE.Mesh(new THREE.RingGeometry(RB + 0.4, RB + 1.7, 48), toon(0x8ec5d6, { transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -0.1; G.add(sea);
  const sea2 = new THREE.Mesh(new THREE.RingGeometry(RB + 1.6, RB + 2.4, 48), toon(0xb9dcea, { transparent: true, opacity: 0.45, side: THREE.DoubleSide }));
  sea2.rotation.x = -Math.PI / 2; sea2.position.y = -0.12; G.add(sea2);

  // Spiral road: one tube, one draw call
  const pts = [];
  for (let d = 1; d <= 90; d++) { const p = dayPoint(d); pts.push(new THREE.Vector3(p.x, p.y, p.z)); }
  const curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.5);
  const road = new THREE.Mesh(new THREE.TubeGeometry(curve, low() ? 140 : 220, 0.035, low() ? 5 : 8, false), toon(0xfde68a));
  G.add(road);

  // 90 day nodes: one InstancedMesh, one draw call
  let nodeSeg = low() ? 8 : 14;
  const nodeGeo = () => new THREE.SphereGeometry(0.09, nodeSeg, nodeSeg === 8 ? 6 : 10);
  const nodes = new THREE.InstancedMesh(nodeGeo(), new THREE.MeshToonMaterial({ color: 0xffffff }), 90);
  nodes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  nodes.frustumCulled = false;
  G.add(nodes);
  const M4 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3(), COL = new THREE.Color();
  const MISS = new THREE.Color(0xdf8a8a).lerp(new THREE.Color(0xeef5f7), 0.3);
  const colorFor = d => full(d) ? COL.set(0x84c261) : cnt(d) > 0 ? COL.set(0xf0c75e) : (d < T && cnt(d) === 0) ? COL.copy(MISS) : COL.set(0xeef5f7);
  function setNode(i, s) {
    V3.copy(pts[i]); S3.setScalar(s);
    M4.compose(V3, Q0, S3);
    nodes.setMatrixAt(i, M4);
  }
  function recolor() {
    for (let d = 1; d <= 90; d++) nodes.setColorAt(d - 1, colorFor(d));
    nodes.instanceColor.needsUpdate = true;
  }

  // Today ring + selected beam
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.028, 8, 28), new THREE.MeshToonMaterial({ color: 0xf0c75e, transparent: true, opacity: 0.9 }));
  ring.rotation.x = Math.PI / 2; G.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 6, 1, true), new THREE.MeshToonMaterial({ color: 0xb9dcea, transparent: true, opacity: 0.55, depthWrite: false }));
  beam.renderOrder = 2; G.add(beam);
  const placeRing = () => { const d = Math.min(90, Math.max(1, T)); ring.position.copy(pts[d - 1]); };
  let selShown = 0;
  function placeSel() {
    const d = Math.min(90, Math.max(1, sel));
    if (selShown && selShown !== d) setNode(selShown - 1, 1);
    setNode(d - 1, 1.55);
    nodes.instanceMatrix.needsUpdate = true;
    beam.position.set(pts[d - 1].x, pts[d - 1].y + 0.55, pts[d - 1].z);
    selShown = d;
  }

  // Stations: huts at 30/60, summit flag at 90
  const matWhite = toon(0xffffff), matRed = toon(0xdf8a8a);
  const boxGeo = new THREE.BoxGeometry(0.26, 0.18, 0.22);
  const roofGeo = new THREE.ConeGeometry(0.23, 0.16, 4);
  const doorGeo = new THREE.BoxGeometry(0.07, 0.1, 0.02);
  const targets = [nodes];
  function atStation(d, da, dr) {
    const t = (d - 1) / 89, a = ((d - 1) / 30) * TAU + da, r = radAt(t) + offAt(t) + dr;
    return { x: Math.cos(a) * r, y: t * H, z: Math.sin(a) * r, a };
  }
  function hut(d) {
    const p = atStation(d, 0.16, 0.02), g = new THREE.Group();
    g.position.set(p.x, p.y + 0.01, p.z);
    g.rotation.y = Math.PI / 2 - p.a;
    const b = new THREE.Mesh(boxGeo, matWhite); b.position.y = 0.09;
    const r = new THREE.Mesh(roofGeo, matRed); r.position.y = 0.26; r.rotation.y = Math.PI / 4;
    const dr = new THREE.Mesh(doorGeo, matRed); dr.position.set(0, 0.05, 0.115);
    [b, r, dr].forEach(m => { m.userData.day = d; targets.push(m); });
    g.add(b, r, dr); G.add(g);
  }
  hut(30); hut(60);
  let flagWing = null;
  (function flag() {
    const p = atStation(90, 0.12, 0), g = new THREE.Group();
    g.position.set(p.x, p.y, p.z); g.rotation.y = Math.PI / 2 - p.a;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.52, 6), matWhite);
    pole.position.y = 0.26;
    flagWing = new THREE.Group(); flagWing.position.y = 0.44;
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.15, 0.015), matRed);
    cloth.position.x = 0.13;
    const discGeo = new THREE.CircleGeometry(0.045, 14);
    const d1 = new THREE.Mesh(discGeo, matWhite); d1.position.set(0.13, 0, 0.009);
    const d2 = new THREE.Mesh(discGeo, matWhite); d2.position.set(0.13, 0, -0.009); d2.rotation.y = Math.PI;
    [pole, cloth, d1, d2].forEach(m => { m.userData.day = 90; targets.push(m); });
    flagWing.add(cloth, d1, d2); g.add(pole, flagWing); G.add(g);
  })();

  // A few low-poly clouds, shared geometry/material
  const cloudGeo = new THREE.SphereGeometry(0.3, 12, 9);
  const clouds = [];
  [[0.6, 3.5, 2.3, 1], [2.4, 3.8, 1.5, 0.8], [4.4, 3.4, 2.7, 0.9], [5.7, 3.9, 0.9, 0.7]].forEach((c, i) => {
    const g = new THREE.Group();
    [[0, 0, 0, 1], [0.32, -0.05, 0.05, 0.72], [-0.3, -0.06, 0, 0.66]].forEach(q => {
      const m = new THREE.Mesh(cloudGeo, matWhite);
      m.position.set(q[0], q[1], q[2]); m.scale.setScalar(q[3]); g.add(m);
    });
    g.position.set(Math.cos(c[0]) * c[1], c[2], Math.sin(c[0]) * c[1]);
    g.scale.setScalar(c[3]);
    G.add(g); clouds.push({ g, y: c[2], ph: i * 1.7 });
  });

  // Camera rig + custom orbit state
  let rot = 0, camY = 1.4, dist = 8, tween = null, vel = 0;
  let dragging = false, hovering = false, idleAt = performance.now();
  let px0 = 0, py0 = 0, lastX = 0, lastY = 0, downT = 0, hoverDay = 0;
  const ray = new THREE.Raycaster(), ND = new THREE.Vector2();
  function faceRot(d) {
    const target = ((d - 1) / 30) * TAU - Math.PI / 2;
    const delta = ((target - rot) % TAU + TAU * 1.5) % TAU - Math.PI;
    return rot + delta;
  }
  const camTargetY = d => 0.9 + (pts[d - 1].y / H) * 1.3;
  function faceDay(d, instant) {
    if (instant) { rot = faceRot(d); camY = camTargetY(d); tween = null; }
    else tween = { rot: faceRot(d), ty: camTargetY(d) };
    idleAt = performance.now();
  }

  // Render loop with fps cap, off-screen/hidden pause, reduced-motion static frames
  let inView = true, raf = 0, lastRender = 0, dirty = true;
  function wake() { if (!raf && inView && !document.hidden) raf = requestAnimationFrame(tick); }
  function tick(t) {
    raf = 0;
    if (!inView || document.hidden) return;
    const cap = 1000 / (jq().fps || 60);
    if (t - lastRender < cap - 1) { raf = requestAnimationFrame(tick); return; }
    const dt = Math.min(50, lastRender ? t - lastRender : 16.7);
    lastRender = t;
    let anim = false;
    if (!dragging && Math.abs(vel) > 0.00004) { rot += vel; vel *= Math.pow(0.93, dt / 16.7); anim = true; }
    if (tween) {
      const k = 1 - Math.pow(1 - (RM ? 0.25 : 0.1), dt / 16.7);
      rot += (tween.rot - rot) * k;
      camY += (tween.ty - camY) * k;
      if (Math.abs(tween.rot - rot) < 0.002 && Math.abs(tween.ty - camY) < 0.01) { rot = tween.rot; camY = tween.ty; tween = null; idleAt = t; }
      else anim = true;
    }
    if (!RM && !dragging && !hovering && !tween && t - idleAt > 2200) { rot += 0.00009 * dt; anim = true; }
    G.rotation.y = rot;
    if (!RM) {
      const p = Math.sin(t * 0.004);
      ring.scale.setScalar(1 + 0.16 * p);
      ring.material.opacity = 0.72 + 0.22 * p;
      clouds.forEach(c => { c.g.position.y = c.y + Math.sin(t * 0.0006 + c.ph) * 0.08; });
      if (flagWing) flagWing.rotation.z = Math.sin(t * 0.002) * 0.07;
      if (!low()) beam.material.opacity = 0.42 + 0.18 * Math.sin(t * 0.003);
      anim = true;
    }
    camera.position.set(0, camY + 2.3, dist);
    camera.lookAt(0, camY, 0);
    renderer.render(scene, camera);
    dirty = false;
    if (!RM || anim || dragging || tween) raf = requestAnimationFrame(tick);
  }

  function resize() {
    const w = panel.clientWidth || 1, h = panel.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    dist = Math.max(7.6, 13.6 / camera.aspect);
    camera.updateProjectionMatrix();
    dirty = true; wake();
  }

  // Hover raycast + tooltip (same wording as the chart)
  function castDay(e) {
    const r = canvas.getBoundingClientRect();
    ND.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ND, camera);
    const hits = ray.intersectObjects(targets, false);
    if (!hits.length) return 0;
    const h = hits[0];
    return h.object === nodes ? (h.instanceId == null ? 0 : h.instanceId) + 1 : (h.object.userData.day || 0);
  }
  function showTip(d, e) {
    const r = canvas.getBoundingClientRect();
    const x = Math.min(r.width - 70, Math.max(70, e.clientX - r.left));
    const y = Math.min(r.height - 8, Math.max(70, e.clientY - r.top));
    tip.style.left = x + "px"; tip.style.top = y + "px";
    const n = stationName(d);
    const s = "Hari " + d + ": " + cnt(d) + " dari " + tasks(d).length + " tugas selesai";
    tip.innerHTML = n ? "<b>" + n + "</b><br>" + s : s;
    tip.classList.add("on");
  }
  const hideTip = () => tip.classList.remove("on");

  // Drag rotates with inertia; wheel is untouched so the page keeps scrolling
  canvas.addEventListener("pointerdown", e => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    dragging = true; vel = 0; tween = null;
    px0 = lastX = e.clientX; py0 = lastY = e.clientY; downT = performance.now();
    hovering = true;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    canvas.style.cursor = "grabbing"; hideTip(); wake();
  });
  canvas.addEventListener("pointermove", e => {
    if (dragging) {
      const dx = e.clientX - lastX;
      lastX = e.clientX; lastY = e.clientY;
      rot += dx * 0.006; vel = dx * 0.006;
      idleAt = performance.now(); dirty = true; wake();
    } else {
      const d = castDay(e);
      hoverDay = d;
      canvas.style.cursor = d ? "pointer" : "grab";
      if (d) showTip(d, e); else hideTip();
    }
  });
  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
    const moved = Math.hypot(e.clientX - px0, e.clientY - py0);
    idleAt = performance.now();
    if (RM) vel = 0;
    if (moved < 7 && performance.now() - downT < 600) {
      const d = castDay(e);
      if (d && typeof pick === "function") { hideTip(); pick(d, 1); }
    }
    canvas.style.cursor = hoverDay ? "pointer" : "grab";
    dirty = true; wake();
  }
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("pointerenter", () => { hovering = true; });
  canvas.addEventListener("pointerleave", () => { hovering = false; hoverDay = 0; hideTip(); if (!dragging) canvas.style.cursor = "grab"; });
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); hide(); });

  // Events: state only recolors/repositions, nav faces the selected day
  window.addEventListener("jp:state", () => { recolor(); placeRing(); placeSel(); dirty = true; wake(); });
  window.addEventListener("jp:nav", e => {
    const d = (e.detail && e.detail.to) || sel;
    placeSel(); faceDay(d, false); dirty = true; wake();
  });

  // Quality changes: pixel ratio, fps, node sphere segments (old geometry disposed)
  if (window.JPQ && typeof JPQ.on === "function") JPQ.on(() => {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, JPQ.cap));
    const want = JPQ.level === "low" ? 8 : 14;
    if (want !== nodeSeg) {
      nodeSeg = want;
      const g = nodeGeo();
      nodes.geometry.dispose();
      nodes.geometry = g;
    }
    resize();
  });

  const io = new IntersectionObserver(es => { inView = es[0].isIntersecting; if (inView) { dirty = true; wake(); } }, { threshold: 0.02 });
  io.observe(panel);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { dirty = true; wake(); } });
  if (typeof ResizeObserver === "function") new ResizeObserver(resize).observe(panel);
  else window.addEventListener("resize", resize);

  // Read current globals first (init events already fired before this module loaded)
  recolor(); placeRing(); placeSel();
  faceDay(Math.min(90, Math.max(1, sel)), true);
  resize();
}
})();
