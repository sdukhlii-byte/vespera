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
  const {width:w,height:h}=ctx.canvas,data=ctx.getImageData(0,0,w,h).data
  const left=points[5],right=points[17],axis=sub(right,left),down=sub(points[0],mix(left,right,.5)),W=len(axis)
  const map=([x,y])=>left.map((v,i)=>v+x*axis[i]+y*down[i])
  const luminance=(i)=>data[4*i]*.25+data[4*i+1]*.6+data[4*i+2]*.15
  function sample(x,y){
    x=Math.min(w-1.001,Math.max(0,x)); y=Math.min(h-1.001,Math.max(0,y))
    const j=Math.floor(y)*w+Math.floor(x),u=x%1,v=y%1
    return (luminance(j)*(1-u)+luminance(j+1)*u)*(1-v)+(luminance(j+w)*(1-u)+luminance(j+w+1)*u)*v
  }
  // Coordinates use the index-to-pinky axis and the wrist, never the screen.
  const guides=[
   [[.24,.045],[.5,.15],[.86,.19],[1.105,.14]],
   [[-.125,.226],[.21,.16],[.60,.305],[.92,.49]],
   [[-.08,.235],[.35,.20],[.68,.64],[.36,.91]],
   [[.565,.32],[.56,.405],[.58,.5],[.595,.612]]
  ]
  return guides.map((guide,index)=>{
    const knots=guide.map(map),N=76,R=index===3?14:28,unit=W*.0048, count=2*R+1
    const curve=t=>{let q=knots;while(q.length>1)q=q.slice(1).map((v,i)=>mix(q[i],v,t));return q[0]}
    const grid=[],evidence=[],parent=[]
    let previous=new Float64Array(count)
    for(let i=0;i<=N;i++){
      const t=i/N,p=curve(t),[dx,dy]=sub(curve(t+.008),curve(t-.008)),k=unit/Math.hypot(dx,dy)
      const at=d=>[p[0]-dy*k*d,p[1]+dx*k*d]
      // Test both shoulders at several distances. An edge alone is not a crease.
      const strip=range(count+20).map(j=>{
        const [x,y]=at(j-R-10)
        return (2*sample(x,y)+sample(x+dx*k*1.6,y+dy*k*1.6)+sample(x-dx*k*1.6,y-dy*k*1.6))/4
      })
      const score=new Float64Array(count)
      grid.push([]);evidence.push([]);parent.push([])
      for(let j=0;j<count;j++){
        const d=j-R,a=j+10
        const base=(strip[a-1]+2*strip[a]+strip[a+1])/4
        const ridge=r=>{
          const l=(strip[a-r]+strip[a-r-1])/2-base, b=(strip[a+r]+strip[a+r+1])/2-base
          return Math.min(l,b)*.72+(l+b)*.14
        }
        let strength=Math.max(0,Math.min(15,Math.max(ridge(2),ridge(4)*.93,ridge(7)*.68)))
        evidence[i][j]=strength
        grid[i][j]=at(d)
        let cost=Infinity
        for(let l=Math.max(0,j-3);l<=Math.min(count-1,j+3);l++){
           let candidate=previous[l]+1.32*(j-l)**2
           if(candidate<cost){cost=candidate;parent[i][j]=l}
        }
        score[j]=cost+(index===3?.023:.0075)*d*d-1.4*strength
      }
      previous=score
    }
    let j=previous.indexOf(Math.min(...previous)),line=[],quality=0
    for(let i=N;i>=0;i--){quality+=Math.min(1,evidence[i][j]/5);line[i]=grid[i][j];j=parent[i][j]}
    for(let pass=0;pass<22;pass++)line=line.map((v,i)=>i&&i<N?mix(v,mix(line[i-1],line[i+1],.5),.72):v)
    const result=line.filter((_,i)=>!(i%4))
    result.weak=quality/(N+1)<.27
    return result
  })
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
                  Math.max(unit*3.1,10*w/svg.getBoundingClientRect().width) +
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
    curves[i].adjusted=true;paint();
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
        (a.weak ? "This trace is too faint for a confident reading. You can refine it on your palm map." : ratio > 1.045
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
    '<p class="small">Symbolic readings for reflection and entertainment.</p>' +
    '<div id="save"></div>'+link("Start again","reset()");
  addAccess($('#save'));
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
    stroke = Math.max(scale * 1.65, Math.min(scale * 2.8, len(sub(pts[5],pts[17]))*.012));
  const start = [0.32, 0.57, 0.45, 0.82];
  el.innerHTML =
    '<svg viewBox="0 0 ' +
    w +
    " " +
    h +
    '" preserveAspectRatio="xMidYMid meet">' +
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
  el.querySelectorAll('.solid').forEach((path,i)=>{if(curves[i].weak) path.setAttribute('opacity','.62')})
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
function gate(){
 main.innerHTML=`<div class="teaser">${title("Your palm map is ready")}<div class="overview"><div class="metrics"><div class="scanFrame"></div><div>${statsHTML()}</div></div></div></div><div class="emailSheet">
 ${title("Your reading email")}
 <input type="email" placeholder="Email address" aria-label="Reading email" autocomplete="email" maxlength="96">
 <small>Continue to save your email with Vespera in Brevo and add it to your PDF cover. Use the same email at checkout so we can match your purchase. No marketing emails. <a href="/privacy.html" target="_blank" rel="noopener">Privacy</a></small>
 ${cont("saveReadingEmail()")}
 <small role="status"></small>
 ${link("Continue without email","s.email='';next()")}
 </div>`
 mountPhoto($(".scanFrame"),false)(1)
 $(".primary").disabled=true
 $("input").oninput=e=>$(".primary").disabled=!e.target.value.trim()||!e.target.validity.valid
}
async function saveReadingEmail(){
 const form=$('.emailSheet'),input=form.querySelector('input'),btn=form.querySelector('.primary')
 const email=input.value.trim()
 if(!email||!input.validity.valid||btn.disabled)return
 btn.disabled=input.disabled=true
 try{
  const r=await fetch('/api/reading-email',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,save:true}),signal:AbortSignal.timeout(6000)})
  if(!r.ok)throw Error()
  if(!form.isConnected)return
  s.email=email
  next()
 }catch{
  btn.disabled=input.disabled=false
  form.querySelector('[role=status]').textContent='Could not save your email. Please retry or continue without one.'
 }
}
