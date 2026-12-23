const handArt = `<div class="scanner"><svg viewBox="0 0 320 230">
<defs><radialGradient id="a"><stop stop-color="#f0c294" stop-opacity=".24"/><stop offset="1" stop-color="#f0c294" stop-opacity="0"/></radialGradient></defs>
<circle fill="url(#a)" cx="160" cy="122" r="101"/>
<g fill="none" stroke="#dac6a5" stroke-linecap="round" stroke-linejoin="round">
<path stroke-width="4.5" d="M90 74V50H114M206 50H230V74M90 191V215H114M206 215H230V191"/>
<path stroke-width="1.8" d="M135 208L133 182Q116 158 111 139Q103 128 105 117L102 108Q103 100 110 105Q116 109 122 131Q128 144 132 131Q136 120 136 101L137 65Q138 56 145 60Q148 62 148 72L149 110Q152 119 155 108L162 59Q164 50 171 55Q174 56 172 71L168 111Q168 116 171 113L183 65Q187 58 193 64Q195 67 192 76L182 120Q182 127 186 122L200 87Q205 80 210 86Q211 88 209 95L195 136Q193 158 181 181L179 208"/>
<path stroke-dasharray="2 2" d="M136 192Q158 202 178 192M137 77L147 78M161 72L171 74M181 74L192 77M197 96L206 99M105 118L114 122"/>
<g stroke-width="1.6"><path pathLength="1" class="draw" stroke="#ff968e" d="M149 120Q163 140 189 146"/><path pathLength="1" class="draw" style="animation-delay:.65s" stroke="#cfa4ee" d="M138 131Q161 143 154 182"/><path pathLength="1" class="draw" style="animation-delay:1.3s" stroke="#fdd57d" d="M138 131Q161 152 183 159"/></g></g>
${["Children","Career","Marriage","Big change","Money"].map((v, i) => '<g transform="translate(' + [160, 61, 265, 54, 257][i] + " " + [28, 104, 104, 167, 167][i] + ')"><rect x="-45" y="-14" width="90" height="28" rx="14" fill="#372634"/><text fill="white" font-size="12" text-anchor="middle" y="4">' + v + "</text></g>").join("")}</svg><div class="beam"></div></div>`;
let detector;
function camera(box) {
  photo = null;
  box.innerHTML =
    title("Take a photo of your left palm") +
    handArt +
    '<div style="font-size:12px;margin:12px auto;width:90%">These readings are for entertainment purposes only and should not be taken as 100% accurate</div><p class="small" id="notice" style="margin:auto 0">Your palm photo is processed privately on this device. It is never uploaded.</p>' +
    cont("document.getElementById('cam').click()", "Take a photo") +
    link("Upload palm photo", "guide()") +
    '<input hidden type="file" id="cam" capture="environment" accept="image/*"><input hidden type="file" id="file" accept="image/*">';
  box.querySelector("h2").style.cssText = "font-size:26px;margin-top:32px";
  for (let input of box.querySelectorAll("input"))
    input.onchange = async () => {
      let f = input.files[0];
      if (!f) return;
      input.value = "";
      let notice = $("#notice");
      box.querySelectorAll("button").forEach((b) => (b.disabled = true));
      notice.textContent = "Locating your palm…";
      try {
        let image = await createImageBitmap(f),
          c = document.createElement("canvas"),
          scale = Math.min(1, 1440 / Math.max(image.width, image.height));
        c.width = Math.round(image.width * scale);
        c.height = Math.round(image.height * scale);
        let ctx = c.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(image, 0, 0, c.width, c.height);
        image.close();
        detector ??= initHand();
        let model = await detector;
        if (!notice.isConnected) return;
        let hand = model.detect(c).landmarks[0];
        if (!hand) {
          notice.textContent =
            "No palm found. Show the full hand, including the wrist, in even light.";
          return;
        }
        let pts = hand.map((p) => [p.x * c.width, p.y * c.height]),
          distance = (i, j) => Math.hypot(...sub(pts[i], pts[j]));
        if (distance(5, 17) < 65 || distance(12, 0) < distance(9, 0) * 1.3) {
          notice.textContent = "Please move closer and spread your fingers.";
          return;
        }
        photo = { canvas: c, curves: findCreases(ctx, pts), pts };
        render(12);
      } catch (e) {
        console.error(e);
        detector = null;
        notice.textContent =
          "Could not read the image. Try a JPEG or PNG in a current version of Chrome.";
      } finally {
        box.querySelectorAll("button").forEach((b) => (b.disabled = false));
      }
    };
}
async function initHand() {
  let { HandLandmarker } = await import("./vision_bundle.mjs");
  return HandLandmarker.createFromOptions(
    {
      wasmLoaderPath: "./vision_wasm_internal.js",
      wasmBinaryPath: "./vision_wasm_internal.wasm",
    },
    {
      baseOptions: { modelAssetPath: "./hand.task" },
      runningMode: "IMAGE",
      numHands: 1,
      minHandDetectionConfidence: 0.45,
    },
  );
}
const sub = (a, b) => a.map((v, i) => v - b[i]),
  mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t),
  len = (a) => Math.hypot(...a);
function findCreases(ctx, points) {
  const { width: w, height: h } = ctx.canvas,
    data = ctx.getImageData(0, 0, w, h).data;
  const left = points[5],
    right = points[17],
    axis = sub(right, left),
    down = sub(points[0], mix(left, right, 0.5)),
    W = len(axis);
  function map([x, y]) {
    return left.map((v, i) => v + x * axis[i] + y * down[i]);
  }
  function gray([x, y]) {
    let j =
      4 *
      (Math.max(0, Math.min(w - 1, Math.round(x))) +
        w * Math.max(0, Math.min(h - 1, Math.round(y))));
    return data[j] * 0.25 + data[j + 1] * 0.6 + data[j + 2] * 0.15;
  }
  const priors = [
    [
      [0.31, 0.12],
      [0.57, 0.26],
      [0.86, 0.36],
      [1.14, 0.29],
    ],
    [
      [-0.18, 0.37],
      [0.18, 0.29],
      [0.64, 0.42],
      [0.94, 0.57],
    ],
    [
      [0.03, 0.32],
      [0.41, 0.4],
      [0.59, 0.66],
      [0.51, 0.94],
    ],
    [
      [0.57, 0.33],
      [0.56, 0.41],
      [0.62, 0.49],
      [0.67, 0.54],
    ],
  ];
  // Minimize a path cost across a strip normal to each anatomical prior.
  return priors.map((prior, index) => {
    let knots = prior.map(map),
      N = 76,
      R = 18,
      u = W * 0.006,
      positions = [],
      scores = [],
      back = [];
    function bez(t) {
      let q = knots;
      while (q.length > 1) q = q.slice(1).map((v, i) => mix(q[i], v, t));
      return q[0];
    }
    for (let i = 0; i <= N; i++) {
      let t = i / N,
        p = bez(t),
        [x, y] = sub(bez(t + 0.01), bez(t - 0.01)),
        k = u / Math.hypot(x, y),
        at = (d) => [p[0] - y * k * d, p[1] + x * k * d];
      let band = range(2 * R + 9).map((j) => gray(at(j - R - 4)));
      positions[i] = [];
      scores[i] = [];
      back[i] = [];
      for (let j = 0; j <= 2 * R; j++) {
        let d = j - R,
          a = j + 4,
          contrast = Math.min(
            28,
            (band[a - 3] + band[a + 3] + band[a - 2] + band[a + 2]) / 4 -
              (band[a] * 2 + band[a - 1] + band[a + 1]) / 4,
          );
        positions[i][j] = at(d);
        let best = i ? Infinity : 0;
        if (i)
          for (let l = Math.max(0, j - 3); l <= Math.min(2 * R, j + 3); l++) {
            let cost = scores[i - 1][l] + 1.45 * (j - l) ** 2;
            if (cost < best) {
              best = cost;
              back[i][j] = l;
            }
          }
        scores[i][j] =
          best + (index === 3 ? 0.18 : 0.068) * d * d - Math.max(-4, contrast);
      }
    }
    let j = scores[N].indexOf(Math.min(...scores[N])),
      line = [];
    for (let i = N; i >= 0; i--) {
      line[i] = positions[i][j];
      j = back[i][j];
    }
    for (let n = 0; n < 10; n++)
      line = line.map((v, i) =>
        i && i < N ? mix(v, mix(line[i - 1], line[i + 1], 0.5), 0.65) : v,
      );
    return line.filter((_, i) => i % 4 === 0);
  });
}
const lineColors = ["#ff777f", "#ffcf69", "#21f8da", "#c49aff"],
  names = ["Heart", "Head", "Life", "Fate"];
function smooth(line) {
  let d = "M" + line[0];
  for (let i = 1; i < line.length - 1; i++)
    d += " Q" + line[i] + " " + mix(line[i], line[i + 1], 0.5);
  return d + " L" + line.at(-1);
}
function showPhoto(box) {
  let { canvas, curves, pts } = photo,
    w = canvas.width,
    h = canvas.height,
    unit = len(sub(pts[5], pts[17])) * 0.013;
  box.innerHTML =
    title("Your palm reading") +
    '<div class="photo"><svg viewBox="0 0 ' +
    w +
    " " +
    h +
    '"></svg><div class="beam"></div></div><div class="row" style="margin:15px 0">' +
    names
      .map((v, i) => '<b style="color:' + lineColors[i] + '">' + v + "</b>")
      .join("") +
    "</div><small>Estimated lines • Tap Adjust to refine the curves.</small>" +
    link("Adjust lines", "void 0") +
    footer();
  $(".photo").prepend(canvas);
  let svg = $(".photo svg"),
    btn = $(".link"),
    editing = false,
    drag;
  function paint(anim = false) {
    svg.innerHTML =
      curves
        .map(
          (line, i) =>
            '<path d="' +
            smooth(line) +
            '" pathLength="1" stroke="' +
            lineColors[i] +
            '" stroke-width="' +
            unit +
            '" stroke-linecap="round" fill="none" style="filter:drop-shadow(0 0 2px #1224);animation-delay:' +
            i * 0.95 +
            's" class="' +
            (anim ? "draw" : "") +
            '"/>',
        )
        .join("") +
      (editing
        ? curves
            .flatMap((line, i) =>
              [0, 6, 12, 19].map(
                (j) =>
                  '<circle data-i="' +
                  i +
                  '" data-j="' +
                  j +
                  '" cx="' +
                  line[j][0] +
                  '" cy="' +
                  line[j][1] +
                  '" r="' +
                  unit * 3.1 +
                  '" fill="' +
                  lineColors[i] +
                  '" stroke="white" stroke-width="' +
                  unit * 0.5 +
                  '"/>',
              ),
            )
            .join("")
        : "");
  }
  paint(true);
  btn.onclick = () => {
    editing = !editing;
    btn.textContent = editing ? "Done" : "Adjust lines";
    $(".beam")?.remove();
    paint();
  };
  svg.onpointerdown = (e) => {
    if (!e.target.dataset.i) return;
    let { i, j } = e.target.dataset;
    drag = { i, j, line: curves[i].slice() };
    svg.setPointerCapture(e.pointerId);
  };
  svg.onpointermove = (e) => {
    if (!drag) return;
    let { i, j, line } = drag,
      p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
        svg.getScreenCTM().inverse(),
      ),
      delta = sub([p.x, p.y], line[j]);
    curves[i] = line.map((a, b) =>
      a.map((v, k) =>
        Math.min(
          k ? h : w,
          Math.max(0, v + delta[k] * Math.exp(-((b - j) ** 2) / 14)),
        ),
      ),
    );
    paint();
  };
  svg.onlostpointercapture = svg.onpointerup = () => (drag = null);
}
function report(box) {
  let lines = photo.curves
    .map((a, i) => {
      let ratio =
        a.reduce((sum, v, j) => sum + (j ? len(sub(v, a[j - 1])) : 0), 0) /
        len(sub(a[0], a.at(-1)));
      return (
        '<details open><summary style="color:' +
        lineColors[i] +
        '">' +
        names[i] +
        " line</summary><p>" +
        (ratio > 1.045
          ? [
              "Your heart line arcs across the palm. In palmistry this suggests open affection.",
              "A curved head line is associated with imagination and intuitive decisions.",
              "A broad life arc is traditionally associated with curiosity and exploration.",
              "A winding fate line is associated with changes of direction.",
            ][i]
          : [
              "A straighter heart line is associated with expressing affection through actions.",
              "A direct head line suggests a practical way of solving problems.",
              "A gentle life arc is associated with steady routines.",
              "A direct fate line is associated with a consistent sense of purpose.",
            ][i]) +
        "</p></details>"
      );
    })
    .join("");
  box.innerHTML =
    title(
      "Your personal report",
      signs[chart.trio[1]] + " • " + s.goals.join(" · "),
    ) +
    trio() +
    lines +
    '<p class="small">For entertainment only. Nothing has been saved or sent.</p>' +
    cont("reset()", "Start again");
}
function guide() {
  let d = $("dialog");
  d.innerHTML =
    handArt +
    title(
      "Choose a left-hand photo",
      "For a clearer scan, use a well-lit photo of your open left hand.",
    ) +
    cont(
      "this.closest('dialog').close();document.getElementById('file').click()",
      "Got It",
    );
  d.showModal();
}
function mountPhoto(el, live) {
  const { canvas: c, curves, pts } = photo,
    w = c.width,
    h = c.height,
    scale = Math.max(w / 392, h / 460),
    stroke = scale * 4;
  const start = [0.32, 0.57, 0.45, 0.82];
  el.innerHTML =
    '<svg viewBox="0 0 ' +
    w +
    " " +
    h +
    '" preserveAspectRatio="xMidYMin slice">' +
    (live
      ? [8, 12, 16, 20, 4]
          .map(
            (i, j) =>
              '<circle cx="' +
              pts[i][0] +
              '" cy="' +
              pts[i][1] +
              '" r="' +
              stroke +
              '" fill="white" style="animation:enter .35s ' +
              (0.85 + j * 0.38) +
              's both"/>',
          )
          .join("")
      : "") +
    curves
      .map(
        (line, i) =>
          '<g fill="none" stroke="' +
          lineColors[i] +
          '" stroke-width="' +
          stroke +
          '" stroke-linecap="round">' +
          (live
            ? '<path class="dots" stroke-dasharray=".001 .102" pathLength="1" d="' +
              smooth(line) +
              '"/>'
            : "") +
          '<path class="solid" pathLength="1" d="' +
          smooth(line) +
          '"/></g>',
      )
      .join("") +
    "</svg>" +
    (live ? '<div class="laser"></div>' : "");
  el.prepend(c);
  return (fraction) =>
    el.querySelectorAll(".solid").forEach((path, i) => {
      let t = Math.max(0, Math.min(1, (fraction - start[i]) / 0.16));
      path.style.strokeDasharray = 1;
      path.style.strokeDashoffset = 1 - t;
      let dots = path.previousElementSibling;
      if (dots)
        dots.style.opacity =
          Math.min(1, Math.max(0, (fraction - start[i] + 0.095) * 12)) *
          (1 - t) *
          0.78;
    });
}
function scanPalm() {
  main.innerHTML =
    '<div class="scanCard"><div class="scanFrame"></div><h2>Scanning</h2><div class="meter"><div></div></div><p></p></div>';
  let tick = mountPhoto($(".scanFrame"), true),
    st = performance.now(),
    duration = 14500,
    prev = -1;
  const phases = [
    "Analyzing your palm shape…",
    "Scanning your fingers…",
    "Identifying lines, mounts and plains…",
    "Generating your palm reading result…",
  ];
  function frame() {
    if (step !== 12) return;
    let progress = Math.min(1, (performance.now() - st) / duration);
    tick(progress);
    let id = Math.min(3, Math.floor(progress * 4));
    if (id !== prev) {
      $(".scanCard p").textContent = phases[id];
      $(".scanCard p").animate(
        [
          { opacity: 0, transform: "translateY(12px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 420 },
      );
      prev = id;
    }
    $(".meter div").style.width = progress * 100 + "%";
    if (progress > 0.1)
      $(".scanCard h2").textContent = Math.floor(progress * 100) + "%";
    if (progress < 1) requestAnimationFrame(frame);
    else later(next, 900);
  }
  frame();
}
function gate() {
  main.innerHTML =
    '<div class="teaser">' +
    title("Your palm reading report is ready") +
    '<div class="overview"><h2>OVERVIEW</h2><div class="metrics"><div class="scanFrame"></div><div>' +
    ["Love", "Health", "Wisdom", "Career"]
      .map(
        (v, i) =>
          "<div>" +
          v +
          '<b style="float:right">' +
          [95, 90, 81, 91][i] +
          '%</b><div class="metric"><div style="width:' +
          [95, 90, 81, 91][i] +
          "%;background:" +
          lineColors[[0, 2, 1, 3][i]] +
          '"></div></div></div>',
      )
      .join("") +
    '</div></div><p>Your Heart Line suggests that you express your feelings openly.</p><p>Your Life Line curves around the base of your thumb.</p><p>Your Head Line reflects a direct way of thinking.</p><p>Your Fate Line points to changes in your career.</p></div></div><div class="emailSheet">' +
    title("Sign up to understand yourself better with Vespera") +
    '<input type="email" placeholder="Enter your email" autocomplete="off" required><small>Demo only. No account is created. Your email stays on this device and is discarded when you continue.</small>' +
    cont("next()") +
    link("Preview without email", "next()") +
    "</div>";
  mountPhoto($(".scanFrame"), false)(1);
  $(".primary").disabled = true;
  $("input").oninput = (e) =>
    ($(".primary").disabled = !e.target.validity.valid);
}
