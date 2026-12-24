// Orthographic lighting on a unit sphere. Share one raster across screens.
let surface;
function sphere() {
  if (surface) return surface;
  let c = document.createElement("canvas"),
    N = 400;
  c.width = c.height = N;
  let ctx = c.getContext("2d"),
    buf = ctx.createImageData(N, N),
    p = buf.data,
    seed = 3105;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  let table = Float32Array.from({ length: 65536 }, rand);
  function noise(x, y) {
    let a = Math.floor(x),
      b = Math.floor(y),
      u = x - a,
      v = y - b,
      k = (a + 256 * b) & 65535;
    u *= u * (3 - 2 * u);
    v *= v * (3 - 2 * v);
    return (
      (table[k] * (1 - u) + table[(k + 1) & 65535] * u) * (1 - v) +
      (table[(k + 256) & 65535] * (1 - u) + table[(k + 257) & 65535] * u) * v
    );
  }
  const ramp = [
    [23, 12, 30],
    [48, 25, 48],
    [99, 53, 78],
    [165, 92, 107],
    [220, 147, 135],
    [254, 201, 158],
    [255, 238, 202],
  ];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      let x = ((i + 0.5) * 2) / N - 1,
        y = ((j + 0.5) * 2) / N - 1,
        r = x * x + y * y;
      if (r > 1) continue;
      let z = Math.sqrt(1 - r),
        k = (j * N + i) * 4,
        a = x * 0.92 - y * 0.38,
        b = y * 0.92 + x * 0.38 + z * 0.21;
      let w =
        b * 6 +
        noise(a * 2, b * 4) * 0.43 +
        noise(a * 5, b * 9) * 0.13 +
        noise(a * 13, b * 19) * 0.055;
      let band =
        0.53 * noise(a * 1.6, w * 3) +
        0.29 * noise(a * 4, w * 9) +
        0.13 * noise(a * 12, w * 24) +
        0.05 * noise(a * 31, w * 50);
      let light = Math.max(0, -0.64 * x - 0.69 * y + 0.34 * z),
        edge = (1 - z) ** 3;
      let shade = Math.min(
        5.999,
        Math.max(
          0,
          0.1 +
            light ** 0.8 * (3.25 + band * 2.7) +
            (band - 0.5) * 0.8 +
            edge * (1.9 + light) +
            0.4 * Math.max(0, x + y - 0.8),
        ),
      );
      let l = Math.floor(shade),
        grain = (rand() - 0.5) * 10;
      for (let h = 0; h < 3; h++)
        p[k + h] =
          ramp[l][h] + (shade - l) * (ramp[l + 1][h] - ramp[l][h]) + grain;
      p[k + 3] = 255 * Math.min(1, (1 - r) * N * 0.25);
    }
  ctx.putImageData(buf, 0, 0);
  surface = c;
  return c;
}
const sigil = '<i class="sigil" aria-hidden="true"></i>';
function astrolabe() {
  const stars = range(83)
    .map(
      (i) =>
        '<circle cx="' +
        (((i * 179.53) % 460) - 230) +
        '" cy="' +
        Math.sin(i * 12.23) * 164 +
        '" r="' +
        (0.35 + (i % 6) * 0.117) +
        '" fill="#ffe1b9" opacity="' +
        (0.25 + (i % 5) * 0.14) +
        '"/>',
    )
    .join("");
  const ticks = range(144)
    .map(
      (i) =>
        '<path transform="rotate(' +
        2.5 * i +
        ')" d="M0 -140v' +
        (i % 12 ? (i % 3 ? 3 : 6) : 11) +
        '"/>',
    )
    .join("");
  const rings = [174, 178, 180, 185, 191, 194]
    .map(
      (r, i) =>
        '<ellipse rx="' +
        r +
        '" ry="' +
        r * 0.247 +
        '" stroke="url(#metal)" opacity="' +
        [0.75, 0.28, 1, 0.62, 0.9, 0.52][i] +
        '" stroke-width="' +
        [0.7, 1, 2.4, 0.7, 1, 0.5][i] +
        '"/>',
    )
    .join("");
  return `<div class="instrument" aria-hidden="true"><svg viewBox="-230 -170 460 340"><defs>
 <linearGradient id="metal" x1="0" x2="1" y1="0" y2=".3"><stop stop-color="#aa644b"/><stop offset=".18" stop-color="#fff5c8"/><stop offset=".42" stop-color="#d99964"/><stop offset=".58" stop-color="#fff2c9"/><stop offset=".84" stop-color="#cf8468"/><stop offset="1" stop-color="#73403b"/></linearGradient>
 <radialGradient id="pearl" cx=".23" cy=".21" r=".8"><stop stop-color="#fff9cd"/><stop offset=".26" stop-color="#ebb483"/><stop offset=".66" stop-color="#8f5446"/><stop offset=".92" stop-color="#351e29"/><stop offset="1" stop-color="#c58663"/></radialGradient>
 <clipPath id="near"><rect x="-210" width="420" height="75"/></clipPath>
 <path id="glint" fill="#ffe9c9" d="M0 -14Q1 -1 9 0Q1 1 0 14Q-1 1 -9 0Q-1 -1 0 -14"/>
 </defs>${stars}
 <g fill="none" stroke="#efbc91" stroke-width=".6"><circle r="149" opacity=".4"/><circle r="123" opacity=".38"/><circle r="109" opacity=".38" stroke-dasharray="1 5"/><g class="revolve" opacity=".8">${ticks}</g><path d="M-218 0H218M0 -164V164" opacity=".33"/></g>
 <g transform="rotate(-22)" fill="none">${rings}</g>
 <g class="revolve"><circle cx="-149" r="13" fill="url(#pearl)"/><circle cx="149" r="5" fill="url(#pearl)"/></g>
 <use href="#glint" y="-149"/><use href="#glint" x="-152" y="-77"/><use href="#glint" x="146" y="88"/>
 </svg><div class="world"></div><svg viewBox="-230 -170 460 340">
 <g transform="rotate(-22)" fill="none" clip-path="url(#near)">${rings}</g>
 <circle cx="103" cy="-107" r="18" fill="url(#pearl)"/><circle cx="-84" cy="122" r="6" fill="url(#pearl)"/>
 <use href="#glint" x="-107" y="81" class="pulse"/><use href="#glint" x="83" y="15" class="pulse"/>
 </svg></div>`;
}
function illuminate() {
  let world = $(".world");
  if (!world) return;
  world.append(sphere());
  let instrument = $(".instrument");
  if (
    matchMedia("(pointer:fine) and (prefers-reduced-motion:no-preference)")
      .matches
  ) {
    instrument.onpointermove = (e) => {
      let b = instrument.getBoundingClientRect();
      instrument.style.rotate =
        ((e.clientX - b.left) / b.width - 0.5) * 7 + "deg";
    };
    instrument.onpointerleave = () => (instrument.style.rotate = "0deg");
  }
}
let loading, cityNames;
const plainName = (v) =>
  (/^[\x20-\x7e]*$/.test(v) ? v : v.normalize("NFD").replace(/[\u0300-\u036f]/g, ""))
    .toLowerCase()
    .replace(/[.'\u2019]/g, "")
    .replace(/\bsaint\b/g, "st")
    .replace(/[\s-]+/g, " ")
    .trim();
const usStates = Object.fromEntries(
  "al Alabama,ak Alaska,az Arizona,ar Arkansas,ca California,co Colorado,ct Connecticut,de Delaware,dc District of Columbia,fl Florida,ga Georgia,hi Hawaii,id Idaho,il Illinois,in Indiana,ia Iowa,ks Kansas,ky Kentucky,la Louisiana,me Maine,md Maryland,ma Massachusetts,mi Michigan,mn Minnesota,ms Mississippi,mo Missouri,mt Montana,ne Nebraska,nv Nevada,nh New Hampshire,nj New Jersey,nm New Mexico,ny New York,nc North Carolina,nd North Dakota,oh Ohio,ok Oklahoma,or Oregon,pa Pennsylvania,ri Rhode Island,sc South Carolina,sd South Dakota,tn Tennessee,tx Texas,ut Utah,vt Vermont,va Virginia,wa Washington,wv West Virginia,wi Wisconsin,wy Wyoming"
    .split(",")
    .map((v) => [v.slice(0, 2), plainName(v.slice(3))]),
);
// The place file has no population, so well-known cities are listed by hand.
const majorCities = new Map(
  `New York City US ny,Los Angeles US ca,Chicago US il,Houston US tx,Phoenix US az,Philadelphia US pa,San Antonio US tx,San Diego US ca,Dallas US tx,Austin US tx,Jacksonville US fl,San Jose US ca,Fort Worth US tx,Columbus US oh,Charlotte US nc,Indianapolis US in,San Francisco US ca,Seattle US wa,Denver US co,Washington US dc,Nashville US tn,Oklahoma City US ok,Boston US ma,El Paso US tx,Portland US or,Las Vegas US nv,Detroit US mi,Memphis US tn,Louisville US ky,Baltimore US md,Milwaukee US wi,Albuquerque US nm,Tucson US az,Fresno US ca,Sacramento US ca,Kansas City US mo,Mesa US az,Atlanta US ga,Omaha US ne,Colorado Springs US co,Raleigh US nc,Miami US fl,Long Beach US ca,Virginia Beach US va,Oakland US ca,Minneapolis US mn,Tulsa US ok,Tampa US fl,Arlington US tx,New Orleans US la,Wichita US ks,Cleveland US oh,Bakersfield US ca,Aurora US co,Anaheim US ca,Honolulu US hi,Santa Ana US ca,Riverside US ca,Corpus Christi US tx,Lexington US ky,Stockton US ca,St. Louis US mo,Saint Paul US mn,Cincinnati US oh,Pittsburgh US pa,Greensboro US nc,Newark US nj,Lincoln US ne,Orlando US fl,Irvine US ca,Toledo US oh,Jersey City US nj,Durham US nc,Buffalo US ny,Madison US wi,Reno US nv,Richmond US va,Boise US id,Birmingham US al,Rochester US ny,Des Moines US ia,Spokane US wa,Montgomery US al,Little Rock US ar,Salt Lake City US ut,Knoxville US tn,Providence US ri,Fort Lauderdale US fl,Charleston US sc,Savannah US ga,Springfield US il,Columbia US sc,Baton Rouge US la,Anchorage US ak,Hartford US ct,Albany US ny,Brooklyn US ny,The Bronx US ny,Queens US ny,Manhattan US ny,Staten Island US ny,London GB,Paris FR,Madrid ES,Barcelona ES,Valencia ES,Berlin DE,Hamburg DE,Munich DE,Rome IT,Milan IT,Lisbon PT,Dublin IE,Amsterdam NL,Brussels BE,Vienna AT,Zurich CH,Warsaw PL,Prague CZ,Budapest HU,Athens GR,Stockholm SE,Oslo NO,Copenhagen DK,Helsinki FI,Kyiv UA,Kharkiv UA,Odesa UA,Lviv UA,Moscow RU,Vilnius LT,Kaunas LT,Riga LV,Tallinn EE,Istanbul TR,Toronto CA,Montreal CA,Vancouver CA,Calgary CA,Mexico City MX,Guadalajara MX,Monterrey MX,Tijuana MX,Havana CU,San Juan PR,Santo Domingo DO,Guatemala City GT,San Salvador SV,Tegucigalpa HN,Bogotá CO,Medellín CO,Caracas VE,Lima PE,Quito EC,Santiago CL,Buenos Aires AR,São Paulo BR,Rio de Janeiro BR,Kingston JM,Port-au-Prince HT,Mumbai IN,Delhi IN,Bengaluru IN,Karachi PK,Dhaka BD,Manila PH,Hanoi VN,Ho Chi Minh City VN,Bangkok TH,Jakarta ID,Singapore SG,Hong Kong HK,Beijing CN,Shanghai CN,Taipei TW,Seoul KR,Tokyo JP,Osaka JP,Sydney AU,Melbourne AU,Auckland NZ,Lagos NG,Accra GH,Nairobi KE,Johannesburg ZA,Cape Town ZA,Cairo EG,Dubai AE,Tehran IR,Jerusalem IL`
    .split(",")
    .map((v, i) => {
      const [, name, code, state] = v.match(/^(.*) ([A-Z]{2})(?: ([a-z]{2}))?$/);
      return [plainName(name) + "|" + code + "|" + (usStates[state] || ""), i];
    }),
);
function findCities(query, limit = 10) {
  let [first, ...rest] = query.split(",").map(plainName);
  first = { kiev: "kyiv", nyc: "new york city", bangalore: "bengaluru" }[first] || first;
  const search = (name, region) => {
    if (!name) return [];
    const wanted = usStates[region] || region,
      hits = [];
    for (let i = 0; i < cities.length; i++) {
      if (!cityNames[i].startsWith(name)) continue;
      const c = cities[i],
        admin = plainName(c[4] || "");
      if (
        wanted &&
        !admin.startsWith(wanted) &&
        !plainName(country.of(c[1])).startsWith(wanted) &&
        !(region === "usa" && c[1] === "US")
      )
        continue;
      const key = cityNames[i] + "|" + c[1] + "|";
      hits.push([
        majorCities.get(key + admin) ?? majorCities.get(key) ?? 999,
        cityNames[i] === name ? 0 : 1,
        c[1] === "US" ? 0 : 1,
        c[0].length,
        c,
      ]);
    }
    return hits;
  };
  let hits = search(first, rest.filter(Boolean)[0]);
  // "Austin TX" and "Portland Maine" work without a comma.
  const words = first.split(" ");
  for (let n = 1; !hits.length && !rest.length && n < Math.min(3, words.length); n++)
    hits = search(words.slice(0, -n).join(" "), words.slice(-n).join(" "));
  const seen = new Set();
  return hits
    .sort((a, b) => {
      for (let i = 0; i < 4; i++) if (a[i] !== b[i]) return a[i] - b[i];
      return place(a[4]).localeCompare(place(b[4]));
    })
    .map((h) => h[4])
    .filter((c) => !seen.has(place(c)) && seen.add(place(c)))
    .slice(0, limit);
}
function loadPlaces() {
  if (typeof cities !== "undefined") return Promise.resolve();
  if (loading) return loading;
  return (loading = fetch("places.bin")
    .then(async (response) => {
      if (!response.ok) throw Error("Missing place data");
      window.cities = await new Response(
        response.body.pipeThrough(new DecompressionStream("gzip")),
      ).json();
      cityNames = cities.map((c) => plainName(c[0]));
    })
    .catch((e) => {
      loading = null;
      throw e;
    }));
}
const art = [
  [
    '<svg class="lucide lucide-heart" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" /> </svg>',
    '<svg class="lucide lucide-heart-crack" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M12.409 5.824c-.702.792-1.15 1.496-1.415 2.166l2.153 2.156a.5.5 0 0 1 0 .707l-2.293 2.293a.5.5 0 0 0 0 .707L12 15" /> <path d="M13.508 20.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5a5.5 5.5 0 0 1 9.591-3.677.6.6 0 0 0 .818.001A5.5 5.5 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5z" /> </svg>',
    '<svg class="lucide lucide-gem" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M10.5 3 8 9l4 13 4-13-2.5-6" /> <path d="M17 3a2 2 0 0 1 1.6.8l3 4a2 2 0 0 1 .013 2.382l-7.99 10.986a2 2 0 0 1-3.247 0l-7.99-10.986A2 2 0 0 1 2.4 7.8l2.998-3.997A2 2 0 0 1 7 3z" /> <path d="M2 9h20" /> </svg>',
    '<svg class="lucide lucide-diamond" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M2.7 10.3a2.41 2.41 0 0 0 0 3.41l7.59 7.59a2.41 2.41 0 0 0 3.41 0l7.59-7.59a2.41 2.41 0 0 0 0-3.41L13.7 2.71a2.41 2.41 0 0 0-3.41 0Z" /> </svg>',
    '<svg class="lucide lucide-orbit" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M20.341 6.484A10 10 0 0 1 10.266 21.85" /> <path d="M3.659 17.516A10 10 0 0 1 13.74 2.152" /> <circle cx="12" cy="12" r="3" /> <circle cx="19" cy="5" r="2" /> <circle cx="5" cy="19" r="2" /> </svg>',
    '<svg class="lucide lucide-moon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" /> </svg>',
    '<svg class="lucide lucide-eclipse" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <circle cx="12" cy="12" r="10" /> <path d="M12 2a7 7 0 1 0 10 10" /> </svg>',
  ],
  [
    '<svg class="lucide lucide-house-heart" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M8.62 13.8A2.25 2.25 0 1 1 12 10.836a2.25 2.25 0 1 1 3.38 2.966l-2.626 2.856a.998.998 0 0 1-1.507 0z" /> <path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /> </svg>',
    '<svg class="lucide lucide-briefcase-business" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M12 12h.01" /> <path d="M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" /> <path d="M22 13a18.15 18.15 0 0 1-20 0" /> <rect width="20" height="14" x="2" y="6" rx="2" /> </svg>',
    '<svg class="lucide lucide-activity" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" /> </svg>',
    '<svg class="lucide lucide-gem" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M10.5 3 8 9l4 13 4-13-2.5-6" /> <path d="M17 3a2 2 0 0 1 1.6.8l3 4a2 2 0 0 1 .013 2.382l-7.99 10.986a2 2 0 0 1-3.247 0l-7.99-10.986A2 2 0 0 1 2.4 7.8l2.998-3.997A2 2 0 0 1 7 3z" /> <path d="M2 9h20" /> </svg>',
    '<svg class="lucide lucide-globe" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <circle cx="12" cy="12" r="10" /> <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" /> <path d="M2 12h20" /> </svg>',
    '<svg class="lucide lucide-graduation-cap" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" /> <path d="M22 10v6" /> <path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5" /> </svg>',
    '<svg class="lucide lucide-users" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /> <path d="M16 3.128a4 4 0 0 1 0 7.744" /> <path d="M22 21v-2a4 4 0 0 0-3-3.87" /> <circle cx="9" cy="7" r="4" /> </svg>',
    '<svg class="lucide lucide-baby" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5" /> <path d="M15 12h.01" /> <path d="M19.38 6.813A9 9 0 0 1 20.8 10.2a2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1" /> <path d="M9 12h.01" /> </svg>',
  ],
  [
    '<svg class="lucide lucide-mountain" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M9.895 2.553a1 1 0 0 0-1.777-.021l-.061.135-6 17A1 1 0 0 0 3 21h18a1 1 0 0 0 .942-1.336l-5-14a1 1 0 0 0-1.717-.296l-1.208 1.993a1 1 0 0 1-1.752-.067z" /> </svg>',
    '<svg class="lucide lucide-waves" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M2 12q2.5 2 5 0t5 0 5 0 5 0" /> <path d="M2 19q2.5 2 5 0t5 0 5 0 5 0" /> <path d="M2 5q2.5 2 5 0t5 0 5 0 5 0" /> </svg>',
    '<svg class="lucide lucide-flame" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4" /> </svg>',
    '<svg class="lucide lucide-wind" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M12.8 19.6A2 2 0 1 0 14 16H2" /> <path d="M17.5 8a2.5 2.5 0 1 1 2 4H2" /> <path d="M9.8 4.4A2 2 0 1 1 11 8H2" /> </svg>',
  ],
  [
    '<svg class="lucide lucide-baby" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5" /> <path d="M15 12h.01" /> <path d="M19.38 6.813A9 9 0 0 1 20.8 10.2a2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1" /> <path d="M9 12h.01" /> </svg>',
    '<svg class="lucide lucide-heart" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" /> </svg>',
    '<svg class="lucide lucide-hourglass" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M5 22h14" /> <path d="M5 2h14" /> <path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22" /> <path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2" /> </svg>',
    '<svg class="lucide lucide-coins" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M13.744 17.736a6 6 0 1 1-7.48-7.48" /> <path d="M15 6h1v4" /> <path d="m6.134 14.768.866-.5 2 3.464" /> <circle cx="16" cy="8" r="6" /> </svg>',
  ],
  [
    '<svg class="lucide lucide-hand" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2" /> <path d="M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v2" /> <path d="M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8" /> <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" /> </svg>',
    '<svg class="lucide lucide-stars" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" /> <path d="M20 2v4" /> <path d="M22 4h-4" /> <circle cx="4" cy="20" r="2" /> </svg>',
    '<svg class="lucide lucide-orbit" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M20.341 6.484A10 10 0 0 1 10.266 21.85" /> <path d="M3.659 17.516A10 10 0 0 1 13.74 2.152" /> <circle cx="12" cy="12" r="3" /> <circle cx="19" cy="5" r="2" /> <circle cx="5" cy="19" r="2" /> </svg>',
    '<svg class="lucide lucide-messages-square" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" /> <path d="M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1" /> </svg>',
    '<svg class="lucide lucide-layers" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z" /> <path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12" /> <path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17" /> </svg>',
    '<svg class="lucide lucide-moon-star" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M18 5h4" /> <path d="M20 3v4" /> <path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401" /> </svg>',
    '<svg class="lucide lucide-calendar-days" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M8 2v3" /> <path d="M16 2v3" /> <rect x="3" y="3" width="18" height="18" rx="2" /> <path d="M3 9h18" /> <path d="M8 13h.01" /> <path d="M12 13h.01" /> <path d="M16 13h.01" /> <path d="M8 17h.01" /> <path d="M12 17h.01" /> <path d="M16 17h.01" /> </svg>',
  ],
  [
    '<svg class="lucide lucide-lock-keyhole" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <circle cx="12" cy="16" r="1" /> <rect x="3" y="10" width="18" height="12" rx="2" /> <path d="M7 10V7a5 5 0 0 1 10 0v3" /> </svg>',
    '<svg class="lucide lucide-menu" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="M4 5h16" /> <path d="M4 12h16" /> <path d="M4 19h16" /> </svg>',
    '<svg class="lucide lucide-arrow-left" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" > <path d="m12 19-7-7 7-7" /> <path d="M19 12H5" /> </svg>',
  ],
];
function timeface() {
  return `<svg class="timeface" viewBox="-115 -82 230 164" fill="none" stroke="#f0be91"><circle r="71" opacity=".3"/><circle r="54" opacity=".19"/><g stroke-width=".8">${range(
    60,
  )
    .map(
      (i) =>
        '<path transform="rotate(' +
        i * 6 +
        ')" opacity="' +
        (i % 5 ? 0.4 : 0.9) +
        '" d="M0 -65v' +
        (i % 5 ? 3 : 8) +
        '"/>',
    )
    .join(
      "",
    )}</g><path id="hour" d="M0 5V-33" stroke-width="2"/><path id="minute" d="M0 7V-49"/><circle r="3" fill="#f3bf98"/><g id="cycle"><circle cy="-71" r="7" fill="#efb482"/><circle cy="71" r="7" fill="#301f30"/></g><path d="M84 0h26M-84 0h-26" opacity=".4"/></svg>`;
}
function updateClock([h, m, pm]) {
  $("#hour").setAttribute("transform", "rotate(" + (30 * h + m / 2) + ")");
  $("#minute").setAttribute("transform", "rotate(" + 6 * m + ")");
  $("#cycle").setAttribute(
    "transform",
    "rotate(" + (15 * (h + 12 * pm) + m / 4 + 180) + ")",
  );
}
function globe(place) {
  const lat = place[2],
    lon = place[3],
    phi = (lat * Math.PI) / 180;
  return `<svg viewBox="-150 -97 300 210" fill="none" stroke="#edba92" stroke-width=".8"><defs><radialGradient id="earth" cx=".28" cy=".2" r=".75"><stop stop-color="#885059"/><stop offset="1" stop-color="#211726"/></radialGradient></defs>
 <g transform="rotate(-16)"><circle r="82" fill="url(#earth)"/><g opacity=".47">${[20, 40, 58, 71, 79].map((a) => '<ellipse rx="' + a + '" ry="82"/>').join("")}${[
   -3, -2, -1, 0, 1, 2, 3,
 ]
   .map((i) => {
     let dx = Math.sqrt(82 ** 2 - (i * 21) ** 2);
     return '<path d="M-' + dx + " " + i * 21 + "h" + 2 * dx + '"/>';
   })
   .join(
     "",
   )}</g><path d="M0 -94v188M-120 0h240" opacity=".6"/><g transform="translate(${Math.sin((lon * Math.PI) / 180) * 80 * Math.cos(phi)} ${-80 * Math.sin(phi)})"><circle r="4" fill="#ffe1af"/><circle r="12" class="pulse"/></g></g>
 <ellipse rx="123" ry="25" transform="rotate(18)" opacity=".55" stroke-dasharray="2 4"/></svg><small>${Math.abs(lat).toFixed(2)}° ${lat < 0 ? "S" : "N"}　·　${Math.abs(lon).toFixed(2)}° ${lon < 0 ? "W" : "E"}</small>`;
}
