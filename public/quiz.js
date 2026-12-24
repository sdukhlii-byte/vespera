const policies='<div class="policies"><a href="/">Home</a><a href="#cookie-settings" data-cookies>Cookies</a><a href="/member.html" target="_blank" rel="noopener">My Vespera</a><a href="/privacy.html" target="_blank" rel="noopener">Privacy</a><a href="/terms.html" target="_blank" rel="noopener">Terms & refunds</a><a href="/terms.html#cancel" target="_blank" rel="noopener">Cancel</a></div>'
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
const funnelEvents=new Set()
function measure(name){
 if(funnelEvents.has(name))return
 funnelEvents.add(name)
 try{if(window.vesperaAnalytics)window.whop?.track(name)}catch{}
}
function reset() {
  funnelEvents.clear()
  s = {
    gender: 0,
    date: [0, 0, 0],
    time: [0, 0, 0],
    place: ["Valencia", "ES", 39.47, -0.38, "Valencian Community"],
    goals: [],
  };
  photo = null;
  render(1);
}
const later = (fn, ms) => timers.push(setTimeout(fn, ms)),
  cont = (action = "next()", label = "Continue") =>
    '<button class="primary" onclick="' + action + '">' + label + "</button>",
  footer = (before = "", action, after = "") =>
    "<footer>" + before + cont(action) + after + "</footer>",
  link = (text, action) =>
    '<button class="link" onclick="' + action + '">' + text + "</button>",
  title = (a, b = "") => "<h2>" + a + "</h2>" + (b ? "<p>" + b + "</p>" : ""),
  next = () => render(step + 1);
function menu() {
  $("dialog").innerHTML =
    title(
      "About Vespera",
      "Your palm photo stays on this device. Your birth chart is calculated in your browser. Readings are intended for reflection and entertainment.",
    ) +
    policies + link("Restart", "this.closest('dialog').close();reset()") +
    cont("this.closest('dialog').close()", "Close");
  $("dialog").showModal();
}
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
    [, , lat, lon] = s.place,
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
const country = new Intl.DisplayNames(["en"], { type: "region" }),
  place = (c) => [c[0], c[4], country.of(c[1])].filter(Boolean).join(", ");
function wheels(type, arr) {
  let parent = $(".wheels"),
    values = s[type],
    date = type === "date";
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
    if (!date) return updateClock(values);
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
    $(".primary").disabled =
      !values.every(Boolean) || new Date(y + 18, m - 1, values[1]) > new Date() || new Date(y,m-1,values[1]).getMonth()!==m-1;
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
    el.onscroll = () =>
      change(
        Math.max(0, Math.min(arr[j].length - 1, Math.round(el.scrollTop / 44))),
      );
    el.onclick = (e) => {
      if (e.target.dataset.v) {
        let i = +e.target.dataset.v;
        el.scrollTop = i * 44;
        change(i);
      }
    };
    change(idx);
  });
}
function trio() {
  return (
    '<div class="signs">' +
    chart.trio
      .map(
        (v, i) =>
          "<div><i>" +
          sym(v) +
          "</i><b>" +
          signs[v] +
          "</b><small>" +
          [
            "Moon Sign",
            "Sun Sign",
            s.unknown ? "Estimated Ascendant" : "Ascendant",
          ][i] +
          "</small></div>",
      )
      .join("") +
    "</div>"
  );
}
function bubble(end) {
  return (
    '<div class="bubble">Your chart shows a <em>rare spark</em> — let’s ' +
    (end ? "uncover how you can use this power!" : "discover your best match") +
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
    "Looking for a soulmate",
    "Single",
    "It’s complicated",
  ],
  goals = [
    "Family harmony",
    "Career",
    "Daily routines",
    "Getting married",
    "Traveling the world",
    "Education",
    "Friends",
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
    pol = z % 2;
  return (
    '<div id="speech"></div><div class="profile"><h2>You</h2><small>' +
    ["Woman", "Man", "Non-binary"][s.gender] +
    " • " +
    signs[z] +
    " • " +
    ["Fire", "Earth", "Air", "Water"][z % 4] +
    '</small><div class="row"><div><em>△</em><br>' +
    ["Cardinal", "Fixed", "Mutable"][z % 3] +
    '<small>Modality</small></div><div class="orb"><i class="glyph">' +
    sym(z) +
    "</i></div><div><em>" +
    (pol ? "♀" : "♂") +
    "</em><br>" +
    (pol ? "Feminine" : "Masculine") +
    "<small>Polarity</small></div></div><details open><summary>Your Details</summary>" +
    ["Birth", "Place", "Status", "Goals"]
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
    footer()
  );
}
function render(n) {
  if (typeof closeVesperaPay === "function") closeVesperaPay();
  timers.forEach(clearTimeout);
  timers = [];
  stopBar?.()
  stopBar=null
  if(step===1&&n===2)measure('quiz_started')
  if(step===15&&n===16)measure('quiz_completed')
  if(n===16&&!checkoutReturn.has('vespera_return'))measure('paywall_viewed')
  step = n;
  document.body.dataset.step = n;
  if (n === 3) loadPlaces().catch(() => {});

  scrollTo(0, 0);
  main.innerHTML =
    "<header>" +
    (n === 1
      ? '<a class="memberHome" href="/member.html" aria-label="My Vespera" title="My Vespera"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg></a><b>' +
        sigil +
        ' Vespera</b><button aria-label="Menu" onclick="menu()">' +
        art[5][1] +
        "</button>"
      : '<button aria-label="Back" onclick="render(' +
        (n - 1) +
        ')">' +
        art[5][2] +
        "</button><b>" +
        sigil +
        " Vespera</b><span>" +
        Math.min(n, 11) +
        "/11</span>") +
    "</header>" +
    (n > 1 ? '<progress max="11" value="' + n + '"></progress>' : "") +
    "<section></section>";
  let box = $("section");
  switch (n) {
    case 1:
      box.innerHTML =
        `<div class="opening"><div class="kicker">✧　1-minute reading　✧</div><h1>Your palm &amp; sky<br><em>personal reading</em></h1><p class="small">Explore your palm lines and birth chart for reflection and entertainment. Ages 18+.</p></div><div class="intro">${astrolabe()}</div><div class="start"><p>Select your gender to start</p><div class="gender">` +
        ["Female", "Male", "Non-binary"]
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
        title(
          "When’s your birthday?",
          "Your birthday helps us calculate your chart. You must be 18 or older.",
        ) +
        '<div class="zodiac">' +
        signs
          .map(
            (v, i) => '<div><i class="glyph">' + sym(i) + "</i>" + v + "</div>",
          )
          .join("") +
        '</div><div class="wheels"></div>' +
        cont();
      wheels("date", [
        ["Month", ...months],
        ["Day", ...range(31).map((i) => i + 1)],
        years,
      ]);
      break;
    case 3:
      box.innerHTML =
        title(
          "Do you know your birth time?",
          "This helps us find out where planets were placed in the sky at the moment of your birth",
        ) +
        timeface() +
        '<div class="wheels"></div>' +
        link("I don’t remember", "s.unknown=true;next()") +
        cont("s.unknown=false;next()");
      wheels("time", [
        range(12).map((i) => i || 12),
        range(60).map((i) => String(i).padStart(2, "0")),
        ["AM", "PM"],
      ]);
      break;
    case 4:
      box.innerHTML =
        title(
          "Where were you born?",
          "We use the local time zone and location to calculate your chart.",
        ) +
        '<input autocomplete="off" placeholder="Your birthplace"><div id="matches"></div><div class="geo"></div>' +
        footer();
      let field = $("input");
      $(".geo").innerHTML = globe(s.place);
      field.value = place(s.place);
      field.onfocus = () => field.select();
      field.oninput = async () => {
        let q = field.value.toLowerCase().trim(),
          list = $("#matches");
        list.replaceChildren();
        $(".primary").disabled = true;
        if (q.length < 2) return;
        if (typeof cities === "undefined") {
          list.textContent = "Loading cities…";
          try {
            await loadPlaces();
          } catch {
            list.textContent = "Could not load cities. Type again to retry.";
            return;
          }
          if (field.value.toLowerCase().trim() !== q || !field.isConnected)
            return;
          list.replaceChildren();
        }
        let hits = cities
          .filter((c) => c[0].toLowerCase().startsWith(q))
          .sort((a, b) => a[0].length - b[0].length);
        for (let c of hits.slice(0, 12)) {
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
          list.textContent = "Try a nearby city or a different spelling.";
      };
      break;
    case 5:
      calc();
      box.innerHTML =
        title("Mapping your birth chart...") +
        '<div class="map">' +
        dial(200, true) +
        '</div><div class="stream"><article>' +
        [
          "🔮 Your inner self",
          "💓 Your emotional side",
          "👤 Your outer self",
          "🧠 Your intellectual side",
          "❤ Your approach to love",
          "💪 Your strengths",
          "🚀 Your changes",
          "🧩 Your challenges",
          "🧭 Your approach to life",
          "🦋 Your transformations",
          "🌙 Your intuition and dreams",
        ]
          .map((x) => "<b>✧　" + x.slice(x.indexOf(" ") + 1) + "</b>")
          .join("") +
        "</article></div>";
      later(() => {
        let map = $(".map");
        box.innerHTML =
          bubble(false) + '<div style="margin:auto"></div>' + trio() + cont();
        map.classList.add("complete");
        box.children[2].append(map);
      }, 8100);
      break;
    case 6:
      box.innerHTML = options(
        "Tell us about your current <em>relationship status</em>",
        statusList,
        ["💕", "💔", "🥰", "💍", "💫", "😌", "🤔"],
      );
      break;
    case 7:
      box.innerHTML = options(
        "What are your <em>goals</em> for the future?",
        goals,
        ["❤️", "💼", "💊", "💍", "🌎", "🎓", "👥", "👩‍🍼"],
      );
      $(".primary").disabled = !s.goals.length;
      break;
    case 8:
      box.innerHTML = options(
        "Which of the following <em>colors</em> do you prefer?",
        colors,
        ["#ef7069", "#f4d367", "#009aff", "#f5ae64", "#00d5bc", "#ac82ff"],
        "Pick the shade that feels right today.",
      );
      break;
    case 9:
      box.innerHTML = options(
        "Which <em>element of nature</em> do you like the best?",
        elements,
        ["♧", "≋", "♨", "◎"],
        "Choose the one that draws you in.",
      );
      break;
    case 10:
      box.innerHTML = profile();
      later(() => {
        $("details").open = false;
        $("#speech").innerHTML = bubble(true);
      }, 3600);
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
reset();
function mailing() {
  main.innerHTML = `<article class="mail"><b class="brand"><i class="brandMark" aria-hidden="true"></i>Vespera</b>
<div class="envelope"><svg viewBox="0 0 80 80" fill="none" stroke="#44ebea" stroke-width="2"><rect x="19" y="26" width="42" height="28" rx="3"/><path d="M20 28L40 43L60 28"/></svg></div>
<h2>Add a seven-day practice to your member edition?</h2>
<h5>YOUR WEEK INCLUDES</h5>
<ul><li>Seven daily exercises in My Vespera</li><li>Questions based on your reading</li><li>Progress saved as you go</li></ul>
${cont("s.practice=true;next()", "Include the practice")}
<button class="skip" onclick="s.practice=false;next()">One reflection instead</button>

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
 <h1>Preparing your<br><em>personal edition</em></h1>
 <p role="status">Gathering your palm lines…</p></div>
 <button class="link" onclick="render(16)">Skip animation</button></div>`
 if(!reduced){
  later(()=>$('.binding p').textContent='Pairing your palm with your birth chart…',1150)
  later(()=>$('.binding p').textContent='Your first pages are ready',2240)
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
  paper.querySelector('small').textContent='PAGE 0'+(index+5)+'   /   22'
  paper.querySelector('h3').textContent='Your '+names[index].toLowerCase()+' line'
  paper.querySelector('p').textContent=chapterOpening(index,metrics)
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
 const focus=s.goals.filter(x=>goals.includes(x))[0]||'Personal growth'
 const chapters=[
 ['Your heart line','How do you show someone you care?'],
 ['Your head line','When do you trust your first instinct?'],
 ['Your life line','Which routines leave you feeling restored?'],
 ['Your fate line','What would you choose to change next?']
 ]
 const label=live?'Unlock my reading · $4.99':'Open my reading'
 const renewal='Then $19.99 every 30 days until canceled. Tax may apply.'
 main.innerHTML=`<article class="sale edition">
 <div class="hero night"><b>${sigil} Vespera</b>
 <h1>Your palm reading<br><em>is ready</em></h1>
 <div class="planet"><div class="scanFrame"></div>
 ${['Love & bonds','Your direction','Turning points','Money habits'].map((l,i)=>`<div class="tag t${i}" style="animation-delay:${i*.22+.15}s"><i>${art[3][i]}</i>${l}<small><span>Personal reading</span> ${art[5][0]}</small></div>`).join('')}</div>
 <div class="editionNote"><span>${sym(chart.trio[1])}</span> ${sun} Sun <i>✦</i> <span>${sym(chart.trio[0])}</span> ${moon} Moon</div>
 ${cont("document.getElementById('excerpt').scrollIntoView()",'Read my preview')}
 ${link('View membership','jumpPlans()')}</div>
 <div id="excerpt">
 <small class="folio">INSIDE YOUR REPORT</small>
 <h2>Read your <em>first lines</em></h2>
 <div class="leafTabs" role="group" aria-label="Choose a chapter">${names.map((name,i)=>`<button style="--ink:${lineColors[i]}">${name}</button>`).join('')}</div>
 <article class="leaf"><div><b>Vespera</b><small></small></div>
 <h3></h3><canvas width="736" height="310" role="img"></canvas>
 <p aria-live="polite"></p>
 <aside>✧　CHAPTER EXCERPT</aside></article>
 <div class="leafNote">Your complete chapters include a personal reading and a question to reflect on.</div>
 </div>
 <div id="plans">
 <small class="folio">YOUR PERSONAL EDITION</small>
 <h2>Your report and<br><em>member library</em></h2>
 <div class="club planCard">
 ${live?`<div class="ticket"><div><b>My Vespera</b><small>First 7 days</small></div><strong>$4.99</strong></div>`:''}
 <ul><li><b>Today</b> · Read your 22-page palm &amp; birth chart report online. Keep a PDF if you like.</li><li><b>Every day</b> · See the Moon’s phase and sign alongside your ${moon} Moon.</li><li><b>Every Monday</b> · A new guided exercise based on your reading and goals.</li><li><b>Every renewal</b> · Create another report. Revisit up to 90 days of chapters while subscribed.</li></ul>
 <p>${live?renewal+' Cancel in Whop Orders.':'New subscriptions are closed. Your free summary is available.'}</p>
 ${cont('openPlan()',label)}<p id="saleError" role="alert"></p></div>
 </div>
 <article class="panel"><small class="folio">01　/　YOUR PALM</small><h2>Four lines, four stories</h2>
 <div class="scanFrame"></div>
 ${lineStats().map((row,i)=>`<div class="lineRow" style="--ink:${lineColors[i]}"><b>${chapters[i][0]}</b><small>${description(row)}</small><p>${chapters[i][1]}</p></div>`).join('')}
 ${link('Review palm lines','render(17)')}</article>
 <article class="panel"><small class="folio">02　/　YOUR SKY</small><h2>Your birth chart</h2>${trio()}
 <p>What happens when your ${sun} Sun and ${moon} Moon pull you in different directions? Explore both perspectives in your reading.</p>
 ${cont('jumpPlans()','Explore my chart')}</article>
 <article class="panel"><small class="folio">03　/　MY VESPERA</small>
 <h2>Inside My Vespera</h2>
 <div class="booklet"><div><small>✧　VESPERA</small><b>${sun}</b><i>${sym(chart.trio[1])}</i><small>PALM &amp; SKY　 /　22 PAGES</small></div></div>
 ${[['Your first reading','Read online, with a chapter on each traced line. Your focus is '+focus.toLowerCase()+'.'],['In your library',s.practice?'Follow seven exercises and mark each day complete.':'Start with one quiet evening reflection.'],['Every week','Return for a guided practice and check the Moon each day.'],['At each renewal','Create a new reading and revisit your last 90 days of chapters while subscribed.']].map(([title,copy],i)=>`<div class="benefit">${art[4][i]}<div><b>${title}</b><p>${copy}</p></div></div>`).join('')}</article>
 <div class="answers"><h2>Before you begin</h2>
 <details><summary>How do I get my report?</summary>After payment, get your license key from Whop Orders. Review your lines, enter the key and start reading in your browser. The same key opens My Vespera on any device. Illustrated pages stay in the original browser when storage is available. Download your PDF to keep a permanent copy.</details>
 <details><summary>Can I cancel online?</summary>Yes. Open Whop Orders and cancel before your next renewal. You keep access through your paid period.</details>
 <details><summary>Where does my photo go?</summary>Your photo stays on this device. Your PDF is assembled here using your photo and the lines you review.</details></div>
 ${link('Get my free summary','render(18)')}${link('Restart','reset()')}
 <small>For reflection and entertainment</small>${policies}
 ${live?`<div class="purchase" hidden>${cont('openPlan()',label)}<small>7 days, then $19.99 every 30 days until canceled.</small></div>`:''}</article>`
 previewChapters()
 mountPhoto($('.hero .scanFrame'),false)(1)
 const thumb=$('.panel .scanFrame'), copy=photo.canvas.cloneNode()
 copy.getContext('2d').drawImage(photo.canvas,0,0)
 thumb.append(copy,$('.hero .scanFrame svg').cloneNode(true))
 if(live){
  const button=$('#plans .primary'),bar=$('.purchase')
  const sync=()=>{bar.hidden=button.getBoundingClientRect().bottom>0}
  window.addEventListener('scroll',sync,{passive:true})
  window.addEventListener('resize',sync)
  stopBar=()=>{window.removeEventListener('scroll',sync);window.removeEventListener('resize',sync)}
  sync()
 }
}
function jumpPlans() {
  $("#plans").scrollIntoView({ behavior: "smooth" });
}
var closeVesperaPay
const payStorage='vespera.checkout.v1'
function clearPayCopy(){
  try{sessionStorage.removeItem(payStorage)}catch{}
}
function savePayCopy(id){
  const {date,time,place,unknown,goals,practice,email}=s
  const curves=photo.curves.map(points=>({points,weak:!!points.weak,adjusted:!!points.adjusted}))
  sessionStorage.setItem(payStorage,JSON.stringify({
    id,expires:Date.now()+1800000,quiz:{date,time,place,unknown,goals,practice,email},
    image:photo.canvas.toDataURL('image/jpeg',.95),pts:photo.pts,curves
  }))
}
function paymentNotice(message){
  const note=document.createElement('div')
  note.className='club'
  note.setAttribute('role','status')
  note.textContent=message+' '
  const orders=document.createElement('a')
  orders.href='https://whop.com/@me/settings/orders/'
  orders.target='_blank'
  orders.rel='noopener'
  orders.textContent='View Whop Orders'
  note.append(orders)
  main.prepend(note)
  scrollTo(0,0)
}
async function recoverCheckout(){
  const query=checkoutReturn
  const id=query.get('vespera_return')
  if(!id){ clearPayCopy(); return }
  history.replaceState(null,'',location.pathname)
  try{
    const copy=JSON.parse(sessionStorage.getItem(payStorage))
    clearPayCopy()
    if(!copy||copy.id!==id||copy.expires<Date.now()||!copy.image.startsWith('data:image/jpeg;base64,'))throw Error()
    const img=new Image()
    img.src=copy.image
    await Promise.all([img.decode(),membershipLoaded])
    if(step!==1)return
    const canvas=document.createElement('canvas')
    canvas.width=img.width
    canvas.height=img.height
    canvas.getContext('2d').drawImage(img,0,0)
    const curves=copy.curves.map(c=>Object.assign(c.points,{weak:c.weak,adjusted:c.adjusted}))
    Object.assign(s,copy.quiz)
    s.goals=s.goals.filter(x=>goals.includes(x))
    calc()
    photo={canvas,curves,pts:copy.pts}
    const status=query.get('status')
    if(status==='failed'||status==='canceled'){
      render(16)
      jumpPlans()
      $('#saleError').textContent='Checkout was canceled or declined. Check your orders before trying again.'
    }else{
      render(17)
      paymentNotice('Check your order for your license key. Review your lines, then enter the key to read online in My Vespera.')
    }
  }catch{
    clearPayCopy()
    reset()
    paymentNotice('We could not restore this scan. Check your order before paying again. You can scan again and use your existing key.')
  }
}
recoverCheckout()

function loadWhopElements(){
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
async function openPlan(){
  if(!membership.available)return render(17)
  if(closeVesperaPay)return
  const sale=$('.sale')
  const zone=document.createElement('section')
  zone.id='payZone'
  zone.style.cssText='max-width:510px;margin:auto;padding:20px 12px 50px;text-align:center'
  zone.innerHTML=`<b class="brand"><i class="brandMark" aria-hidden="true"></i>Vespera</b><h2>Secure checkout</h2>
    <div class="club planCard">
    <strong>$4.99 <span>today for 7 days</span></strong>
    <p>My Vespera includes your report, daily Moon updates, weekly exercises and one new reading you can create each renewal.</p>
    <p>Auto-renews at $19.99 every 30 days after day 7 until canceled. USD plus applicable tax. <a target="_blank" rel="noopener" href="/terms.html#cancel">Cancel online</a> before renewal.</p>
    <label><input id="eligible" type="checkbox"><span>I'm 18+, a new US subscriber outside Pennsylvania and agree to the <a href="/terms.html" target="_blank" rel="noopener">Terms</a>.</span></label>
    <label><input id="accept" type="checkbox"><span>I authorize today’s charge and automatic renewals at the prices above.</span></label>
    </div>
    <p role="status">Check both boxes to see payment options.</p>
    <div id="vespera-payment" style="background:white;border-radius:16px;color:#221b25"></div>
    <button type="button" class="link">Back to my reading</button>
    <button type="button" class="primary" id="retryPayment" hidden>Reload payment options</button>${policies}`
  sale.hidden=true
  sale.style.display='none'
  main.append(zone)
  scrollTo(0,0)
  const status=zone.querySelector('[role=status]')
  let handle,timer,attempt=0
  closeVesperaPay=()=>{
    closeVesperaPay=null
    zone.remove()
    clearTimeout(timer)
    try{handle?.destroy()}catch{}
    clearPayCopy()
    sale.hidden=false
    sale.style.display=''
  }
  zone.querySelector('button').onclick=()=>{render(16);jumpPlans()}
  const retry=$('#retryPayment')
  const consent=[...zone.querySelectorAll('input[type=checkbox]')]
  for(const input of consent)input.onchange=refreshPayment
  retry.onclick=refreshPayment
  async function refreshPayment(){
  retry.hidden=true
  const missing=consent.filter(input=>!input.checked)
  for(const input of consent)input.closest('label').classList.toggle('missing',missing.length===1&&!input.checked)
  const current=++attempt
  const active=()=>zone.isConnected&&attempt===current
  clearTimeout(timer)
  try{handle?.destroy()}catch{}
  handle=null
  $('#vespera-payment').replaceChildren()
  clearPayCopy()
  if(missing.length){
    status.textContent=missing.length===2?'Check both boxes to see payment options.':
     missing[0].id==='accept'?'Review and confirm automatic renewal to see payment options.':'Confirm eligibility and the Terms to see payment options.'
    return
  }
  status.textContent='Loading secure checkout…'
  let message='Checkout is unavailable. Go back and try again later.'
  try{
    const res=await fetch('/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(12000)})
    if(!res.ok)throw Error()
    const {plan}=await res.json()
    if(!/^plan_[a-zA-Z0-9]+$/.test(plan)||!active())throw Error()
    const id=crypto.randomUUID()
    message='This tab needs temporary storage to keep your photo during checkout. Allow site storage and try again.'
    savePayCopy(id)
    message='Whop could not load. Check your connection or content blocker and try again.'
    await loadWhopElements()
    if(!active())return
    timer=setTimeout(()=>{if(active()){status.textContent='Still loading? Check Whop Orders before retrying.';retry.hidden=false}},20000)
    handle=window.WhopElements().checkout.create({
      plan,locale:'en',returnUrl:location.origin+'/quiz-palm?vespera_return='+id,
      onLoadingChange(loading){if(active()&&!loading){clearTimeout(timer);retry.hidden=true;status.textContent=''}},
      onComplete(result){
        if(!active()||result?.result!=='payment')return
        clearTimeout(timer)
        retry.hidden=true
        status.textContent='Check your Whop order for the license key. Returning to your reading…'
        zone.querySelector('button').onclick=()=>render(17)
      }
    })
    handle.create('checkout').mount('#vespera-payment')
  }catch{
    if(!active())return
    clearTimeout(timer)
    try{handle?.destroy()}catch{}
    clearPayCopy()
    retry.hidden=false
    status.textContent=message
  }
}
}
