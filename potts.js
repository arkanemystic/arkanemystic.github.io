/* Potts, the light/dark toggle: a floating button with a wire drawing of a beagle who lies down
   to sleep in dark mode and gets up, paw on his ball, in light mode.

   Poses are drawn in the same coordinate space, facing and scale as the homepage epicycle
   silhouette (ground at y = 351), and rendered the same way: resampled, then rebuilt from
   its strongest Fourier terms so the line has the same smooth, slightly soft character.
   Every pose is split into the same 12 anatomical segments, so poses morph point-to-point. */
(function () {
  "use strict";

  // Standing, paw up on the ball. Built from the homepage silhouette; only the front legs change.
  var STAND = [
    /* tail front  */ [[350,13],[336,10],[334,16],[349,37],[356,54],[358,70],[356,92],[345,117],[336,125],[326,128]],
    /* back        */ [[326,128],[309,125],[221,128],[205,126],[185,118],[162,101]],
    /* neck, skull */ [[162,101],[120,36],[100,24],[76,23],[61,26],[50,31],[42,43]],
    /* muzzle      */ [[42,43],[9,50],[10,73],[14,82],[33,94],[53,93]],
    /* ear, throat */ [[53,93],[55,96],[52,113],[55,122],[64,129],[81,131]],
    /* chest       */ [[81,131],[95,172],[93,186],[97,191],[95,194],[99,196],[112,224],[110,230],[121,235]],
    /* near front leg, raised onto the ball */
                      [[121,235],[117,250],[106,266],[89,281],[70,288],[56,291],[50,295],[57,299],[80,299],[100,295],[122,280],[138,270]],
    /* far front leg, planted */
                      [[138,270],[140,315],[136,322],[130,323],[126,335],[131,340],[130,348],[138,351],[157,351],[163,344],[164,322],[169,318],[173,250]],
    /* belly       */ [[173,250],[203,246],[272,228],[279,231],[277,240],[280,243],[301,240],[311,252]],
    /* near hind   */ [[311,252],[329,261],[343,279],[349,295],[349,316],[338,320],[332,333],[340,337],[361,336],[367,330],[369,290]],
    /* far hind    */ [[369,290],[378,304],[379,330],[367,336],[362,348],[369,351],[392,350],[398,344],[400,270]],
    /* rump, tail  */ [[400,270],[373,241],[370,215],[378,191],[377,163],[369,157],[360,143],[360,137],[377,101],[380,68],[371,39],[350,13]]
  ];

  // The head is the homepage silhouette's own head, moved rigidly, so it keeps the same drawing.
  var HEAD = [[120,36],[100,24],[76,23],[61,26],[50,31],[42,43],   // skull → stop
              [9,50],[10,73],[14,82],[33,94],[53,93],                // muzzle → jaw
              [55,96],[52,113],[55,122],[64,129],[81,131]];          // ear → throat
  function placeHead(deg, pivot, to) {
    var a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    return HEAD.map(function (p) {
      var dx = p[0] - pivot[0], dy = p[1] - pivot[1];
      return [to[0] + dx * c - dy * s, to[1] + dx * s + dy * c];
    });
  }
  // split a placed head into the skull / muzzle / ear-throat segments
  function headSegs(h, neckFrom) {
    return [neckFrom.concat(h.slice(0, 6)), h.slice(5, 11), h.slice(10)];
  }

  // Lying down like a sphinx: chest up, head up, front legs forward, hind leg folded under the haunch.
  var NECK = [[196,228],[170,208],[148,180],[134,158]];
  var hl = placeHead(0, [81,131], [89,241]);
  var hlS = headSegs(hl, NECK);
  var LIE_BODY = [
    /* chest       */ [[89,241],[96,262],[102,282],[108,296],[112,302]],
    /* front legs  */ [[112,302],[90,306],[62,310],[40,312],[28,316],[24,324],[30,330],[40,331]],
                      [[40,331],[24,334],[12,339],[12,347],[24,351],[60,351],[100,351],[140,350],[166,344]],
    /* belly       */ [[166,344],[196,338],[224,328],[246,312]],
    /* folded hind */ [[246,312],[262,300],[280,302],[292,316],[294,330],[286,338],[286,347],[300,351],[340,351],[366,350]],
    /* thigh back  */ [[366,350],[388,342],[402,326],[406,306]]
  ];
  var LIE = [
    /* tail front  */ [[366,125],[352,122],[350,128],[365,149],[372,166],[374,182],[372,204],[361,229],[352,237],[342,240]],
    /* back        */ [[342,240],[320,234],[290,234],[250,236],[220,234],[196,228]],
    hlS[0], hlS[1], hlS[2]
  ].concat(LIE_BODY, [
    /* rump, tail  */ [[406,306],[404,282],[394,262],[376,249],[393,213],[396,180],[387,151],[366,125]]
  ]);

  // Asleep: same pose, head bowed forward, tail lowered and resting out behind.
  var hs = placeHead(-20, [81,131], [89,241]);
  var hsS = headSegs(hs, [[196,228],[170,212],[146,188],[128,170]]);
  var SLEEP = [
    /* tail front  */ [[452,336],[440,328],[426,314],[412,298],[400,282],[390,266],[378,254],[362,244],[342,240]],
    /* back        */ [[342,240],[320,236],[290,237],[250,239],[220,236],[196,228]],
    hsS[0], hsS[1], hsS[2]
  ].concat(LIE_BODY, [
    /* rump, tail  */ [[406,306],[405,296],[404,288],[408,298],[422,316],[436,332],[446,342],[454,342],[452,336]]
  ]);

  var N = 360;     // samples around the outline
  var TERMS = 90;  // Fourier terms kept (the homepage trace keeps 60 of 180)

  function segLen(seg) {
    var L = 0;
    for (var i = 1; i < seg.length; i++) L += Math.hypot(seg[i][0] - seg[i-1][0], seg[i][1] - seg[i-1][1]);
    return L;
  }
  // `count` points evenly spaced along the polyline, excluding its end point.
  function sampleSeg(seg, count) {
    var L = segLen(seg), out = [], j = 1, acc = 0;
    for (var n = 0; n < count; n++) {
      var target = n * L / count;
      while (j < seg.length - 1 && acc + Math.hypot(seg[j][0] - seg[j-1][0], seg[j][1] - seg[j-1][1]) < target) {
        acc += Math.hypot(seg[j][0] - seg[j-1][0], seg[j][1] - seg[j-1][1]); j++;
      }
      var a = seg[j-1], b = seg[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      var t = l ? Math.min(1, (target - acc) / l) : 0;
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
    return out;
  }

  // Samples per segment are shared between poses (based on the average length) so they line up.
  var counts = (function () {
    var lens = STAND.map(function (s, i) { return (segLen(s) + segLen(LIE[i])) / 2; });
    var total = lens.reduce(function (a, b) { return a + b; }, 0), used = 0;
    var c = lens.map(function (l) { var k = Math.max(4, Math.round(l / total * N)); used += k; return k; });
    c[0] += N - used;
    return c;
  })();

  function sample(pose) {
    var pts = [];
    pose.forEach(function (seg, i) { pts = pts.concat(sampleSeg(seg, counts[i])); });
    return pts;
  }

  // Low-pass the outline through its DFT, like the epicycle trace does.
  function smooth(pts) {
    var n = pts.length, X = [];
    for (var k = 0; k < n; k++) {
      var re = 0, im = 0;
      for (var m = 0; m < n; m++) {
        var phi = 2 * Math.PI * k * m / n;
        re += pts[m][0] * Math.cos(phi) + pts[m][1] * Math.sin(phi);
        im += -pts[m][0] * Math.sin(phi) + pts[m][1] * Math.cos(phi);
      }
      X.push({ re: re / n, im: im / n, freq: k <= n / 2 ? k : k - n, amp: Math.hypot(re, im) / n });
    }
    X.sort(function (a, b) { return b.amp - a.amp; });
    X = X.slice(0, TERMS);
    var out = [];
    for (var m2 = 0; m2 < n; m2++) {
      var t = 2 * Math.PI * m2 / n, x = 0, y = 0;
      X.forEach(function (f) {
        var c = Math.cos(f.freq * t), s = Math.sin(f.freq * t);
        x += f.re * c - f.im * s;
        y += f.re * s + f.im * c;
      });
      out.push([x, y]);
    }
    return out;
  }

  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  var STAND_PTS = smooth(sample(STAND));
  var LIE_PTS = smooth(sample(LIE));
  var SLEEP_PTS = smooth(sample(SLEEP));

  // Rising order: the front of the dog gets up before the back (by standing x position).
  var DELAY = STAND_PTS.map(function (p) { return Math.min(1, Math.max(0, (p[0] - 20) / 380)); });

  var BALL_R = 26;
  var BALL_STAND = 76, BALL_LIE = -24, BALL_Y = 351 - BALL_R;

  function seg(p, a, b) { return ease(Math.min(1, Math.max(0, (p - a) / (b - a)))); }

  /* p: 0 = asleep (dark) … 1 = standing with a paw on the ball (light).
     0–.32 lifts its head · .3–1 gets up, front first · .5–.95 ball rolls in under the paw. */
  // Tail: points of the standing tail, weighted 0 at the base → 1 a little way up, for wagging.
  var seg11 = N - counts[11], TAIL_PIVOT = [343, 134];
  var TAIL_W = STAND_PTS.map(function (q, i) {
    var inTail = i < counts[0] || (i >= seg11 && q[0] > 320 && q[1] < 140);
    return inTail ? Math.min(1, Math.max(0, (138 - q[1]) / 35)) : 0;
  });
  // Ear: the lobe in the ear/throat segment, weighted as a bump, for a sleepy twitch.
  var earStart = counts[0] + counts[1] + counts[2] + counts[3];
  var EAR_W = STAND_PTS.map(function (q, i) {
    var u = (i - earStart) / counts[4];
    return u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0;
  });

  /* wag: tail angle in degrees (only shows when standing) · twitch: 0–1 ear flick (only when asleep) */
  function frame(p, breath, wag, twitch) {
    var standing = seg(p, .9, 1), asleep = 1 - seg(p, 0, .12);
    var wa = (wag || 0) * standing * Math.PI / 180, wc = Math.cos(wa), ws = Math.sin(wa);
    var tw = (twitch || 0) * asleep;
    var lift = seg(p, 0, .32), pts = [], x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (var i = 0; i < N; i++) {
      var s = SLEEP_PTS[i], l = LIE_PTS[i], st = STAND_PTS[i];
      var x = s[0] + (l[0] - s[0]) * lift, y = s[1] + (l[1] - s[1]) * lift;
      var dl = DELAY[i] * .22, r = seg(p, .3 + dl, .78 + dl);
      x += (st[0] - x) * r; y += (st[1] - y) * r;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      if (breath && i >= counts[0] && i < counts[0] + counts[1]) y -= breath; // back rises and falls
      if (wa && TAIL_W[i]) {
        var dx = x - TAIL_PIVOT[0], dy = y - TAIL_PIVOT[1], w = TAIL_W[i];
        x += (TAIL_PIVOT[0] + dx * wc - dy * ws - x) * w;
        y += (TAIL_PIVOT[1] + dx * ws + dy * wc - y) * w;
      }
      if (tw && EAR_W[i]) { x -= 12 * tw * EAR_W[i]; y -= 16 * tw * EAR_W[i]; }
      pts.push([x, y]);
    }
    var roll = seg(p, .5, .95), bx = BALL_LIE + (BALL_STAND - BALL_LIE) * roll;
    var d = "M" + pts.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join("L") + "Z";
    x0 = Math.min(x0, bx - BALL_R); x1 = Math.max(x1, bx + BALL_R);
    return {
      d: d,
      ball: { x: bx, y: BALL_Y, r: BALL_R, angle: (bx - BALL_LIE) / BALL_R * 180 / Math.PI },
      box: [x0, y0, x1 - x0, y1 - y0]   // bounds, ignoring breathing so the button doesn't pulse
    };
  }

  /* ---------- the toggle button ----------
     Each page sets data-theme on <html> before first paint (inline script in <head>) and keys its
     colours off it; this script adds the floating button, animates Potts, and remembers the choice. */

  var CSS = [
    ".theme-toggle{position:fixed;right:1.25rem;bottom:1.25rem;z-index:10;appearance:none;-webkit-appearance:none;",
    "display:grid;place-items:center;padding:.45rem .65rem;margin:0;border:1px solid var(--rule);border-radius:999px;",
    "background:var(--bg);background:color-mix(in srgb,var(--bg) 82%,transparent);",
    "-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);color:var(--muted);cursor:pointer;line-height:0;",
    "transition:color .15s ease,border-color .15s ease,background-color .25s ease}",
    ".theme-toggle:hover{color:var(--fg);border-color:var(--muted)}",
    ".theme-toggle:focus-visible{outline:1px solid var(--fg);outline-offset:3px}",
    ".theme-toggle svg{display:block;overflow:visible}",
    "@media (max-width:560px){.theme-toggle{right:.9rem;bottom:.9rem}}"
  ].join("");

  var MARKUP =
    '<svg fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' +
      '<path vector-effect="non-scaling-stroke"/>' +
      '<g><circle vector-effect="non-scaling-stroke"/><path vector-effect="non-scaling-stroke"/></g>' +
    "</svg>";

  var WAKE_MS = 2800, SLEEP_MS = 2200;    // getting up / lying down
  var WAG_MS = 1000, TWITCH_MS = 650;     // hover reactions
  var SCALE = .1;                         // px per drawing unit: the button grows and shrinks with his pose

  function saved() { try { return localStorage.getItem("theme"); } catch (e) { return null; } }
  function save(t) { try { localStorage.setItem("theme", t); } catch (e) {} }

  function init() {
    var root = document.documentElement;
    if (!root.dataset.theme) {
      root.dataset.theme = saved() || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    }

    var style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    var btn = document.createElement("button");
    btn.className = "theme-toggle";
    btn.type = "button";
    btn.setAttribute("aria-label", "Toggle dark mode");
    btn.innerHTML = MARKUP;
    document.body.appendChild(btn);

    var svg = btn.firstChild, body = svg.firstChild, ball = svg.lastChild;
    var ballCircle = ball.firstChild, ballSeam = ball.lastChild;
    var reduce = matchMedia("(prefers-reduced-motion: reduce)");

    var p = root.dataset.theme === "dark" ? 0 : 1, target = p, last = null, running = false;
    var wagAt = -1e9, twitchAt = -1e9;

    // hover: a few tail wags when he's up, a sleepy ear flick when he's down
    function wagAngle(now) {
      var u = (now - wagAt) / WAG_MS;
      return u > 0 && u < 1 ? 18 * Math.sin(6 * Math.PI * u) * Math.sin(Math.PI * u) : 0;
    }
    function twitchAmount(now) {
      var u = (now - twitchAt) / TWITCH_MS;
      return u > 0 && u < 1 ? Math.max(0, Math.sin(4 * Math.PI * u)) * (1 - u) : 0;
    }
    function wiggling(now) { return now - wagAt < WAG_MS || now - twitchAt < TWITCH_MS; }

    function render(now) {
      var breath = p === 0 && !reduce.matches ? 3 * (1 - Math.cos(now / 700)) : 0; // asleep: slow breathing
      var f = frame(p, breath, wagAngle(now), twitchAmount(now)), b = f.box, pad = 8, r = f.ball.r;
      svg.setAttribute("viewBox", (b[0] - pad) + " " + (b[1] - pad) + " " + (b[2] + 2 * pad) + " " + (b[3] + 2 * pad));
      svg.style.width = ((b[2] + 2 * pad) * SCALE).toFixed(2) + "px";
      svg.style.height = ((b[3] + 2 * pad) * SCALE).toFixed(2) + "px";
      body.setAttribute("d", f.d);
      ballCircle.setAttribute("r", r);
      ballSeam.setAttribute("d", "M" + -r + ",0Q0," + (-r * .4) + " " + r + ",0");
      ball.setAttribute("transform", "translate(" + f.ball.x.toFixed(1) + " " + f.ball.y + ") rotate(" + f.ball.angle.toFixed(1) + ")");
    }

    function tick(now) {
      if (last === null) last = now;
      var dt = now - last; last = now;
      if (p !== target) {
        var step = dt / (target > p ? WAKE_MS : SLEEP_MS);
        p = target > p ? Math.min(target, p + step) : Math.max(target, p - step);
      }
      render(now);
      // keep going while moving, wiggling or asleep (breathing); stop once he's standing still
      if (p !== target || p === 0 || wiggling(now)) requestAnimationFrame(tick);
      else { running = false; last = null; }
    }
    function start() {
      if (reduce.matches) { p = target; render(0); return; }
      if (!running) { running = true; requestAnimationFrame(tick); }
    }

    function label() {
      var dark = root.dataset.theme === "dark";
      btn.title = dark ? "Wake Potts up" : "Let Potts sleep";
      btn.setAttribute("aria-pressed", String(dark));
    }

    function setTheme(next, remember) {
      root.dataset.theme = next;
      if (remember) save(next);
      target = next === "dark" ? 0 : 1;
      label();
      start();
      document.dispatchEvent(new Event("themechange"));
    }

    label();
    render(0);
    start();

    btn.addEventListener("click", function () {
      setTheme(root.dataset.theme === "dark" ? "light" : "dark", true);
    });

    btn.addEventListener("pointerenter", function (e) {
      if (reduce.matches || e.pointerType !== "mouse" || p !== target) return; // hover only, not mid-animation
      var now = performance.now();
      if (wiggling(now)) return;
      if (p === 1) wagAt = now; else twitchAt = now;
      start();
    });

    // until someone picks a theme, follow the system setting as it changes
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function (e) {
      if (!saved()) setTheme(e.matches ? "dark" : "light", false);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
