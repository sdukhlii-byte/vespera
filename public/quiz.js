const policies='<div class="policies"><a href="/">Home</a><a href="#cookie-settings" data-cookies>Cookies</a><a href="/member.html" target="_blank" rel="noopener">My Vespera</a><a href="/privacy.html" target="_blank" rel="noopener">Privacy</a><a href="/terms.html" target="_blank" rel="noopener">Terms & refunds</a></div>'
const $ = (s) => document.querySelector(s),
  main = $("main"),
  range = (n) => Array.from({ length: n }, (_, i) => i),
  mod = (x, m = 360) => ((x % m) + m) % m;
const signs =
    "Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces".split(
      " ",
    ),
  sym = (i) => String.fromCharCode(9800 + mod(i, 12)) + "︎",
  months =
    "January February March April May June July August September October November December".split(
      " ",
    ),
  year = new Date().getFullYear();
let step = 1,
  timers = [],
  s,
  chart,
  photo;
let stopBar
history.scrollRestoration='manual'
const funnelEvents=new Set()
function measure(name){
 if(funnelEvents.has(name))return
 funnelEvents.add(name)
 try{if(window.vesperaAnalytics)window.whop?.track(name)}catch{}
 if(name==='quiz_started')window.metaEvent?.('ViewContent',{content_name:'palm quiz'})
 if(name==='quiz_completed')window.metaEvent?.('QuizComplete')
 if(name==='checkout_started')window.metaEvent?.('InitiateCheckout',{value:1,currency:'USD',content_ids:['vespera'],content_type:'product'})
}
function reset() {
  funnelEvents.clear()
  s = {
    gender: 0,
    date: [0, 0, 0],
    time: [0, 0, 0],
    unknown: true, // Noon until the reader sets a time.
    place: null,
    goals: [],
  };
  photo = null;
  paid = !!purchase || again;
  try { sessionStorage.removeItem(quizStorage); } catch {}
  render(1);
}
// Keep answers (never the photo) in this tab, so a refresh or a camera app that
// evicts the page does not send the reader back to the first question.
const quizStorage = "vespera.quiz.v1";
let paid = false;
// Split test of the first screen. A opens with the sky and asks for the scan last.
// B opens with the hand from the ads and scans it first. Everyone else keeps A's order.
const firstStorage = "vespera.first.v1";
let scanFirst = false;
// Paused on 26 Dec 2026: everyone opens on A, and these visits carry no side, so the
// numbers of the test stay as they were. A visit already under way keeps its side.
const testRunning = false;
const scanOrder = [1, 11, 12, 2, 3, 4, 5, 6, 7, 8, 9, 10, 13, 14, 15, 16, 17, 18];
const at = (n) => (scanFirst ? scanOrder.indexOf(n) : n - 1);
function chooseFirst() {
  let side = "";
  if (!again) {
    try { side = localStorage.getItem(firstStorage) || ""; } catch {}
    if (/^[ab]$/.test(checkoutReturn.get("first") || "")) side = checkoutReturn.get("first");
    else if (!testRunning) {
      window.firstScreen = /^[ab]$/.test(side) && (backFromWhop || history.state?.step > 1) ? side : "";
      scanFirst = window.firstScreen === "b";
      return;
    } else if (!/^[ab]$/.test(side)) side = backFromWhop ? "" : crypto.getRandomValues(new Uint8Array(1))[0] & 1 ? "b" : "a";
    try { if (side) localStorage.setItem(firstStorage, side); } catch {}
  }
  scanFirst = side === "b";
  window.firstScreen = side;
}
// Refreshed on the price page or after it: recoverCheckout brings the scan back.
let reopen = 0;
// A member back for the next reading: no price, no first questions, straight to the scan.
const again = checkoutReturn.has("again") || !!accessFromLink;
const meStorage = "vespera.me.v1";
// whop.mjs refuses to sell when the Whop plan differs from these terms.
const price = { first: "$1", then: "$19.99", every: "2 weeks" };
// A finished order. Its promise resolves to the license key, or null when the
// reader has to paste it by hand.
let purchase = null;
const claimStorage = "vespera.claim.v1";
function readClaim() {
  try {
    const claim = JSON.parse(localStorage.getItem(claimStorage));
    if (claim?.until > Date.now()) return claim;
    localStorage.removeItem(claimStorage);
  } catch {}
  return null;
}
function writeClaim(claim) {
  try {
    if (claim) localStorage.setItem(claimStorage, JSON.stringify(claim));
    else localStorage.removeItem(claimStorage);
  } catch {}
}
// Every order this browser starts, so a paid one is found even when Whop took the
// buyer away before saying so.
const orderStorage = "vespera.orders.v1";
function readOrders() {
  try {
    return JSON.parse(localStorage.getItem(orderStorage)).filter((o) => o.until > Date.now());
  } catch {}
  return [];
}
function rememberOrder(secret) {
  try {
    localStorage.setItem(orderStorage, JSON.stringify([{ secret, until: Date.now() + 86400000 }, ...readOrders()].slice(0, 8)));
  } catch {}
}
function forgetOrders() {
  try { localStorage.removeItem(orderStorage); } catch {}
}
async function findOrder(tries = 1) {
  const secrets = [...new Set([readClaim()?.secret, ...readOrders().map((o) => o.secret)].filter(Boolean))].slice(0, 8);
  if (!secrets.length) return null;
  for (let i = 0; i < tries; i++) {
    if (i) await new Promise((r) => setTimeout(r, 2500));
    try {
      const r = await fetch("/api/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secrets, meta: window.metaIds?.() }),
        signal: AbortSignal.timeout(20000),
      });
      if (r.status === 200) {
        const order = await r.json();
        window.metaPurchase?.(order.payment);
        return order.key;
      }
      if (r.status === 202) tries = Math.max(tries, 12);
    } catch {}
  }
  return null;
}
function openOrder(key) {
  paid = true;
  purchase = { payment: "found", key, ready: Promise.resolve(key) };
}
function claimPurchase(secret, payment) {
  if (purchase?.payment === payment) return purchase.ready;
  paid = true;
  purchase = { payment, key: "" };
  return (purchase.ready = (async () => {
    // Whop can need a few seconds to finish the order.
    for (let i = 0; i < 30; i++) {
      try {
        const r = await fetch("/api/claim", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ payment, secret, meta: window.metaIds?.() }),
          signal: AbortSignal.timeout(20000),
        });
        if (r.status === 200) {
          window.metaPurchase?.(payment);
          return (purchase.key = (await r.json()).key);
        }
        if (r.status === 403) return (purchase.key = (await findOrder(4)) || "") || null;
      } catch {}
      await new Promise((r) => setTimeout(r, 2500));
    }
    return null;
  })());
}
function saveAnswers() {
  const { email, ...quiz } = s;
  try {
    sessionStorage.setItem(
      quizStorage,
      JSON.stringify({ expires: Date.now() + 1800000, quiz }),
    );
  } catch {}
}
// The answer on the open screen is kept too, not only the finished ones.
for (const event of ["pagehide", "visibilitychange"])
  addEventListener(event, () => step > 1 && step < 12 && saveAnswers());
// Everything counted on the price screen, so a refresh does not count it twice.
const payMarks = ["plan", "tap", "wallet", "nowallet", "card", "payerr", "form"];
function start() {
  chooseFirst();
  if (!backFromWhop && !again && history.state?.book) return location.replace("/member.html");
  const resume = !backFromWhop && history.state?.step;
  if (resume > 15) reopen = resume;
  let saved;
  if (resume > 1)
    try {
      saved = JSON.parse(sessionStorage.getItem(quizStorage));
    } catch {}
  const all = range(18).map((i) => "s" + (i + 1));
  if (accessFromLink)
    purchase = { payment: "member", key: accessFromLink, ready: Promise.resolve(accessFromLink) };
  if (backFromWhop || again)
    skipScreens([...all, "photo", "email", ...payMarks, ...(again ? ["book"] : [])]);
  else if (repeatVisit) {
    const reached = history.state?.step || 1;
    skipScreens(all.filter((_, i) => at(i + 1) <= at(reached)));
    if (at(reached) > at(11)) skipScreens(["photo"]);
    if (reached > 15) skipScreens(payMarks);
  }
  reset();
  if (again && !(saved?.expires > Date.now())) return welcomeBack();
  if (!(saved?.expires > Date.now())) return;
  Object.assign(s, saved.quiz);
  known = again && !!s.color;
  render(Math.min(resume, 11), "init");
}
// The birth details stay in this browser after a paid reading, so the next one is quick.
function rememberMe() {
  const { gender, date, time, unknown, place, status, goals, color, element } = s;
  try {
    localStorage.setItem(meStorage, JSON.stringify({ until: Date.now() + 120 * 86400000, me: { gender, date, time, unknown, place, status, goals, color, element } }));
  } catch {}
}
let known = false;
function welcomeBack() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(meStorage));
    if (saved && !(saved.until > Date.now())) localStorage.removeItem(meStorage), (saved = null);
  } catch {}
  if (!saved?.me?.date?.every(Boolean) || !saved.me.place) return render(2, "init");
  Object.assign(s, saved.me);
  s.goals = [];
  known = true;
  render(6, "init");
}
addEventListener("popstate", (e) => {
  const to = e.state?.step;
  if (!to) return;
  if ($("dialog.reading")) {
    Reading.close();
    history.pushState({ step, d: (history.state?.d || 0) + 1 }, "");
    return;
  }
  render(to, "pop");
});
const before = (n) => (scanFirst ? { 2: 11, 16: 14 }[n] || scanOrder[at(n) - 1] : { 13: 11, 16: 14 }[n] || n - 1);
const back = () =>
  history.state?.d > 0 ? history.back() : render(before(step), "init");
const later = (fn, ms) => timers.push(setTimeout(fn, ms)),
  cont = (action = "next()", label = "Continue") =>
    '<button class="primary" onclick="' + action + '">' + label + "</button>",
  footer = (before = "", action, after = "") =>
    "<footer>" + before + cont(action) + after + "</footer>",
  link = (text, action) =>
    '<button class="link" onclick="' + action + '">' + text + "</button>",
  title = (a, b = "") => "<h2>" + a + "</h2>" + (b ? "<p>" + b + "</p>" : ""),
  // After a new scan, questions that already have an answer are not asked again.
  unanswered = () => [[2, s.date.every(Boolean)], [3, s.place], [6, s.status], [7, s.goals.length], [8, s.color], [9, s.element]].find(([, done]) => !done)?.[0] || 10,
  next = () => render(!scanFirst ? step + 1 : step === 12 ? unanswered() : scanOrder[at(step) + 1]);
const paths = {
  "♈": '<path transform="scale(0.010870 -0.010870) translate(-465.0 -362.5)" d="M430 0V488Q430 572 389.5 618.0Q349 664 276 664Q232 664 197.0 642.5Q162 621 142.0 584.5Q122 548 122 501Q122 458 141.0 424.0Q160 390 192.5 370.0Q225 350 265 350V290Q203 290 154.5 317.0Q106 344 78.5 391.5Q51 439 51 501Q51 568 79.0 618.0Q107 668 158.0 696.5Q209 725 276 725Q350 725 396.0 692.0Q442 659 465 587Q488 659 534.5 692.0Q581 725 654 725Q721 725 771.5 696.5Q822 668 850.5 618.0Q879 568 879 501Q879 439 851.5 391.5Q824 344 776.0 317.0Q728 290 665 290V350Q706 350 738.5 370.0Q771 390 789.5 424.0Q808 458 808 501Q808 548 788.0 585.0Q768 622 733.5 643.0Q699 664 654 664Q581 664 540.5 617.5Q500 571 500 488V0Z"/>',
  "♉": '<path transform="scale(0.011719 -0.011719) translate(-435.0 -365.5)" d="M435 -13Q382 -13 335.0 7.5Q288 28 252.5 63.5Q217 99 196.5 146.0Q176 193 176 246Q176 293 191.5 335.0Q207 377 236.0 412.0Q265 447 305 470Q272 492 246.5 519.0Q221 546 204 580Q181 625 162.0 647.0Q143 669 118.0 676.0Q93 683 51 683V744Q96 744 135.5 739.0Q175 734 203 705Q217 691 229.0 674.5Q241 658 251 638Q271 600 296.0 566.5Q321 533 356 519Q393 505 435 505Q476 505 513.5 522.0Q551 539 576 571Q589 588 600.0 604.5Q611 621 620 639Q638 675 668.0 705.0Q698 735 738 739Q758 741 778.5 742.5Q799 744 819 744V683Q778 683 753.0 676.0Q728 669 709.0 647.5Q690 626 667 581Q650 548 624.0 520.5Q598 493 564 470Q605 447 634.0 412.0Q663 377 678.5 335.0Q694 293 694 246Q694 192 673.5 145.0Q653 98 617.5 62.5Q582 27 535.0 7.0Q488 -13 435 -13ZM435 61Q486 61 528.0 86.0Q570 111 595.0 153.5Q620 196 620 246Q620 297 595.0 339.0Q570 381 528.0 406.0Q486 431 435 431Q385 431 342.5 406.0Q300 381 275.0 339.0Q250 297 250 246Q250 196 275.0 153.5Q300 111 342.5 86.0Q385 61 435 61Z"/>',
  "♊": '<path transform="scale(0.010830 -0.010830) translate(-425.0 -349.5)" d="M51 -66V-4Q84 9 118.0 19.0Q152 29 187 36V663Q145 672 111.0 682.0Q77 692 51 703V765Q132 732 225.5 715.5Q319 699 425 699Q637 699 799 765V703Q741 678 663 662V36Q698 29 731.5 19.0Q765 9 799 -4V-66Q708 -31 618.5 -15.5Q529 0 425 0Q324 0 233.5 -15.5Q143 -31 51 -66ZM257 49Q297 56 339.0 59.0Q381 62 425 62Q469 62 511.0 59.0Q553 56 593 49V649Q552 643 509.5 640.0Q467 637 425 637Q382 637 340.0 640.0Q298 643 257 649Z"/>',
  "♋": '<path transform="scale(0.010702 -0.010702) translate(-471.5 -357.0)" d="M258 318Q163 318 107.0 367.0Q51 416 51 497Q51 550 76.0 591.0Q101 632 152 659Q203 686 285.5 700.0Q368 714 482 714Q550 714 624.0 703.0Q698 692 768.0 672.5Q838 653 892 628V558Q803 601 694.5 623.5Q586 646 482 646Q445 646 416.5 644.0Q388 642 368 637Q409 630 437.0 592.0Q465 554 465 497Q465 416 409.0 367.0Q353 318 258 318ZM461 0Q407 0 349.0 7.5Q291 15 235.5 27.0Q180 39 132.5 54.5Q85 70 51 86V156Q140 115 246.0 91.5Q352 68 461 68Q501 68 529.5 70.5Q558 73 575 77Q535 82 506.5 120.5Q478 159 478 217Q478 271 503.5 311.0Q529 351 575.5 373.5Q622 396 685 396Q780 396 836.0 347.0Q892 298 892 217Q892 165 867.0 124.5Q842 84 792 56Q742 28 659.5 14.0Q577 0 461 0ZM258 382Q317 382 352.5 413.0Q388 444 388 497Q388 550 352.5 581.0Q317 612 258 612Q197 612 162.5 581.0Q128 550 128 497Q128 444 163.5 413.0Q199 382 258 382ZM685 102Q746 102 780.5 133.5Q815 165 815 217Q815 269 781.0 300.5Q747 332 685 332Q624 332 589.5 300.5Q555 269 555 217Q555 165 590.0 133.5Q625 102 685 102Z"/>',
  "♌": '<path transform="scale(0.009615 -0.009615) translate(-381.5 -246.0)" d="M619 -222Q553 -222 514.5 -180.0Q476 -138 476 -64Q476 -17 491.5 39.5Q507 96 536 163Q565 231 580.0 296.0Q595 361 595 425Q595 493 572.0 542.5Q549 592 509.5 619.0Q470 646 419 646Q344 646 298.5 596.0Q253 546 253 459Q253 437 256.0 416.5Q259 396 264 378Q311 372 347.0 345.0Q383 318 404.0 278.5Q425 239 425 193Q425 142 399.5 99.5Q374 57 332.0 31.5Q290 6 238 6Q187 6 144.5 31.5Q102 57 76.5 99.5Q51 142 51 193Q51 235 68.0 271.5Q85 308 116.0 335.0Q147 362 188 373Q182 393 179.0 414.0Q176 435 176 458Q176 532 207.0 589.5Q238 647 294.0 680.5Q350 714 424 714Q499 714 555.0 678.5Q611 643 641.5 579.0Q672 515 672 428Q672 384 666.5 338.5Q661 293 645.0 238.5Q629 184 599 112Q577 58 565.5 14.0Q554 -30 554 -63Q554 -103 575.0 -125.0Q596 -147 630 -147Q647 -147 661.5 -143.5Q676 -140 688 -133L712 -198Q691 -210 668.0 -216.0Q645 -222 619 -222ZM238 82Q268 82 293.5 97.0Q319 112 334.0 137.5Q349 163 349 193Q349 223 334.0 248.5Q319 274 293.5 289.0Q268 304 238 304Q209 304 183.5 288.5Q158 273 142.5 248.0Q127 223 127 193Q127 163 142.0 138.0Q157 113 182.5 97.5Q208 82 238 82Z"/>',
  "♍": '<path transform="scale(0.009772 -0.009772) translate(-434.0 -253.5)" d="M615 -207Q596 -191 581.0 -162.0Q566 -133 557 -91Q518 -112 480.0 -125.5Q442 -139 404 -145V-81Q442 -75 477.5 -62.0Q513 -49 547 -29Q546 -13 545.0 3.5Q544 20 544 38V532Q544 568 536.0 604.5Q528 641 514 663Q503 654 487.5 634.5Q472 615 456.0 590.5Q440 566 425.5 541.0Q411 516 401.5 495.0Q392 474 390 462V0H320V517Q320 554 313.0 591.0Q306 628 290 663Q279 654 263.5 634.5Q248 615 232.0 590.5Q216 566 201.5 541.0Q187 516 177.5 495.0Q168 474 166 462V0H96V525Q96 549 91.0 577.5Q86 606 76.0 640.5Q66 675 51 714H104Q118 692 132.5 657.5Q147 623 160 575Q169 592 187.5 618.0Q206 644 227.0 670.5Q248 697 266 714H325Q343 688 359.5 647.5Q376 607 382 575Q391 593 410.0 618.5Q429 644 451.5 670.0Q474 696 492 714H551Q585 668 599.5 623.0Q614 578 614 528V445Q627 471 651.0 500.0Q675 529 695 545H753Q782 511 799.5 449.5Q817 388 817 313Q817 241 794.5 174.5Q772 108 728.5 51.0Q685 -6 621 -52Q628 -97 644.0 -134.5Q660 -172 690 -207ZM614 20Q657 57 686.5 103.0Q716 149 731.5 202.5Q747 256 747 313Q747 372 739.0 417.0Q731 462 715 494Q703 482 687.5 461.5Q672 441 657.5 418.0Q643 395 631.5 374.0Q620 353 614 339Z"/>',
  "♎": '<path transform="scale(0.010766 -0.010766) translate(-469.0 -348.0)" d="M51 233V303H317Q280 332 257.5 377.5Q235 423 235 467Q235 531 266.0 582.5Q297 634 350.5 665.0Q404 696 469 696Q534 696 587.0 665.0Q640 634 671.5 582.5Q703 531 703 467Q703 424 681.5 379.0Q660 334 621 303H887V233H516V310Q550 321 576.5 345.0Q603 369 618.0 400.5Q633 432 633 467Q633 514 611.5 551.0Q590 588 553.0 609.5Q516 631 469 631Q422 631 385.0 609.0Q348 587 326.5 550.0Q305 513 305 467Q305 432 320.5 400.0Q336 368 362.5 344.5Q389 321 422 310V233ZM51 0V70H886V0Z"/>',
  "♏": '<path transform="scale(0.009945 -0.009945) translate(-477.0 -261.5)" d="M767 -191 786 -118H741Q668 -118 625.0 -88.0Q582 -58 563.0 6.5Q544 71 544 176V532Q544 568 536.0 604.5Q528 641 514 663Q503 654 487.5 634.5Q472 615 456.0 590.5Q440 566 425.5 541.0Q411 516 401.5 495.0Q392 474 390 462V0H320V517Q320 554 313.0 591.0Q306 628 290 663Q276 651 256.0 624.5Q236 598 216.5 566.0Q197 534 182.5 505.5Q168 477 166 462V0H96V525Q96 549 91.0 577.5Q86 606 76.0 640.5Q66 675 51 714H104Q118 692 132.5 657.5Q147 623 160 575Q169 592 187.5 618.0Q206 644 227.0 670.5Q248 697 266 714H325Q343 688 359.5 647.5Q376 607 382 575Q391 593 410.0 618.5Q429 644 451.5 670.0Q474 696 492 714H551Q585 668 599.5 623.0Q614 578 614 528V176Q614 87 626.5 36.5Q639 -14 667.0 -35.0Q695 -56 741 -56H786L767 17L903 -87Z"/>',
  "♐": '<path transform="scale(0.013081 -0.013081) translate(-395.0 -350.0)" d="M96 7 51 53 269 272 137 402 182 447 313 316 624 629H299V693H719L739 674V255H674V587L359 271L492 138L447 93L314 226Z"/>',
  "♑": '<path transform="scale(0.009934 -0.009934) translate(-483.0 -261.0)" d="M325 -192V-137Q370 -137 408.0 -119.0Q446 -101 479.5 -62.5Q513 -24 543 39Q517 79 508.0 130.0Q499 181 499 241V517Q499 564 488.0 595.0Q477 626 451 663Q437 650 418.0 618.0Q399 586 377.0 543.0Q355 500 334.5 451.5Q314 403 296.5 356.0Q279 309 269.0 270.5Q259 232 259 208V0H189V363Q189 426 186.0 471.0Q183 516 175 544Q160 600 129.5 625.0Q99 650 51 650V714Q121 714 166.0 682.5Q211 651 233.5 583.5Q256 516 256 408V405Q265 441 285.0 489.0Q305 537 330.0 584.0Q355 631 377.5 666.5Q400 702 413 714H501Q519 693 534.5 661.5Q550 630 559.5 597.0Q569 564 569 535V244Q569 195 573.5 160.5Q578 126 588 106Q630 165 671.0 187.5Q712 210 761 210Q831 210 873.0 174.5Q915 139 915 77Q915 8 868.5 -31.0Q822 -70 741 -70Q698 -70 663.5 -57.5Q629 -45 589 -12Q563 -69 522.5 -109.0Q482 -149 432.0 -170.5Q382 -192 325 -192ZM741 -8Q792 -8 821.5 15.5Q851 39 851 77Q851 107 826.5 128.5Q802 150 762 150Q737 150 712.5 140.0Q688 130 665.5 107.5Q643 85 620 49Q638 26 673.5 9.0Q709 -8 741 -8Z"/>',
  "♒": '<path transform="scale(0.010727 -0.010727) translate(-470.5 -350.0)" d="M81 397 51 453 296 599 356 486 544 603 608 486 796 603 890 429 836 397 773 513 585 397 521 513 333 397 269 513ZM81 97 51 153 296 299 356 186 544 303 608 186 796 303 890 129 836 97 773 213 585 97 521 213 333 97 269 213Z"/>',
  "♓": '<path transform="scale(0.011968 -0.011968) translate(-407.5 -376.0)" d="M91 0Q155 86 190.0 171.5Q225 257 230 341H51V405H230Q224 492 189.0 578.5Q154 665 90 752H164Q229 674 264.0 587.5Q299 501 304 405H511Q517 503 551.5 588.5Q586 674 651 752H725Q661 666 625.5 579.0Q590 492 585 405H764V341H585Q590 258 625.0 172.5Q660 87 724 0H651Q585 77 550.5 162.0Q516 247 511 341H304Q299 246 264.0 160.5Q229 75 164 0Z"/>',
  "☽": '<path transform="scale(0.012968 -0.012968) translate(-280.5 -354.0)" d="M154 7Q126 7 100.5 10.0Q75 13 51 20V53Q139 53 204.5 91.0Q270 129 306.0 197.0Q342 265 342 354Q342 443 306.0 511.0Q270 579 205.0 617.0Q140 655 51 655V688Q97 701 154 701Q232 701 297.5 676.0Q363 651 410.5 605.5Q458 560 484.0 496.0Q510 432 510 354Q510 252 464.5 173.5Q419 95 339.0 51.0Q259 7 154 7ZM155 37Q221 37 278.0 62.0Q335 87 377.0 130.5Q419 174 442.5 231.5Q466 289 466 354Q466 420 442.5 477.5Q419 535 377.0 578.5Q335 622 278.0 646.5Q221 671 155 671Q225 656 277.0 610.5Q329 565 357.5 499.0Q386 433 386 354Q386 276 357.5 209.5Q329 143 277.0 98.0Q225 53 155 37Z"/>',
  "☿": '<path transform="scale(0.011070 -0.011070) translate(-259.0 -354.5)" d="M232 -52V56H114V103H232V191Q181 198 140.0 227.0Q99 256 75.0 300.5Q51 345 51 398Q51 454 81.0 502.5Q111 551 160 578Q110 606 80.5 655.0Q51 704 51 761H101Q101 718 122.5 682.0Q144 646 180.0 624.5Q216 603 259 603Q303 603 339.0 624.5Q375 646 396.0 682.0Q417 718 417 761H467Q467 703 437.5 654.0Q408 605 358 578Q408 551 437.5 503.0Q467 455 467 398Q467 346 443.0 301.5Q419 257 378.5 227.5Q338 198 286 191V103H404V56H286V-52ZM259 240Q302 240 338.0 261.5Q374 283 395.5 319.0Q417 355 417 398Q417 440 395.5 475.0Q374 510 338.0 531.5Q302 553 259 553Q216 553 180.0 532.0Q144 511 122.5 476.0Q101 441 101 398Q101 356 122.5 320.0Q144 284 180.0 262.0Q216 240 259 240Z"/>',
  "♀": '<path transform="scale(0.013740 -0.013740) translate(-259.0 -327.5)" d="M232 0V108H114V155H232V243Q181 250 140.0 279.0Q99 308 75.0 353.0Q51 398 51 450Q51 506 79.5 552.5Q108 599 155.5 627.0Q203 655 259 655Q316 655 363.5 627.0Q411 599 439.0 552.5Q467 506 467 450Q467 399 443.0 354.0Q419 309 378.5 279.5Q338 250 286 243V155H397V108H286V0ZM259 292Q302 292 338.0 313.5Q374 335 395.5 371.0Q417 407 417 450Q417 492 395.5 527.0Q374 562 338.0 583.5Q302 605 259 605Q216 605 180.0 583.5Q144 562 122.5 527.0Q101 492 101 450Q101 407 122.5 371.0Q144 335 180.0 313.5Q216 292 259 292Z"/>',
  "♂": '<path transform="scale(0.016854 -0.016854) translate(-308.5 -267.0)" d="M259 0Q203 0 155.5 28.0Q108 56 79.5 103.5Q51 151 51 208Q51 264 79.5 310.5Q108 357 155.5 385.0Q203 413 259 413Q293 413 324.0 402.5Q355 392 383 372L476 476L397 515L565 534L566 365L517 440L422 334Q445 306 456.0 274.5Q467 243 467 208Q467 151 439.0 103.5Q411 56 363.5 28.0Q316 0 259 0ZM259 50Q302 50 338.0 71.5Q374 93 395.5 129.0Q417 165 417 208Q417 250 395.5 285.5Q374 321 338.0 342.0Q302 363 259 363Q216 363 180.0 342.0Q144 321 122.5 285.5Q101 250 101 208Q101 165 122.5 129.0Q144 93 180.0 71.5Q216 50 259 50Z"/>',
  "♃": '<path transform="scale(0.012748 -0.012748) translate(-339.5 -353.0)" d="M558 0V186H56V250H104Q168 250 218.5 268.0Q269 286 305.0 318.0Q341 350 360.0 394.0Q379 438 379 489Q379 564 342.5 603.0Q306 642 250 642Q195 642 158.0 604.5Q121 567 121 501H51Q51 561 75.0 607.0Q99 653 144.0 679.5Q189 706 250 706Q313 706 357.5 679.5Q402 653 425.5 605.5Q449 558 449 495Q449 452 436.0 406.5Q423 361 393.5 320.5Q364 280 312 250H558V694H628V0Z"/>',
  "♄": '<path transform="scale(0.011842 -0.011842) translate(-301.0 -380.0)" d="M127 0V608H51V662H127V760H197V662H382V608H197V517Q197 495 195.5 477.0Q194 459 192 443H198Q223 483 267.0 504.5Q311 526 366 526Q463 526 507.0 477.5Q551 429 551 338Q551 315 543.5 286.0Q536 257 521 222Q505 187 497.5 162.0Q490 137 490 122Q490 91 502.0 56.5Q514 22 528 0H452Q438 22 427.5 58.0Q417 94 417 126Q417 146 424.5 173.0Q432 200 447 234Q463 271 470.5 296.5Q478 322 478 338Q478 406 447.0 435.5Q416 465 354 465Q302 465 267.0 443.0Q232 421 214.5 375.5Q197 330 197 258V0Z"/>',
  "♅": '<path transform="scale(0.012414 -0.012414) translate(-384.5 -351.5)" d="M386 -11Q351 -11 322.5 6.0Q294 23 277.0 51.5Q260 80 260 115Q260 158 286.0 192.0Q312 226 352 236V430H214V201H51V267H144V648H51V714H214V493H352V714H417V493H555V714H718V648H625V267H718V201H555V430H417V237Q459 226 485.5 191.5Q512 157 512 115Q512 81 495.5 52.5Q479 24 450.5 6.5Q422 -11 386 -11ZM386 50Q414 50 432.5 68.5Q451 87 451 115Q451 142 432.0 161.0Q413 180 386 180Q358 180 339.5 161.5Q321 143 321 115Q321 87 339.5 68.5Q358 50 386 50Z"/>',
  "♆": '<path transform="scale(0.011889 -0.011889) translate(-406.0 -326.5)" d="M379 -52V56H261V103H379V183Q259 190 195.5 267.5Q132 345 132 486V536L51 523L157 641L263 523L182 536V486Q182 371 233.5 306.0Q285 241 379 233V600L298 587L406 705L514 587L433 600V233Q527 241 578.5 306.0Q630 371 630 486V536L549 523L655 641L761 523L680 536V486Q680 345 616.5 267.5Q553 190 433 183V103H551V56H433V-52Z"/>',
  "♇": '<path transform="scale(0.012605 -0.012605) translate(-249.0 -357.0)" d="M51 0V714H189Q323 714 385.0 666.5Q447 619 447 515Q447 446 417.0 402.0Q387 358 326.0 337.5Q265 317 172 317H121V62H437V0ZM121 379H183Q247 379 289.5 394.0Q332 409 353.5 439.5Q375 470 375 515Q375 582 330.5 617.0Q286 652 202 652H121Z"/>',
  "☉": '<circle stroke="#231f1e" fill="none" r="4"/><circle r="1.2"/>',
};
function dial(size = 200, animate = false) {
  let data = size === 200 ? chart.points : [12, 90, 160, 206, 270, 316],
    a =
      '<svg viewBox="-100 -100 200 200" width="' +
      size +
      '" height="' +
      size +
      '" style="border-radius:50%">',
    angle = (x) => mod(180 + (chart?.asc || 0) - x),
    pt = (d, r = 55) => [
      Math.cos((angle(d) * Math.PI) / 180) * r,
      Math.sin((angle(d) * Math.PI) / 180) * r,
    ];
  for (let r of [55, 71, 81, 92])
    a +=
      '<circle r="' +
      r +
      '" fill="none" stroke="#dac69e" opacity=".48" stroke-width=".6"/>';
  for (let i = 0; i < 180; i++) {
    let d = i * 2;
    a +=
      '<path d="M' +
      pt(d, i % 15 ? 71 : 55) +
      "L" +
      pt(d, i % 5 ? 74 : 81) +
      '" stroke="#dec99b" stroke-width=".55" opacity=".5"/>';
    if (i % 15 === 0)
      a +=
        '<g transform="rotate(' +
        (angle(d + 15) + 90) +
        ') translate(0 -63)" fill="#b9a789">' +
        paths[sym(i / 15)[0]] +
        "</g>";
  }
  let n = 0;
  data.forEach((v, i) => {
    for (let j = 0; j < i; j++) {
      let delta = Math.abs(mod(v - data[j] + 180) - 180),
        bad = [90, 180].some((d) => Math.abs(d - delta) < 9);
      if (bad || [60, 120].some((d) => Math.abs(d - delta) < 8))
        a +=
          '<path pathLength="1" ' +
          (animate
            ? 'class="draw" style="animation-delay:' + (2.2 + 0.22 * n++) + 's"'
            : "") +
          ' d="M' +
          pt(v) +
          "L" +
          pt(data[j]) +
          '" stroke="' +
          (bad ? "#e46567" : "#28cabb") +
          '" stroke-width=".9"/>';
    }
  });
  let used = [];
  data.forEach((v, i) => {
    let r = 55,
      p = pt(v, r);
    while (
      used.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 14) &&
      r > 15
    )
      p = pt(v, (r -= 14));
    used.push(p);
    a +=
      '<g transform="translate(' +
      p +
      ')"><g style="' +
      (animate ? "animation:enter .6s " + i * 0.28 + "s both" : "") +
      '"><circle r="7" fill="#ead9b7"/><g fill="#231f1e">' +
      paths["☉☽☿♀♂♃♄♅♆♇"[i]] +
      "</g></g></g>";
  });
  return a + "</svg>";
}
function calc() {
  let [m, d, y] = s.date,
    [h, min, pm] = s.time,
    // Before a city is chosen the wheel only previews the Sun sign.
    [, , lat, lon] = s.place || middle,
    A = Astronomy,
    local = Date.UTC(
      y,
      m - 1,
      d,
      s.unknown ? 12 : h + pm * 12,
      s.unknown ? 0 : min,
    ),
    date = new Date(local);
  let fmt = new Intl.DateTimeFormat("sv-SE", {
    timeZone: tzlookup(lat, lon),
    dateStyle: "short",
    timeStyle: "medium",
    hourCycle: "h23",
  });
  for (let i = 0; i < 2; i++)
    date = new Date(
      date.getTime() +
        local -
        Date.parse(fmt.format(date).replace(" ", "T") + "Z"),
    );
  let points = "Sun Moon Mercury Venus Mars Jupiter Saturn Uranus Neptune Pluto"
    .split(" ")
    .map((b) => A.Ecliptic(A.GeoVector(b, date, true)).elon);
  let k = Math.PI / 180,
    t = (A.SiderealTime(date) * 15 + lon) * k,
    e = 23.439 * k,
    asc = mod(
      Math.atan2(
        Math.cos(t),
        -Math.sin(t) * Math.cos(e) - Math.tan(lat * k) * Math.sin(e),
      ) / k,
    );
  chart = {
    points,
    asc,
    trio: [points[1], points[0], asc].map((x) => Math.floor(x / 30)),
  };
}
const middle = [, , 39.1, -94.6];
const country = new Intl.DisplayNames(["en"], { type: "region" }),
  place = (c) => [c[0], c[4], country.of(c[1])].filter(Boolean).join(", ");
function wheels(type, arr) {
  let parent = $(".wheels"),
    values = s[type],
    date = type === "date",
    ready = date || !s.unknown;
  parent.innerHTML = arr
    .map(
      (items, j) =>
        '<div class="wheel" style="flex:' +
        (date && !j ? 2 : 1) +
        '">' +
        items
          .map((v, i) => '<button data-v="' + i + '">' + v + "</button>")
          .join("") +
        "</div>",
    )
    .join("");
  function update() {
    if (!date) {
      $(".primary").disabled = !ready;
      return updateClock(values);
    }
    let [m, d, y] = values,
      days = m ? new Date(y || 2000, m, 0).getDate() : 31,
      day = parent.children[1];
    Array.from(day.children).forEach((el, i) => (el.hidden = i > days));
    if (d > days) {
      values[1] = days;
      day.scrollTop = days * 44;
    }
    let z =
      m && d
        ? mod(
            m +
              8 +
              (values[1] >=
              [20, 19, 21, 20, 21, 21, 23, 23, 23, 23, 22, 22][m - 1]
                ? 1
                : 0),
            12,
          )
        : 0;
    if (m && d && y) {
      calc();
      z = chart.trio[1];
    }
    Array.from($(".zodiac").children).forEach((el, i) => {
      let offset = mod(i - z + 6, 12) - 6;
      el.style.transform =
        "translate(" +
        offset * 100 +
        "%," +
        (offset ? 0 : 24) +
        "px) scale(" +
        (offset ? 0.86 : 1) +
        ")";
      el.style.opacity = offset ? 0.43 : 1;
    });
    const minor = values.every(Boolean) && new Date(y + 18, m - 1, values[1]) > new Date();
    $("#ageNote").textContent = minor ? "You need to be 18 or older to continue." : "";
    $(".primary").disabled =
      !values.every(Boolean) || minor || new Date(y,m-1,values[1]).getMonth()!==m-1;
  }
  Array.from(parent.children).forEach((el, j) => {
    let idx =
      date && j === 2
        ? values[j]
          ? values[j] - 1900 + (values[j] > 2000 ? 1 : 0)
          : 101
        : values[j];
    el.scrollTop = idx * 44;
    function change(i) {
      el.querySelector(".active")?.classList.remove("active");
      el.children[i]?.classList.add("active");
      values[j] =
        date && j === 2 ? (i === 101 ? 0 : 1900 + i - (i > 101 ? 1 : 0)) : i;
      update();
    }
    el.onscroll = () => {
      ready = true;
      change(
        Math.max(0, Math.min(arr[j].length - 1, Math.round(el.scrollTop / 44))),
      );
    };
    el.onclick = (e) => {
      if (e.target.dataset.v) {
        ready = true;
        let i = +e.target.dataset.v;
        el.scrollTop = i * 44;
        change(i);
      }
    };
    spinByTouch(el);
    change(idx);
  });
}
// iPhone browsers drag the whole page along with a native scroller, so a finger on a
// wheel turns only that wheel: it follows the touch, coasts, then rests on a value.
function spinByTouch(el) {
  const row = 44, glide = 400;
  let from, trail = [], frame = 0, coasting = false;
  const last = () => (Array.from(el.children).filter((b) => !b.hidden).length - 1) * row;
  const clamp = (y) => Math.max(0, Math.min(last(), y));
  const stop = () => { cancelAnimationFrame(frame); frame = 0; };
  el.addEventListener("touchstart", (e) => {
    if (e.touches.length > 1) return;
    coasting = !!frame;
    stop();
    el.style.scrollSnapType = "none";
    from = { y: e.touches[0].clientY, top: el.scrollTop, moved: false };
    trail = [[e.timeStamp, from.y]];
  }, { passive: true });
  el.addEventListener("touchmove", (e) => {
    if (e.cancelable) e.preventDefault();
    if (!from) return;
    const y = e.touches[0].clientY;
    if (Math.abs(y - from.y) > 4) from.moved = true;
    trail = [...trail.filter(([t]) => e.timeStamp - t < 90), [e.timeStamp, y]];
    el.scrollTop = clamp(from.top + from.y - y);
  }, { passive: false });
  function release(e) {
    if (!from || e.touches.length) return;
    // A touch that catches a turning wheel is not a tap on a value.
    if ((from.moved || coasting) && e.cancelable) e.preventDefault();
    const tap = !from.moved && !coasting, [t0, y0] = trail[0], [t1, y1] = trail.at(-1);
    from = null;
    if (tap) return void (el.style.scrollSnapType = "");
    const speed = t1 > t0 && e.timeStamp - t1 < 60 ? (y0 - y1) / (t1 - t0) : 0;
    let top = el.scrollTop, before = performance.now();
    const goal = clamp(Math.round((top + speed * glide) / row) * row);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tick = (now) => {
      const rest = Math.min(goal, last());
      top = still ? rest : rest - (rest - top) * Math.exp((before - now) / (Math.abs(rest - top) < row ? 90 : glide));
      before = now;
      if (Math.abs(rest - top) > 0.5) frame = requestAnimationFrame(tick);
      else { top = rest; frame = 0; }
      el.scrollTop = top;
      if (!frame) el.style.scrollSnapType = "";
    };
    stop();
    frame = requestAnimationFrame(tick);
  }
  el.addEventListener("touchend", release, { passive: false });
  el.addEventListener("touchcancel", release, { passive: false });
}
function trio() {
  return (
    '<div class="signs">' +
    chart.trio
      .map(
        (v, i) =>
          // The rising sign changes every two hours, so never guess it.
          i === 2 && s.unknown
            ? "<div><i>?</i><b>Open</b><small>Rising, needs birth time</small></div>"
            : "<div><i>" +
              sym(v) +
              "</i><b>" +
              signs[v] +
              "</b><small>" +
              ["Moon Sign", "Sun Sign", "Rising Sign"][i] +
              "</small></div>",
      )
      .join("") +
    "</div>"
  );
}
// How the reader's own Sun and Moon relate, by distance between the signs.
function skyPull() {
  const [moon, sun] = chart.trio,
    d = Math.min(mod(sun - moon, 12), mod(moon - sun, 12));
  return [
    "Your Sun and Moon share a sign. What you want and what you need are <em>the same thing</em>.",
    `Your Sun and Moon <em>barely see each other</em>. People meet the ${signs[sun]} in you first, and the ${signs[moon]} much later.`,
    "Your Sun and Moon <em>back each other up</em>. You recover faster than people expect.",
    "Your Sun and Moon <em>pull against each other</em>. Half of you moves while the other half asks if you’re sure.",
    "Your Sun and Moon <em>speak the same language</em>. When something feels right, you tend to know fast.",
    `Your Sun and Moon <em>barely see each other</em>. People meet the ${signs[sun]} in you first, and the ${signs[moon]} much later.`,
    "Your Sun and Moon sit <em>face to face</em>. What you show people and what you need are opposites.",
  ][d];
}
function bubble(end) {
  return (
    '<div class="bubble">' +
    (end ? "That’s the sky you were given. <em>Does your hand agree?</em>" : skyPull()) +
    '</div><div style="font-size:25px">' +
    sigil +
    "</div>"
  );
}
const statusList = [
    "In a relationship",
    "Just broke up",
    "Engaged",
    "Married",
    "Looking for my person",
    "Single",
    "It’s complicated",
  ],
  goals = [
    "Peace at home",
    "Career",
    "Daily rhythm",
    "Marriage",
    "Travel",
    "Learning",
    "Friendship",
    "Children",
  ],
  colors = ["Red", "Yellow", "Blue", "Orange", "Green", "Violet"],
  elements = ["Earth", "Water", "Fire", "Air"];
function options(q, items, icons, desc = "") {
  return (
    title(q, desc) +
    '<div class="choices ' +
    (step === 7 ? "pills" : "") +
    '">' +
    items
      .map(
        (v, i) =>
          '<button class="' +
          (step === 7
            ? "pill" + (s.goals.includes(v) ? " on" : "")
            : "option") +
          '" onclick="choose(' +
          i +
          ',this)">' +
          (step === 8
            ? '<i class="dot" style="background:' + icons[i] + '"></i>'
            : '<i class="' +
              (step === 9 ? "dot" : "") +
              '">' +
              art[step === 6 ? 0 : step === 7 ? 1 : 2][i] +
              "</i>") +
          v +
          "</button>",
      )
      .join("") +
    "</div>" +
    (step === 7 ? footer() : "")
  );
}
function choose(i, b) {
  if (step === 7) {
    let g = goals[i];
    if (b.classList.toggle("on")) s.goals.push(g);
    else s.goals = s.goals.filter((x) => x !== g);
    $(".primary").disabled = !s.goals.length;
    return;
  }
  if (step === 6) s.status = statusList[i];
  if (step === 8) s.color = colors[i];
  if (step === 9) s.element = elements[i];
  next();
}
function profile() {
  let [m, d, y] = s.date,
    [h, min, pm] = s.time,
    z = chart.trio[1],
    born = ["Fire", "Earth", "Air", "Water"][z % 4],
    pol = z % 2;
  return (
    bubble(true) + '<div class="profile"><h2>Born under ' + signs[z] + "</h2><small>" +
    (!s.element || s.element === born
      ? born + " by birth, and still drawn to it"
      : born + " by birth. Drawn to " + s.element.toLowerCase()) +
    '</small><div class="row"><div><em>△</em><br>' +
    ["Cardinal", "Fixed", "Mutable"][z % 3] +
    '<small>Modality</small></div><div class="orb"><i class="glyph">' +
    sym(z) +
    "</i></div><div><em>" +
    (pol ? "♀︎" : "♂︎") +
    "</em><br>" +
    (pol ? "Feminine" : "Masculine") +
    "<small>Polarity</small></div></div><details><summary>Your details</summary>" +
    ["Born", "Place", "Heart", "On your mind"]
      .map(
        (v, i) =>
          '<div style="animation-delay:' +
          i * 0.48 +
          's"><b>' +
          v +
          "</b>" +
          [
            months[m - 1].slice(0, 3) +
              " " +
              d +
              ", " +
              y +
              " • " +
              (s.unknown
                ? "Unknown time"
                : (h || 12) +
                  ":" +
                  String(min).padStart(2, "0") +
                  (pm ? " PM" : " AM")),
            place(s.place),
            s.status,
            s.goals.join(", "),
          ][i] +
          "</div>",
      )
      .join("") +
    "</details>" +
    trio() +
    "</div>" +
    "<footer>" + cont("next()", scanFirst ? "Show me my reading" : "Check my palm") + "</footer>"
  );
}
function render(n, how = "go") {
  if (typeof closeVesperaPay === "function") closeVesperaPay();
  // The copy kept for checkout goes once the reader leaves for an earlier screen.
  if (step > 15 && n < 16 && !paid) clearPayCopy();
  if ($("body > dialog").open) $("body > dialog").close();
  // Animated screens are never a destination for Back.
  if (how === "pop") n = { 12: 11, 15: 14 }[n] || n;
  // Nobody who has paid sees the price again.
  if (paid && n === 16) n = 17;
  if (scanFirst) {
    if (at(n) > at(11) && !photo) n = 11;
    if (at(n) > at(2) && !s.date.every(Boolean)) n = 2;
    else if (at(n) > at(4) && !s.place) n = 4;
  } else if (n > 2 && !s.date.every(Boolean)) n = 1;
  else if (n > 4 && !s.place) n = 4;
  else if (n > 11 && !photo) n = 11;
  // A returning member has picked the cover and left an email already.
  if (known && how === "go" && n > 7 && n < 11) n = 11;
  if (again && n === 13) n = 14;
  // Never offer a second checkout to someone who has just paid.
  if (paid && n === 16) n = 17;
  if (n > 5 && s.place && s.date.every(Boolean)) calc();
  const depth = history.state?.d || 0;
  if (how === "pop" || how === "init" || step === n || step === 12 || step === 15)
    history.replaceState({ step: n, d: depth }, "");
  else history.pushState({ step: n, d: depth + 1 }, "");
  if (n > 1) saveAnswers();
  timers.forEach(clearTimeout);
  timers = [];
  stopBar?.()
  stopBar=null
  if(step===1&&n===(scanFirst?11:2))measure('quiz_started')
  if(step===15&&(n===16||paid&&n===17))measure('quiz_completed')
  if(n===9||n===10||scanFirst&&n===11)warmHand()
  if((n===11||n===13)&&!membership.available)loadMembership()
  if(n===16&&!backFromWhop&&!reopen)measure('paywall_viewed')
  if(n<17||!paid)countScreen('s'+n)
  step = n;
  document.body.dataset.step = n;
  if (n === 3) loadPlaces().catch(() => {});

  scrollTo(0, 0);
  main.innerHTML =
    "<header>" +
    (n === 1
      ? '<a class="memberHome" href="/member.html" aria-label="My Vespera" title="My Vespera"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg></a><b>' +
        sigil +
        ' Vespera</b><span></span>'
      : (paid && n === 17
          ? "<span></span>"
          : '<button aria-label="Back" onclick="back()">' + art[5][2] + "</button>") +
        "<b>" +
        sigil +
        " Vespera</b><span>" +
        (n > 11 ? "" : at(n) + (scanFirst && at(n) > 1 ? 0 : 1) + "/11") +
        "</span>") +
    "</header>" +
    (n > 1 && n < 12 ? '<progress max="11" value="' + (at(n) + (scanFirst && at(n) > 1 ? 0 : 1)) + '"></progress>' : "") +
    "<section></section>";
  let box = $("section");
  switch (n) {
    case 1:
      if (scanFirst) {
        box.innerHTML = openHand();
        later(tellLines, 3500);
        break;
      }
      box.innerHTML =
        `<div class="opening"><div class="kicker">✧　Free palm scan · 2 minutes　✧</div><h1>Your birth chart never changes. <em>Your palm does.</em></h1><p class="small">Scan your hand and see what four lines say about how you love, what you want and what you keep putting off.</p></div><div class="intro">${astrolabe()}</div><div class="start"><p>Start here. I am</p><div class="gender">` +
        ["A woman", "A man", "Non-binary"]
          .map(
            (v, i) =>
              '<button onclick="s.gender=' +
              i +
              ';next()"><i>' +
              ["♀", "♂", "⚧"][i] +
              "︎</i>" +
              v +
              "</button>",
          )
          .join("") +
        "</div></div>" + policies;
      requestAnimationFrame(illuminate);
      break;
    case 2:
      let years = range(year - 1899).map((i) => 1900 + i);
      years.splice(101, 0, "Year");
      box.innerHTML =
        (scanFirst
          ? title("Your four lines are in. <em>When were you born?</em>", "We’ll lay them over the sky of that day.")
          : title("When did your story <em>start?</em>", "Set your birthday and watch your sign move into place.")) +
        '<div class="zodiac">' +
        signs
          .map(
            (v, i) => '<div><i class="glyph">' + sym(i) + "</i>" + v + "</div>",
          )
          .join("") +
        '</div><div class="wheels"></div><p id="ageNote" role="status"></p>' +
        footer();
      wheels("date", [
        ["Month", ...months],
        ["Day", ...range(31).map((i) => i + 1)],
        years,
      ]);
      break;
    case 3:
      box.innerHTML =
        title(
          "What time were you <em>born?</em>",
          "The hour sets your rising sign, the side of you strangers meet first. Turn the wheel, or skip it if you’re not sure.",
        ) +
        timeface() +
        '<div class="wheels"></div>' +
        footer(link("I don’t know my birth time", "s.unknown=true;next()"), "s.unknown=false;next()");
      wheels("time", [
        range(12).map((i) => i || 12),
        range(60).map((i) => String(i).padStart(2, "0")),
        ["AM", "PM"],
      ]);
      break;
    case 4:
      box.innerHTML =
        title(
          "Where did you take your <em>first breath?</em>",
          "The same minute shows a different sky over Miami and over Seattle.",
        ) +
        '<input autocomplete="off" placeholder="Start typing your city" aria-label="Birthplace"><div id="matches"></div><div class="geo"></div>' +
        footer();
      let field = $("input");
      $(".geo").innerHTML = globe(s.place || middle);
      if (s.place) field.value = place(s.place);
      else {
        $(".geo small").remove();
        $(".primary").disabled = true;
      }
      field.onfocus = () => field.select();
      field.onkeydown = (e) => {
        if (e.key === "Enter") $("#matches button")?.click();
      };
      field.oninput = async () => {
        let q = field.value.trim(),
          list = $("#matches");
        list.replaceChildren();
        $(".primary").disabled = true;
        if (q.length < 2) return;
        if (typeof cities === "undefined") {
          list.textContent = "Opening the map…";
          try {
            await loadPlaces();
          } catch {
            list.textContent = "The city list didn’t load. Type again to retry.";
            return;
          }
          if (field.value.trim() !== q || !field.isConnected)
            return;
          list.replaceChildren();
        }
        let hits = findCities(q);
        for (let c of hits) {
          let b = document.createElement("button");
          b.textContent = place(c);
          b.onclick = () => {
            s.place = c;
            $(".geo").innerHTML = globe(c);
            field.value = place(c);
            list.replaceChildren();
            $(".primary").disabled = false;
          };
          list.append(b);
        }
        if (!hits.length)
          list.textContent = "No match. Try the nearest bigger city or another spelling.";
      };
      break;
    case 5:
      calc();
      // Replay the animation only for a new birth moment.
      const moment = JSON.stringify([s.date, s.unknown || s.time, s.place]),
        reveal = () => {
          let map = $(".map");
          s.mapped = moment;
          box.innerHTML =
            bubble(false) + '<div style="margin:auto"></div>' + trio() + footer();
          map.classList.add("complete");
          box.children[2].append(map);
        };
      if (s.mapped === moment) {
        box.innerHTML = '<div class="map">' + dial(200, false) + "</div>";
        reveal();
        break;
      }
      box.innerHTML =
        title("Rebuilding the sky <em>you were born under</em>") +
        '<div class="map">' +
        dial(200, true) +
        '</div><div class="stream"><article>' +
        "Pluto Neptune Uranus Saturn Jupiter Mars Venus Mercury Moon Sun"
          .split(" ")
          .map(
            (body, i) =>
              "<b>✧　" + body + " in " + signs[Math.floor(chart.points[9 - i] / 30)] + "</b>",
          )
          .join("") +
        "</article></div>";
      later(reveal, 6200);
      break;
    case 6:
      box.innerHTML = options(
        "Where is your heart <em>right now?</em>",
        statusList,
        [],
        "Your answer changes what your heart line page says.",
      );
      break;
    case 7:
      box.innerHTML = options(
        "What’s been <em>on your mind</em> lately?",
        goals,
        [],
        "Pick as many as you like. Your first pick sets the focus of your reading.",
      );
      $(".primary").disabled = !s.goals.length;
      break;
    case 8:
      box.innerHTML = options(
        "Pick the color of <em>your book</em>",
        colors,
        ["#ef7069", "#f4d367", "#009aff", "#f5ae64", "#00d5bc", "#ac82ff"],
        "Go with the first one you saw. It goes on the cover.",
      );
      break;
    case 9:
      box.innerHTML = options(
        "Where do you go to <em>feel like yourself?</em>",
        ["The ground: forest, mountains", "The water: sea, rain, a long bath", "The fire: sun, candles, a crowd", "The air: wind, heights, open road"],
        [],
        "We’ll compare it with the element you were born under.",
      );
      break;
    case 10:
      box.innerHTML = profile();
      break;
    case 11:
      camera(box);
      break;
    case 12:
      scanPalm();
      break;
    case 13:
      gate();
      break;
    case 14:
      mailing();
      break;
    case 15:
      analyzing();
      break;
    case 16:
      offer();
      break;
    case 17:
      showPhoto(box);
      break;
    case 18:
      report(box);
      break;
  }
}
// The first screen of variant B: the hand from the ad, scanned in front of the visitor.
// palm-map.webp holds the creases found in that photo. The points and lines come from
// our own scanner, head and fate moved onto the crease by hand, as a reader can do.
const demo = {
  points: [[252,550],[160,493],[99,404],[76,320],[51,255],[176,279],[160,175],[156,115],[159,59],[235,272],[232,158],[232,90],[235,32],[288,289],[293,183],[295,119],[297,64],[342,325],[353,242],[358,190],[363,141]],
  lines: [[[231,284],[234,293],[239,301],[244,308],[250,315],[257,320],[264,325],[272,330],[279,334],[287,338],[295,342],[302,345],[310,348],[317,350],[325,351],[332,353],[339,354],[346,355],[352,357],[358,357]],[[148,305],[154,306],[162,308],[172,310],[182,314],[193,320],[204,326],[215,334],[226,341],[237,348],[248,356],[258,363],[268,370],[277,377],[287,384],[296,390],[306,396],[317,402],[326,408],[333,412]],[[165,312],[177,319],[189,327],[199,337],[208,347],[216,359],[222,371],[227,383],[232,395],[236,408],[239,420],[242,432],[246,444],[251,456],[254,469],[254,481],[251,493],[245,503],[237,512],[227,519]],[[250,501],[252,494],[254,484],[256,473],[256,461],[256,449],[256,436],[256,424],[255,414],[255,404],[254,393],[253,381],[252,370],[252,362]]],
  says: [["Heart line", "deep curve", "You feel it first and explain it later."], ["Head line", "long, sloping", "You decide fast, then check it all night."], ["Life line", "wide arc", "You need more room than you ask for."], ["Fate line", "starts mid-palm", "You changed direction once. On purpose."]],
};
function openHand() {
  const colors = ["#ff7cc8", "#ffd45e", "#45f0df", "#c79bff"], when = (y) => (0.35 + (y / 643) * 1.7).toFixed(2);
  const bones = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [0, 17, 18, 19, 20], [5, 9, 13, 17]];
  const mesh = bones.map((b) => `<polyline points="${b.map((i) => demo.points[i]).join(" ")}" style="animation-delay:${when(demo.points[b.at(-1)][1] + 90)}s"/>`).join("");
  const nodes = demo.points.map(([x, y]) => `<g class="node" style="animation-delay:${when(y)}s;transform-origin:${x}px ${y}px"><circle cx="${x}" cy="${y}" r="8"/><circle cx="${x}" cy="${y}" r="2.6"/></g>`).join("");
  const traced = demo.lines.map((l, i) => {
    const d = smooth(l), at = `style="animation-delay:${(2.1 + i * 0.32).toFixed(2)}s"`, end = (p) => `<circle cx="${p[0]}" cy="${p[1]}" r="5.5"/>`;
    return `<g class="traced" stroke="${colors[i]}"><path class="halo" pathLength="1" ${at} d="${d}"/><path class="hue" pathLength="1" ${at} d="${d}"/><path class="light" pathLength="1" ${at} d="${d}"/><path class="spark" pathLength="1" d="${d}"/><g class="ends" style="animation-delay:${(2.7 + i * 0.32).toFixed(2)}s">${end(l[0])}${end(l.at(-1))}</g></g>`;
  }).join("");
  return `<div class="opening"><div class="kicker">✧　Free palm scan · 2 minutes　✧</div><h1>One photo. <em>Four lines.</em></h1><p class="small">Take a photo of your palm. We trace your heart, head, life and fate lines on it and tell you what they say.</p></div>
<div class="intro openHand"><div class="palm" role="img" aria-label="A palm being scanned. Four lines light up on it."><img src="/palm-ad.webp" alt=""><img class="creases" src="/palm-map.webp" alt=""><svg viewBox="0 0 410 643" aria-hidden="true"><g class="mesh">${mesh}${nodes}</g>${traced}</svg><div class="ray"></div></div><div class="says" aria-hidden="true"><small><b></b><i>Example</i></small><p></p></div></div>
<div class="start">${cont("next()", "Scan my palm free")}<p class="fine">Your photo stays on this device unless you choose to save it.</p></div>` + policies;
}
// One line at a time: it brightens on the hand while its meaning shows below.
function tellLines(i = 0) {
  const card = $(".says");
  if (!card) return;
  const [name, shape, text] = demo.says[i];
  document.querySelectorAll(".traced").forEach((g, k) => g.classList.toggle("on", k === i));
  $(".openHand").classList.add("told");
  card.style.setProperty("--line", $(".traced.on").getAttribute("stroke"));
  card.querySelector("b").textContent = name + " · " + shape;
  card.querySelector("p").textContent = text;
  card.animate?.([{ opacity: 0, transform: "translate(-50%,8px)" }, { opacity: 1, transform: "translate(-50%,0)" }], { duration: 420, easing: "ease-out" });
  later(() => tellLines((i + 1) % 4), 3400);
}
start();
function mailing() {
  main.innerHTML = `<article class="mail"><b class="brand"><i class="brandMark" aria-hidden="true"></i>Vespera</b>
<div class="envelope">${art[4].at(-1)}</div>
<h2>A reading tells you.<br><em>Seven days show you.</em></h2>
<h5>INCLUDED WITH YOUR FULL READING</h5>
<ul><li>One small exercise a day, about five minutes</li><li>Built from your own lines, starting with ${(s.goals[0]||'what matters now').toLowerCase()}</li><li>Tick off each day in My Vespera</li></ul>
${cont("s.practice=true;next()", "Add my seven days")}
<button class="skip" onclick="s.practice=false;next()">Just the reading</button>

</article>`;
}
function analyzing(){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const sun=signs[chart.trio[1]],moon=signs[chart.trio[0]]
 main.innerHTML=`<div class="binding"><b>Vespera</b>
 <div class="orrery" aria-hidden="true">
 <svg viewBox="-160 -160 320 320">
 <defs><radialGradient id="halo"><stop stop-color="#7b4447" stop-opacity=".65"/><stop offset="1" stop-color="#381f39" stop-opacity="0"/></radialGradient>
 <radialGradient id="pearl" cx="30%" cy="24%" r="80%"><stop stop-color="#ffefd7"/><stop offset=".49" stop-color="#f2bc8f"/><stop offset="1" stop-color="#71374b"/></radialGradient></defs>
 <circle r="160" fill="url(#halo)"/>
 <g fill="none" stroke="#fdd1ac"><circle r="141" opacity=".27"/><circle r="122" opacity=".42" stroke-dasharray="1 5.388" stroke-width="5"/><circle r="104" opacity=".3"/></g>
 <g class="revolve"><circle cy="-141" r="10" fill="url(#pearl)"/><circle cy="141" r="3" fill="#ffdbad"/></g>
 <g class="revolve reverse"><circle cx="104" r="5" fill="url(#pearl)"/><path d="M-104 -11Q-103 0 -95 0Q-104 1 -104 11Q-105 0 -113 0Q-104 -1 -104 -11" fill="#ffdab6"/></g>
 <g transform="translate(-79 -79) scale(1.975)" class="brandReveal">
 <defs><mask id="crescentReveal" maskUnits="userSpaceOnUse" x="0" y="0" width="80" height="80"><path pathLength="1" d="M25 7.4 A34 34 0 1 0 70.7 23" stroke="white" fill="none" stroke-width="20" stroke-linecap="round"/></mask></defs>
  <defs>
  <linearGradient id="vesperaGold" x1="0" x2=".8" y1="0" y2="1">
   <stop stop-color="#ffbf90"/><stop offset=".43" stop-color="#fff1c8"/><stop offset=".74" stop-color="#f8c298"/><stop offset="1" stop-color="#e99d83"/>
  </linearGradient>
 </defs>
 <g fill="url(#vesperaGold)">
  <path mask="url(#crescentReveal)" d="M25 7.4A35 35 0 1 0 70.7 23C79.8 48.5 58.2 73.6 32 67.9C4.3 61.9 1.8 23.2 25 7.4Z"/>
  <path d="M16 20h21v1.8c-5.3.3-6.1 1.7-4.3 6.1L43 51.6l10.1-24c1.7-4 .2-5.4-4.8-5.8V20h16.3v1.8c-4.3.6-5.7 2-7.9 6.8L41.4 63h-2.2L23.1 27.3c-1.6-3.6-2.8-5-7.1-5.5Z"/>
  <path d="M41 1C42.3 12.6 44.2 15.1 54 17C44.2 18.7 42.3 21.3 41 33C39.7 21.3 37.7 18.7 28 17C37.7 15.1 39.7 12.6 41 1Z"/>
  <circle cx="61" cy="10" r="3"/>
 </g>
</g></svg></div>
 <div><small class="folio">${sun} SUN　✦　${moon} MOON</small>
 <h1>Laying your palm<br><em>over your sky</em></h1>
 <p role="status">Your heart line first…</p></div>
 <button class="link" onclick="render(16)">Skip</button></div>`
 if(!reduced){
  later(()=>$('.binding p').textContent=`Now your ${sun} Sun and ${moon} Moon…`,1150)
  later(()=>$('.binding p').textContent='Your reading is ready…',2240)
 }
 later(next,reduced?150:2950)
}
function previewChapters(){
 const root=$('#excerpt'),paper=root.querySelector('.leaf'),metrics=lineStats()
 const controls=root.querySelectorAll('.leafTabs button')
 let index=0,origin
 const show=i=>{
  index=(i+4)%4
  controls.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===index)))
  paper.querySelector('small').textContent='PAGE '+String(index*2+5).padStart(2,'0')+'   /   40'
  paper.querySelector('h3').textContent='Your '+names[index].toLowerCase()+' line'
  const {hook,lead,secret}=chapterOpening(index,metrics)
  paper.querySelector('.hook').textContent=hook
  paper.querySelector('.lead').textContent=lead
  paper.querySelector('.secret').textContent=secret
  paper.querySelector('aside button').textContent='Keep reading on page '+(index*2+5)
  const canvas=paper.querySelector('canvas'),g=canvas.getContext('2d')
  g.setTransform(2,0,0,2,-64,0)
  g.clearRect(32,0,368,155)
  bookSnapshot(g,0,155,index)
  canvas.setAttribute('aria-label',names[index]+' line on your palm. '+description(metrics[index]))
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   paper.animate?.([{opacity:.55,transform:'perspective(900px) rotateY(-7deg)'},{opacity:1,transform:'none'}],{duration:270,easing:'ease-out'})
 }
 controls.forEach((b,j)=>b.onclick=()=>show(j))
 paper.addEventListener('touchstart',e=>{origin=e.touches.length===1?e.touches[0]:null},{passive:true})
 paper.addEventListener('touchend',e=>{
  if(!origin)return
  const dx=e.changedTouches[0].clientX-origin.clientX,dy=e.changedTouches[0].clientY-origin.clientY
  if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5)show(index+(dx<0?1:-1))
  origin=null
 },{passive:true})
 show(0)
}
function offer() {
 const live=membership.available, sun=signs[chart.trio[1]],moon=signs[chart.trio[0]]
 const focus=s.goals.filter(x=>goals.includes(x))[0]||'What matters now'
 const headline=[
  'What your palm says <em>about how you love</em>',
  'What your palm says <em>about starting over</em>',
  'What your palm says <em>before you say “I do”</em>',
  'What your palm says <em>about love after “I do”</em>',
  'What your palm says <em>about the love you want</em>',
  'What your palm says <em>about you on your own</em>',
  'What your palm says <em>when it’s complicated</em>'
 ][statusList.indexOf(s.status)]||'Your palm reading <em>is ready</em>'
 const match=compare()
 const chapters=[
 ['Your heart line','Do people know when you love them?'],
 ['Your head line','When do you trust your first answer?'],
 ['Your life line','What gives you your energy back?'],
 ['Your fate line','What would you change first?']
 ]
 const sky=moonToday(),goal=weekGoal(s.goals.map(v=>goals.indexOf(v)))
 const label='Open all 40 pages · '+price.first
 closeVesperaPay?.()
 main.innerHTML=`<article class="sale edition">
 <div class="hero night"><b>${sigil} Vespera</b>
 <h1>${headline}</h1>
 <div class="planet"><div class="scanFrame"></div>
 ${['Family & home','Love & bonds','Turning points','Money habits'].map((l,i)=>`<div class="tag t${i}" style="animation-delay:${i*.22+.15}s"><i>${art[3][i]}</i>${l}<small><span>Personal reading</span> ${art[5][0]}</small></div>`).join('')}</div>
 <div class="editionNote"><span>${sym(chart.trio[1])}</span> ${sun} Sun <i>✦</i> <span>${sym(chart.trio[0])}</span> ${moon} Moon</div>
 ${cont("document.getElementById('excerpt').scrollIntoView()",'Start reading')}
 ${link('See the full reading','jumpPlans()')}</div>
 <div id="excerpt">
 <small class="folio">THE FIRST LINES OF FOUR PAGES</small>
 <h2>Your hand, <em>line by line</em></h2>
 <div class="leafTabs" role="group" aria-label="Choose a chapter">${names.map((name,i)=>`<button style="--ink:${lineColors[i]}">${name}</button>`).join('')}</div>
 <article class="leaf"><div><b>Vespera</b><small></small></div>
 <h3></h3><canvas width="736" height="310" role="img"></canvas>
 <p class="hook" aria-live="polite"></p><p class="lead"></p><p class="secret"></p>
 <aside><button type="button" onclick="jumpPlans()"></button></aside></article>
 <div class="threadNote"><small class="folio">WHAT YOUR HAND KEEPS SAYING</small>
 <p>${bookThread(lineStats())}</p>
 <span>It starts in your heart line. It turns on page 31.</span></div>
 </div>
 <div id="plans">
 <h2>The rest is <em>still sealed</em></h2>
 <div class="club planCard">
 ${sealedCard(sym(chart.trio[1]),sym(chart.trio[0]))}
 <h3>40 pages today. <em>More every week.</em></h3>
 <p class="lead">Written for one hand and one sky. Another ${sun} would get a different book.</p>
 <dl class="rhythm">
 <div><dt>Today</dt><dd><b>All 40 pages.</b> How you love, where your strength goes, the moment it turns, and a letter to you.</dd></div>
 <div><dt>This week</dt><dd><b>Seven small moves</b> written for your hand, one a day.</dd></div>
 <div><dt>Every day</dt><dd><b>The Moon next to yours.</b> Your Moon is in ${moon}. Today’s is in ${sky.sign}.</dd></div>
 <div><dt>Every Monday</dt><dd><b>A new practice</b> drawn from your own pages.</dd></div>
 <div><dt>Every 2 weeks</dt><dd><b>A new 40-page reading</b> from a new scan, and what moved since the last one.</dd></div>
 </dl>
 ${live?`<label class="plan"><input id="accept" type="checkbox"><span class="tick"></span><span class="terms"><b>7 days, everything open</b>Then ${price.then} every ${price.every} until you cancel</span><strong>${price.first}</strong></label>
 <p id="saleError" role="alert"></p>
 <p id="payStatus" role="status"></p>
 <div class="pay locked"><div id="wallets"></div><button type="button" id="byCard">Pay by card</button><div id="cardForm" hidden></div></div>
 <button type="button" class="link" id="retryPayment" hidden>Reload payment</button>
 <p class="fine">Only ${price.first} today, tax included. Your wallet may call this week a “free trial”. The ${price.first} is its full price. Your plan renews until you cancel. <a href="/terms.html#cancel" target="_blank" rel="noopener">It’s done online</a>, no calls.</p>
 <p class="fine">By paying you agree to the <a href="/terms.html" target="_blank" rel="noopener">Terms</a> and <a href="/privacy.html" target="_blank" rel="noopener">Privacy Policy</a>, and confirm you’re 18+. Not available in Pennsylvania.</p>`:`<p>New memberships are paused for now. Your free reading is still yours.</p>${cont('render(17)','Open my reading')}<p id="saleError" role="alert"></p>`}</div>
 </div>
 <article class="panel"><small class="folio">01　/　YOUR PALM</small><h2>Four lines, <em>four questions</em></h2>
 <div class="scanFrame"></div>
 ${lineStats().map((row,i)=>`<div class="lineRow" style="--ink:${lineColors[i]}"><b>${chapters[i][0]}</b><small>${description(row)}</small><p>${chapters[i][1]}</p></div>`).join('')}
 ${link('Adjust my lines','render(17)')}</article>
 <article class="panel"><small class="folio">02　/　HAND AND SKY</small><h2>${agreement(match)}</h2>
 <p>Astrology ties a planet to the same part of life as each palm line. Here is where yours agree.</p>
 ${match.map(r=>`<div class="matchRow" style="--ink:${r.color}"><div><b>${r.line} line</b><small>${r.planet}</small></div><span class="verdict ${r.verdict===null?'':r.verdict?'yes':'no'}">${r.word}</span></div>`).join('')}
 ${cont('jumpPlans()','Tell me why')}</article>
 <article class="panel"><small class="folio">03　/　MY VESPERA</small>
 <h2>Your own room, <em>open any hour</em></h2>
 <p>Everything you open is kept in your private library. Sign in from any device.</p>
 <div class="roomTile moonTile"><canvas width="192" height="192" aria-hidden="true"></canvas><div><small>THE SKY TODAY</small><b>${sky.name} in ${sky.sign}</b><p>${sky.light}% lit. Your natal Moon is in ${moon}.</p></div></div>
 <div class="roomTile"><small>THIS WEEK’S PRACTICE · ${weekFocus[goal].toUpperCase()}</small><b>${weekPrompts[goal][0]}</b><p>That’s the first step. The rest comes from your own chapters.</p></div>
 ${s.practice?`<div class="roomTile"><small>YOUR SEVEN DAYS</small><div class="dots">${range(7).map(i=>`<i>${i+1}</i>`).join('')}</div><p>Five minutes a day. Tick off each one as you go.</p></div>`:''}
 <div class="roomTile"><small>YOUR LIBRARY</small><b>Then and now</b><p>Each renewal brings a new scan. We lay it over the last one and show what moved, line by line. Readings are kept for 90 days, your PDFs for good.</p></div></article>
 <div class="answers"><h2>Good questions</h2>
 <details><summary>How is this different from my horoscope?</summary>A horoscope gives everyone with your sign the same text. Vespera measures the four lines in your own photo and reads them with your Sun, Moon and rising sign. Another ${sun} with another hand gets another book.</details>
 <details><summary>How do I open my 40 pages?</summary>They open by themselves. Pay, check your lines, and start reading. You also get a key that opens My Vespera on any other device. Illustrated pages stay in this browser, so download the PDF to keep them.</details>
 <details><summary>What am I paying for after the first week?</summary>A new 40-page reading every 2 weeks, written from a new scan and compared with your last one. Between readings you have the daily Moon, a new practice every Monday and your library.</details>
 <details><summary>How do I cancel?</summary>Open Whop Orders and cancel before the next renewal. You keep access until the end of the period you paid for, and your PDFs for good.</details>
 <details><summary>Who sees my photo?</summary>Nobody but you. It stays on this device, and so do the pages with your palm on them. If you’d like to see your scan on your other devices, you can save it to My Vespera after your reading opens.</details></div>
 ${link('Read my free reading','render(18)')}${link('Start over','reset()')}${policies}
 ${live?`<div class="purchase" hidden>${cont('jumpPlans()',label)}<small>${price.first} for 7 days, then ${price.then} every ${price.every} until you cancel.</small></div>`:''}</article>`
 if(!live)loadMembership().then(()=>{
  if(!membership.available||step!==16||!$('.sale'))return
  const y=scrollY;offer();scrollTo(0,y)
 })
 previewChapters()
 moonDisc($('.moonTile canvas'),sky.phase)
 mountPhoto($('.hero .scanFrame'),false)(1)
 const thumb=$('.panel .scanFrame'), copy=photo.canvas.cloneNode()
 copy.getContext('2d').drawImage(photo.canvas,0,0)
 thumb.append(copy,$('.hero .scanFrame svg').cloneNode(true))
 if(live){
  const form=$('#plans'),bar=$('.purchase')
  const sync=()=>{bar.hidden=form.getBoundingClientRect().bottom>0}
  window.addEventListener('scroll',sync,{passive:true})
  window.addEventListener('resize',sync)
  stopBar=()=>{window.removeEventListener('scroll',sync);window.removeEventListener('resize',sync)}
  sync()
  mountPayment()
 }
}
// The sealed card on the offer: a brand drawing, with the reader's own signs on it.
function sealedCard(sun,moon){
 const ray=(n,a,b)=>range(n).map(i=>{const v=i*2*Math.PI/n,r=i%2?b:b*.86;return `M${(Math.cos(v)*a).toFixed(1)} ${(Math.sin(v)*a).toFixed(1)}L${(Math.cos(v)*r).toFixed(1)} ${(Math.sin(v)*r).toFixed(1)}`}).join('')
 const star=(x,y,r)=>`<path transform="translate(${x} ${y}) scale(${r})" d="M0-10C.9-2.2 2.2-.9 10 0C2.2.9.9 2.2 0 10C-.9 2.2-2.2.9-10 0C-2.2-.9-.9-2.2 0-10Z"/>`
 const card=(turn,fill)=>`<g transform="translate(${turn*1.2} 9) rotate(${turn} 150 264)"><rect x="66" y="16" width="168" height="248" rx="14" fill="${fill}" stroke="#d9a483" stroke-opacity=".55"/><rect x="74" y="24" width="152" height="232" rx="9" fill="none" stroke="#d9a483" stroke-opacity=".28"/></g>`
 return `<svg class="sealed" viewBox="0 0 300 294" aria-hidden="true">
 <defs>
 <linearGradient id="sGold" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="#fff0c9"/><stop offset=".5" stop-color="#f8c298"/><stop offset="1" stop-color="#d98f76"/></linearGradient>
 <radialGradient id="sNight" cx=".5" cy=".55" r=".75"><stop stop-color="#6d3552"/><stop offset=".5" stop-color="#36203f"/><stop offset="1" stop-color="#170f1f"/></radialGradient>
 <radialGradient id="sGlow"><stop stop-color="#ffe6b4" stop-opacity=".95"/><stop offset=".3" stop-color="#ffb67c" stop-opacity=".5"/><stop offset="1" stop-color="#ff9a6a" stop-opacity="0"/></radialGradient>
 <clipPath id="sClip"><rect x="66" y="16" width="168" height="248" rx="14"/></clipPath>
 </defs>
 ${card(-9,'#2a1a30')}${card(9,'#2a1a30')}
 <rect x="66" y="16" width="168" height="248" rx="14" fill="url(#sNight)"/>
 <g clip-path="url(#sClip)"><path transform="translate(150 158)" d="${ray(56,42,128)}" stroke="#f3bd93" stroke-opacity=".3" stroke-width=".8"/></g>
 <rect x="66" y="16" width="168" height="248" rx="14" fill="none" stroke="url(#sGold)" stroke-width="1.6"/>
 <rect x="73" y="23" width="154" height="234" rx="9" fill="none" stroke="url(#sGold)" stroke-opacity=".6" stroke-width=".8"/>
 <g transform="translate(-6.300 26) scale(.98)"><path d="${'M135 208L133 182Q116 158 111 139Q103 128 105 117L102 108Q103 100 110 105Q116 109 122 131Q128 144 132 131Q136 120 136 101L137 65Q138 56 145 60Q148 62 148 72L149 110Q152 119 155 108L162 59Q164 50 171 55Q174 56 172 71L168 111Q168 116 171 113L183 65Q187 58 193 64Q195 67 192 76L182 120Q182 127 186 122L200 87Q205 80 210 86Q211 88 209 95L195 136Q193 158 181 181L179 208'}Z" fill="#1c1226" stroke="url(#sGold)" stroke-width="1.7" stroke-linejoin="round"/></g>
 <circle class="keyGlow" cx="150" cy="176" r="48" fill="url(#sGlow)"/>
 <path transform="translate(0 10)" d="M150 146a12.500 12.500 0 0 1 6.600 23.100L161 190H139L143.400 169.100A12.500 12.500 0 0 1 150 146Z" fill="#fff3d2"/>
 <g fill="url(#sGold)">${star(91,50,.75)}${star(212,196,.6)}${star(86,176,.45)}${star(207,46,.4)}</g>
 <path transform="translate(150 50) rotate(-28)" d="M-4-11A11 11 0 1 0 8 7A9 9 0 0 1-4-11Z" fill="url(#sGold)"/>
 <g fill="#ffdcb4" font-size="15" text-anchor="middle" style="font-family:S,serif"><text x="91" y="247">${sun}</text><text x="209" y="247">${moon}</text></g>
 </svg>`
}
function jumpPlans() {
  $("#plans").scrollIntoView({ behavior: "smooth" });
}
var closeVesperaPay
const payStorage='vespera.checkout.v1'
function clearPayCopy(){
  for(const store of ['localStorage','sessionStorage'])try{window[store].removeItem(payStorage)}catch{}
}
function savePayCopy(id){
  const {gender,date,time,place,unknown,status,goals,color,element,practice,email}=s
  const curves=photo.curves.map(points=>({points,weak:!!points.weak,adjusted:!!points.adjusted}))
  const quiz={gender,date,time,place,unknown,status,goals,color,element,practice,email}
  // Any tab of this browser can finish a paid reading. Large photos can exceed the
  // quota, so step the quality down, then keep the copy in this tab only.
  clearPayCopy()
  let failure
  for(const store of ['localStorage','sessionStorage'])for(const quality of [.95,.8,.6])try{
    return window[store].setItem(payStorage,JSON.stringify({
      id,expires:Date.now()+86400000,quiz,image:photo.canvas.toDataURL('image/jpeg',quality),pts:photo.pts,curves
    }))
  }catch(e){failure=e}
  throw failure
}
function paymentNotice(message,withOrders=true){
  const note=document.createElement('div')
  note.className='club'
  note.setAttribute('role','status')
  note.textContent=message+' '
  main.prepend(note)
  scrollTo(0,0)
  if(!withOrders)return
  const orders=document.createElement('a')
  orders.href='https://whop.com/@me/settings/orders/'
  orders.target='_blank'
  orders.rel='noopener'
  orders.textContent='Get my key'
  note.append(orders)
}
function payCopy(){
  for(const store of ['localStorage','sessionStorage'])try{
    const copy=JSON.parse(window[store].getItem(payStorage))
    if(copy?.expires>Date.now())return copy
    window[store].removeItem(payStorage)
  }catch{}
  return null
}
// Bring back the photo and answers this browser held when the buyer left to pay.
// They stay saved until the paid reading is written.
async function restoreScan(id){
  const copy=payCopy()
  if(!copy||id&&copy.id!==id||!copy.image.startsWith('data:image/jpeg;base64,'))throw Error()
  const img=new Image()
  img.src=copy.image
  await Promise.all([img.decode(),membershipLoaded])
  const canvas=document.createElement('canvas')
  canvas.width=img.width
  canvas.height=img.height
  canvas.getContext('2d').drawImage(img,0,0)
  const curves=copy.curves.map(c=>Object.assign(c.points,{weak:c.weak,adjusted:c.adjusted}))
  Object.assign(s,copy.quiz)
  s.goals=s.goals.filter(x=>goals.includes(x))
  calc()
  photo={canvas,curves,pts:copy.pts}
}
const paidNotice='You’re in. All 40 pages are opening now.'
// Paid, but this browser has no photo: My Vespera opens the reading from the saved numbers.
async function openInLibrary(){
  paymentNotice('Your payment is in. Opening your reading…',false)
  const key=await purchase?.ready
  if(step!==1)return
  if(key)return location.replace('/member.html#access='+encodeURIComponent(key))
  main.querySelector('.club')?.remove()
  paymentNotice('Your payment is safe, but we couldn’t open your reading here. Tap the link in your Vespera email. Please don’t pay again.')
}
async function recoverCheckout(){
  const query=checkoutReturn
  const id=query.get('vespera_return')
  const waiting=readClaim()
  if(waiting?.from)window.visitSource=waiting.from
  if(!backFromWhop){
    payCopy() // Drops an expired one.
    if(accessFromLink){
      // My Vespera sent the reader here, and this browser still has the paid scan.
      if(payCopy())try{await restoreScan();render(18);paymentNotice(paidNotice,false)}catch{}
      return
    }
    if(reopen&&!waiting?.payment){
      try{await restoreScan();if(step<12)render(reopen,'init')}catch{}
      reopen=0
    }
    // Paid earlier in this browser, but the reading was never written.
    if(waiting?.payment)claimPurchase(waiting.secret,waiting.payment)
    else{
      const from=step,key=await findOrder()
      if(!key)return
      if(step!==from)return openOrder(key)
      openOrder(key)
      countScreen('paid')
    }
    const from=step
    try{
      await restoreScan()
      if(step!==from)return
      render(18)
      paymentNotice(paidNotice,false)
    }catch{
      if(step===1)await openInLibrary()
    }
    return
  }
  const outcome=query.get('status'),payment=query.get('payment')||query.get('payment_id')||''
  const declined=outcome==='failed'||outcome==='canceled'
  const matched=!declined&&/^pay_\w+$/.test(payment)&&!!waiting&&(!id||waiting.id===id)
  const claiming=matched||!declined&&readOrders().length>0
  if(declined&&waiting?.id===id)writeClaim(null)
  if(matched){
    writeClaim({...waiting,payment})
    claimPurchase(waiting.secret,payment)
  }else if(claiming){
    const ready=findOrder(12)
    paid=true
    purchase={payment:'found',key:'',ready}
    ready.then(key=>{if(key)purchase.key=key})
  }
  if(claiming&&['succeeded','success'].includes(outcome)&&!waiting?.counted)countScreen('paid')
  try{
    await restoreScan(id)
    if(step!==1)return
    paid=!declined
    if(declined){
      render(16)
      jumpPlans()
      $('#saleError').textContent='That payment didn’t go through. Check Whop Orders before you try again. Your reading is still here.'
    }else{
      render(claiming?18:17)
      if(claiming)paymentNotice(paidNotice,false)
      else paymentNotice('Your key is in your Whop order. Copy it, check your lines below, then paste it on the next screen to open all 40 pages.')
    }
  }catch{
    reset()
    if(claiming)await openInLibrary()
    else paymentNotice('We couldn’t bring this scan back. If you already paid, don’t pay again. Open the link in your Vespera email, or scan your palm once more and use the key from your order.')
  }
}
recoverCheckout()

// Whop fills the Apple Pay sheet with "Total" where Apple expects the business name,
// and calls the paid first week a free trial. Put the name and the real first price there.
// This is display only: the amount charged is the total, and it stays as Whop sent it.
// Anything unexpected keeps Whop's own text.
function nameApplePay(name){
  const Native=window.ApplePaySession
  if(typeof Native!=='function'||Native.named)return
  const label=line=>line?.label==='Total'?{...line,label:name}:line
  const terms=(plan,total,currency)=>{
    const trial=plan?.trialBilling,days=trial?.recurringPaymentIntervalCount
    if(!(total?.amount>0)||trial?.label!=='Free trial'||+trial.amount!==0||trial.recurringPaymentIntervalUnit!=='day'||!(days>1))return plan
    const next={...plan,trialBilling:{...trial,label:`First ${days} days`,amount:total.amount}}
    const renewal=/^(.+) after a \d+-day free trial$/.exec(plan.billingAgreement)?.[1]
    if(renewal){
      if(currency==='USD')next.billingAgreement=`$${total.amount} for the first ${days} days, then ${renewal}`
      else delete next.billingAgreement
    }
    return next
  }
  const rewrite=(source,totalKey,planKey,total,currency)=>{
    if(!source)return source
    const next={...source}
    if(source[totalKey])next[totalKey]=label(source[totalKey])
    if(source[planKey])next[planKey]=terms(source[planKey],source[totalKey]||total,currency)
    return next
  }
  try{
    window.ApplePaySession=new Proxy(Native,{
      get:(target,key)=>key==='named'||Reflect.get(target,key),
      construct(target,[version,request,...rest]){
        const session=new target(version,rewrite(request,'total','recurringPaymentRequest',null,request?.currencyCode),...rest)
        // The sheet asks for the total again when the buyer changes a card or an address.
        for(const step of ['completePaymentMethodSelection','completeShippingContactSelection','completeShippingMethodSelection','completeCouponCodeChange'])try{
          const send=session[step]
          if(typeof send==='function')session[step]=(update,...more)=>send.call(session,update&&typeof update==='object'?rewrite(update,'newTotal','newRecurringPaymentRequest',request.total,request.currencyCode):update,...more)
        }catch{}
        return session
      }
    })
  }catch{}
}
function loadWhopElements(){
  nameApplePay('Vespera')
  if(window.WhopElements)return Promise.resolve()
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='https://cdn.whop.com/elements/amber/elements.js'
    script.dataset.whopElements=''
    const timer=setTimeout(failed,15000)
    function failed(){clearTimeout(timer);script.remove();reject(Error('SDK unavailable'))}
    script.onerror=failed
    script.onload=()=>{clearTimeout(timer);if(window.WhopElements)resolve();else failed()}
    document.head.append(script)
  })
}
// Wallet buttons sit under the price and the card form opens on request. Both stay
// locked until the reader picks the plan, which carries the renewal terms.
const payTheme={appearance:'dark',accentColor:'orange'},gone={display:'none'}
const cardLook={theme:payTheme,classes:{
  'whop-CheckoutPayButton':{backgroundColor:'#ffd0a6',color:'#2a1827',borderRadius:'18px'},
  'whop-CheckoutTotal':{color:'#ffcfac'},
  'whop-CheckoutExpress':gone,'whop-CheckoutExpressDivider':gone,'whop-CheckoutCompanyPurchase':gone
}}
async function mountPayment(){
  const box=$('.pay')
  if(!box||closeVesperaPay)return
  const wallets=$('#wallets'),card=$('#cardForm'),byCard=$('#byCard'),status=$('#payStatus'),retry=$('#retryPayment'),agree=$('#accept')
  let handles=[],order,attempt=0
  const drop=()=>{handles.forEach(h=>{try{h.destroy()}catch{}});handles=[]}
  // Back from Whop's own page with the paywall still open: the order may be paid already.
  const recheck=async()=>{
    if(document.visibilityState!=='visible'||paid)return
    const key=await findOrder()
    if(!key||paid||!box.isConnected)return
    openOrder(key)
    countScreen('paid')
    render(18)
    paymentNotice(paidNotice,false)
  }
  addEventListener('pageshow',recheck)
  document.addEventListener('visibilitychange',recheck)
  closeVesperaPay=()=>{
    closeVesperaPay=null
    removeEventListener('pageshow',recheck)
    document.removeEventListener('visibilitychange',recheck)
    attempt++
    drop()
  }
  const seen=new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting)){seen.disconnect();countScreen('plan')}
  })
  seen.observe(box)
  // Did the visitor who ticked the plan have Apple Pay or Google Pay on screen?
  const ways=()=>{
    if(!agree.checked)return
    if(box.classList.contains('noWallet'))countScreen('nowallet')
    else if(box.classList.contains('ready'))countScreen('wallet')
  }
  const lock=()=>{
    wallets.inert=card.inert=!agree.checked
    box.classList.toggle('locked',!agree.checked)
    if(!agree.checked)return
    agree.closest('label').classList.remove('missing')
    if(status.dataset.ask){delete status.dataset.ask;status.textContent=''}
    countScreen('form')
    ways()
    measure('checkout_started')
  }
  agree.onchange=lock
  lock()
  box.onclick=e=>{
    if(!agree.checked){
      // Wanted to pay, but the plan above was not ticked yet.
      countScreen('tap')
      agree.closest('label').classList.add('missing')
      status.dataset.ask='1'
      status.textContent='Tap your 7 days above, then pay.'
      agree.closest('label').scrollIntoView({block:'center',behavior:'smooth'})
    }else if(e.target===byCard)openCard()
  }
  retry.onclick=open
  open()
  // One order for both ways to pay: whichever finishes carries the same mark.
  async function prepare(){
    const res=await fetch('/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(12000)})
    if(!res.ok)throw Error()
    const {plan,link}=await res.json()
    if(!/^plan_[a-zA-Z0-9]+$/.test(plan))throw Error()
    const hex=bytes=>[...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,'0')).join('')
    const id=crypto.randomUUID(),secret=hex(crypto.getRandomValues(new Uint8Array(32)))
    const mark=hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(secret)))
    return {sold:/^ch_[a-zA-Z0-9]+$/.test(link)?{checkoutConfiguration:link}:{plan},id,secret,mark}
  }
  function checkout(current,appearance,onReady){
    const active=()=>box.isConnected&&attempt===current,{sold,id,secret,mark}=order
    const handle=window.WhopElements().checkout.create({
      ...sold,locale:'en',appearance,metadata:{vespera_claim:mark},returnUrl:location.origin+'/quiz-palm?vespera_return='+id,
      onLoadingChange(loading){if(active()&&!loading)onReady()},
      onComplete(result){
        if(!active()||result?.result!=='payment')return
        status.textContent='Payment received. Opening your reading…'
        status.scrollIntoView({block:'center'})
        paid=true
        countScreen('paid')
        const matched=/^pay_\w+$/.test(result.paymentId||'')
        if(matched){
          writeClaim({id,secret,from:visitSource,counted:true,payment:result.paymentId,until:Date.now()+86400000})
          claimPurchase(secret,result.paymentId)
        }
        // Whop leaves this page only after an off-site step such as bank approval.
        setTimeout(()=>{
          if(!active())return
          render(matched?18:17)
          if(matched)paymentNotice(paidNotice,false)
          else paymentNotice('Your key is in your Whop order. Copy it, check your lines below, then paste it on the next screen to open all 40 pages.')
        },1600)
      }
    })
    handles.push(handle)
    return handle
  }
  function failed(message){
    countScreen('payerr')
    drop()
    clearPayCopy()
    order=null
    card.hidden=true
    byCard.hidden=true
    retry.hidden=false
    status.textContent=message
  }
  async function open(){
    const current=++attempt,active=()=>box.isConnected&&attempt===current
    drop()
    clearPayCopy()
    retry.hidden=true
    byCard.hidden=false
    byCard.disabled=true
    card.hidden=true
    wallets.replaceChildren()
    box.classList.remove('noWallet','ready')
    status.textContent=''
    let message='Payment isn’t available right now and you haven’t been charged. Please try again in a few minutes.'
    try{
      const next=await prepare()
      if(!active())return
      order=next
      message='This tab needs temporary storage to keep your photo during checkout. Allow site storage and try again.'
      savePayCopy(order.id)
      writeClaim({id:order.id,secret:order.secret,from:visitSource,until:Date.now()+86400000})
      rememberOrder(order.secret)
      // Only the numbers a reading is written from. They let it open on any device after payment.
      fetch('/api/pending',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({mark:order.mark,facts:facts()})}).catch(()=>{})
      message='Payment didn’t load. Check your connection or content blocker and try again.'
      await loadWhopElements()
      if(!active())return
      byCard.disabled=false
      // A phone without a wallet gets no button here, so the card becomes the main one.
      // Whop can take seconds to draw the button, so follow its size instead of asking once.
      const shown=()=>(wallets.firstElementChild?.offsetHeight||0)>=30
      const follow=()=>{if(!active()||!shown())return;box.classList.remove('noWallet');box.classList.add('ready');ways()}
      const giveUp=()=>{if(!active()||shown())return;box.classList.add('noWallet');ways()}
      checkout(current,{theme:payTheme},follow)
        .create('expressCheckout',{layout:'vertical',onReady:follow,onError:giveUp}).mount('#wallets')
      const size=new ResizeObserver(()=>shown()?follow():setTimeout(()=>{if(box.classList.contains('ready'))giveUp()},1500))
      new MutationObserver((_,watch)=>{if(!active()){watch.disconnect();size.disconnect()}else if(wallets.firstElementChild)size.observe(wallets.firstElementChild)}).observe(wallets,{childList:true})
      if(wallets.firstElementChild)size.observe(wallets.firstElementChild)
      setTimeout(giveUp,4500)
    }catch{
      if(active())failed(message)
    }
  }
  function openCard(){
    if(!order||!card.hidden)return
    countScreen('card')
    const current=attempt
    byCard.hidden=true
    card.hidden=false
    card.classList.add('loading')
    card.replaceChildren()
    const slow=setTimeout(()=>{if(attempt===current&&box.isConnected){status.textContent='Still loading? Check your connection, then reload payment.';retry.hidden=false}},20000)
    try{
      // Whop asks for an emailed code when an address is prefilled, so the box stays empty.
      checkout(current,cardLook,()=>{clearTimeout(slow);card.classList.remove('loading');retry.hidden=true}).create('checkout').mount('#cardForm')
      card.scrollIntoView({block:'start',behavior:'smooth'})
    }catch{
      clearTimeout(slow)
      failed('Payment didn’t load. Check your connection or content blocker and try again.')
    }
  }
}
