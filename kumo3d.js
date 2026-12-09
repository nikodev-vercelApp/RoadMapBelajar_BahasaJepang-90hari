(function () {
  if (!window.loadThree || !window.JPQ) return;
  var ku = document.getElementById("kumo"), cv = document.getElementById("kumo3d");
  if (!ku || !cv) return;

  var RM = matchMedia("(prefers-reduced-motion:reduce)").matches;
  var renderer, scene, camera, root, mouth;
  var eyes = [], cheeks = [];
  var mood = (window.JP && window.JP.mood) || "neutral";

  var lidBase = 0, lidBlink = 0, lidNow = 0, blinkAt = 0, nextBlink = 0;
  var hop = null, spin = null, squash = null;
  var look = { x: 0, y: 0 }, ptr = { x: 0, y: 0, t: -1e9 };
  var visible = true, running = false, raf = 0, last = 0, needs = true, breathe = 1;

  function n() { return performance.now(); }
  function sched() { nextBlink = n() + 3000 + Math.random() * 3000; }
  sched();

  function wake() { needs = true; loop(); }
  function hopStart() { hop = { t0: n() }; wake(); }
  function squashStart() { squash = { t0: n() }; wake(); }
  function spinStart(pop) {
    var t = n();
    if (spin && t - spin.t0 < 900) { spin.pop = spin.pop || pop; return; }
    spin = { t0: t, pop: !!pop };
    wake();
  }

  function applyMood(m) {
    mood = m;
    if (mouth) {
      if (m === "happy") { mouth.scale.set(1.22, .95, 1); mouth.position.y = 1.12; }
      else if (m === "excited") { mouth.scale.set(1.38, 1.08, 1); mouth.position.y = 1.11; }
      else if (m === "sleepy") { mouth.scale.set(.92, .28, 1); mouth.position.y = 1.15; }
      else if (m === "asleep") { mouth.scale.set(.82, .22, 1); mouth.position.y = 1.16; }
      else { mouth.scale.set(1, .72, 1); mouth.position.y = 1.14; }
    }
    lidBase = m === "asleep" ? 1 : m === "sleepy" ? .55 : 0;
    var c = m === "excited" ? 0xffd3de : 0xffb3c7;
    cheeks.forEach(function (x) { x.material.color.setHex(c); });
    if (RM) lidNow = lidBase;
    wake();
  }

  loadThree().then(function (THREE) {
    if (!THREE) return;
    try { renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); }
    catch (e) { return; }

    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, JPQ.cap || 1));

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(36, 1, .1, 60);
    camera.position.set(0, 1.7, 8);
    camera.lookAt(0, 1.15, 0);

    scene.add(new THREE.HemisphereLight(0xffffff, 0xbfe6ff, 1.15));
    var dl = new THREE.DirectionalLight(0xffffff, 1.35);
    dl.position.set(2.5, 4, 3.5);
    scene.add(dl);

    root = new THREE.Group();
    scene.add(root);

    var white = new THREE.MeshToonMaterial({ color: 0xffffff });
    var ink = new THREE.MeshToonMaterial({ color: 0x3c5563 });

    function blob(x, y, z, r, sy) {
      var g = new THREE.SphereGeometry(r, 24, 18);
      var m = new THREE.Mesh(g, white);
      m.position.set(x, y, z);
      m.scale.set(1, sy || .82, .92);
      root.add(m);
    }

    blob(0, 1.02, 0, 1.06, .78);
    blob(-.88, 1.16, .02, .66, .82);
    blob(.88, 1.12, .02, .62, .8);
    blob(.12, 1.68, -.02, .56, .86);
    blob(-.46, 1.56, -.06, .48, .84);

    function makeEye(x) {
      var g = new THREE.Group();
      g.position.set(x, 1.42, .94);

      var b = new THREE.Mesh(new THREE.SphereGeometry(.15, 18, 14), ink);
      b.scale.set(1, 1.35, .75);

      var h = new THREE.Mesh(new THREE.SphereGeometry(.042, 10, 8), white);
      h.position.set(.045, .075, .115);

      var l = new THREE.Mesh(new THREE.SphereGeometry(.185, 18, 12, 0, Math.PI * 2, 0, Math.PI * .55), white);
      l.position.set(0, .02, .015);
      l.scale.set(1.06, .001, .9);
      l.rotation.x = -.12;

      g.add(b, h, l);
      root.add(g);
      return { g: g, lid: l, x: x, y: 1.42 };
    }

    eyes.push(makeEye(-.34));
    eyes.push(makeEye(.34));

    function cheek(x) {
      var mat = new THREE.MeshToonMaterial({ color: 0xffb3c7 });
      var m = new THREE.Mesh(new THREE.SphereGeometry(.145, 16, 12), mat);
      m.position.set(x, 1.23, .88);
      m.scale.set(1, .62, .45);
      root.add(m);
      cheeks.push(m);
    }

    cheek(-.6);
    cheek(.6);

    mouth = new THREE.Mesh(new THREE.TorusGeometry(.22, .034, 8, 24, Math.PI), ink);
    mouth.position.set(0, 1.14, .98);
    mouth.rotation.z = Math.PI;
    mouth.scale.set(1, .72, 1);
    root.add(mouth);

    ku.classList.add("has3d");
    bind();
    watch();
    resize();
    applyMood(mood);
    loop();
  }).catch(function () {});

  function bind() {
    if (!RM) {
      window.addEventListener("pointermove", function (e) {
        ptr.x = e.clientX / innerWidth * 2 - 1;
        ptr.y = -(e.clientY / innerHeight * 2 - 1);
        ptr.t = n();
        wake();
      }, { passive: true });
    }

    ku.addEventListener("click", squashStart);

    window.addEventListener("jp:task", function (e) {
      if (e.detail && e.detail.done) hopStart();
    });
    window.addEventListener("jp:cheer", function (e) {
      if (e.detail && e.detail.big) spinStart(false);
    });
    window.addEventListener("jp:daydone", function () { spinStart(false); });
    window.addEventListener("jp:milestone", function () { spinStart(true); });
    window.addEventListener("jp:boss", function () { spinStart(true); });
    window.addEventListener("jp:mood", function (e) {
      applyMood((e.detail && e.detail.mood) || "neutral");
    });

    document.addEventListener("visibilitychange", loop);
    if (JPQ.on) JPQ.on(function () {
      if (!renderer) return;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, JPQ.cap || 1));
      resize();
    });
  }

  function watch() {
    if ("ResizeObserver" in window) new ResizeObserver(resize).observe(ku);
    else addEventListener("resize", resize);

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        visible = en.some(function (x) { return x.isIntersecting; });
        loop();
      }, { threshold: 0 }).observe(cv);
    }
  }

  function resize() {
    if (!renderer) return;
    var w = ku.clientWidth || 140, h = ku.clientHeight || 110;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    needs = true;
    loop();
  }

  function active() { return !!(hop || spin || squash); }

  function loop() {
    var go = visible && !document.hidden && (!RM || (needs || active()));
    if (go && !running) {
      running = true;
      last = n();
      raf = requestAnimationFrame(frame);
    } else if (!go && running) {
      running = false;
      cancelAnimationFrame(raf);
    }
  }

  function frame(t) {
    if (!running) return;
    var step = 1000 / Math.max(1, JPQ.fps || 30);
    if (t - last < step - 2) {
      raf = requestAnimationFrame(frame);
      return;
    }
    last = t;
    update(t);
    renderer.render(scene, camera);
    if (RM && !active()) {
      needs = false;
      running = false;
      return;
    }
    raf = requestAnimationFrame(frame);
  }

  function update(t) {
    var y = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0;

    if (!RM) {
      var sp = mood === "asleep" ? .35 : mood === "sleepy" ? .6 : 1;
      var am = mood === "asleep" ? .045 : .085;
      y = Math.sin(t * .0011 * sp) * am;
      breathe = 1 + Math.sin(t * .0009 * (mood === "asleep" ? .5 : 1)) * .016;
      if (mood === "excited") y += Math.abs(Math.sin(t * .006)) * .04;

      var idle = t - ptr.t > 2500;
      var tx = idle ? 0 : ptr.x;
      var ty = idle ? 0 : ptr.y;
      look.x += (tx - look.x) * .08;
      look.y += (ty - look.y) * .08;

      ry = Math.max(-.35, Math.min(.35, look.x * .35));
      rx = Math.max(-.22, Math.min(.22, -look.y * .22));

      eyes.forEach(function (e) {
        e.g.position.x = e.x + look.x * .055;
        e.g.position.y = e.y + look.y * .04;
      });

      if (mood !== "asleep") {
        if (t >= nextBlink) { blinkAt = t; sched(); }
        if (blinkAt) {
          var bk = (t - blinkAt) / 240;
          if (bk >= 1) { blinkAt = 0; lidBlink = 0; }
          else lidBlink = bk < .5 ? bk / .5 : 1 - (bk - .5) / .5;
        }
      } else {
        lidBlink = 0;
      }
    } else {
      breathe = 1;
      lidBlink = 0;
      eyes.forEach(function (e) {
        e.g.position.x = e.x;
        e.g.position.y = e.y;
      });
    }

    var target = Math.max(lidBase, lidBlink);
    lidNow = RM ? target : lidNow + (target - lidNow) * .35;
    eyes.forEach(function (e) {
      e.lid.scale.y = Math.max(.001, lidNow * 1.35);
    });

    if (hop) {
      var hk = (t - hop.t0) / 600;
      if (hk >= 1) hop = null;
      else {
        var s = Math.sin(hk * Math.PI);
        y += s * .55;
        var d = hk < .18 ? (1 - hk / .18) * .18 : 0;
        sy *= 1 + s * .2 - d;
        sx *= 1 - s * .1 + d * .6;
        sz *= sx;
      }
    }

    if (squash) {
      var qk = (t - squash.t0) / 300;
      if (qk >= 1) squash = null;
      else {
        var q = Math.sin(qk * Math.PI);
        sy *= 1 - q * .22;
        sx *= 1 + q * .16;
        sz *= 1 + q * .16;
      }
    }

    if (spin) {
      var pk = (t - spin.t0) / 900;
      if (pk >= 1) spin = null;
      else {
        y += Math.sin(pk * Math.PI) * .5;
        ry += pk * Math.PI * 2;
        if (spin.pop) {
          var p = 1 + Math.sin(pk * Math.PI) * .24;
          sx *= p;
          sy *= p;
          sz *= p;
        }
      }
    }

    root.position.y = y;
    root.rotation.x = rx;
    root.rotation.y = ry;
    root.scale.set(sx * breathe, sy * breathe, sz * breathe);
  }
})();
