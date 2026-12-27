// The comparison at the heart of Vespera: each palm line against the planet that
// astrology ties to the same part of life. Everything here runs in the browser.
const elementOf = (sign) => sign % 4; // Fire, Earth, Air, Water
const elementNames = ["fire", "earth", "air", "water"];
const pairs = [
  {
    planet: "Venus",
    point: 3,
    about: "how you love",
    sky: [
      "falls fast and wants to be loved back",
      "trusts people who keep showing up",
      "falls for a mind first and needs good conversation",
      "knows a mood before a word is said",
    ],
    // For each line shape: [agrees, what it looks like] by element.
    hand: [
      [
        [0, "You feel it at full volume and show it with a favor. The other person gets the favor and misses the fire."],
        [1, "You say it by turning up, fixing it, remembering. Someone who needs to hear the words may not know they’re loved."],
        [0, "You can talk about anything except this. The jokes get longer right when it matters."],
        [0, "You notice everything and announce nothing. People find out how much you cared after it’s over."],
      ],
      [
        [0, "Your chart wants to say it right away. Your hand is still choosing the words."],
        [1, "You open slowly and on purpose. Once you’re in, you stay longer than you should, because leaving feels like a waste."],
        [0, "You talk your way toward a feeling and stop one sentence short. That last sentence is the one they’re waiting for."],
        [1, "You feel it long before you say it. The person who asks twice gets the real answer."],
      ],
      [
        [1, "You know early and it shows. The hard lesson was that being fast and being sure are two different things."],
        [0, "Your hand falls in love in the first week. Your Venus spends the next six months checking if that was wise."],
        [0, "You’re open about everything, so people assume they’ve seen it all. They haven’t seen the part that scares you."],
        [1, "You love without protecting yourself. It works beautifully with someone careful enough to notice."],
      ],
    ],
  },
  {
    planet: "Mercury",
    point: 2,
    about: "how you decide",
    sky: [
      "decides out loud and edits later",
      "wants the facts in a row before it moves",
      "holds three versions of the answer at once",
      "knows the answer before it can explain it",
    ],
    hand: [
      [
        [0, "You answer fast, then spend the night checking the answer. The first one was usually fine."],
        [1, "You want proof, and you’re good at finding it. The cost is that some doors close while you’re still reading."],
        [0, "Your mind keeps opening options and your hand wants one. That’s why small choices tire you more than big ones."],
        [0, "You already know, and you still make yourself build the case. You’re the only one asking for evidence."],
      ],
      [
        [1, "You jump and think in the same second. From outside it looks like luck."],
        [0, "Your instinct answers first, and then you ask it for proof. By the time you’re sure, the moment has passed."],
        [1, "You can argue both sides and mean it. People ask your advice for this reason, and you rarely take your own."],
        [1, "You read the room, then the facts. When the two disagree, that’s the moment worth slowing down for."],
      ],
      [
        [1, "You see the ending before anyone has agreed to the beginning. The middle is the part you forget to explain."],
        [0, "You picture something big, then trim it down to something safe. The first idea deserves a second look."],
        [1, "Ideas come to you all at once. Finishing one means giving up the others, so they all stay open."],
        [1, "You think in scenes. You remember exactly how a place felt and forget what was decided there."],
      ],
    ],
  },
  {
    planet: "Mars",
    point: 4,
    about: "where your energy goes",
    sky: [
      "starts strong and hates waiting",
      "goes slowly and finishes",
      "runs on interest and stops when it’s bored",
      "runs on feeling, so one mood can cost a day",
    ],
    hand: [
      [
        [0, "You spend energy like there’s always more, and your hand says there’s a limit. You tend to find it around Thursday."],
        [1, "You pace yourself and you last. People hand you more because you never look tired."],
        [0, "You save yourself for what’s interesting and have nothing left for what’s due."],
        [1, "You guard your energy because moods cost you. Saying no early is cheaper than recovering later."],
      ],
      [
        [0, "You want to sprint and you do best at a steady walk. Your best weeks have a routine in them you never asked for."],
        [1, "You do things at the same time, in the same place, without a fuss. Check that the routine is still one you’d choose."],
        [0, "You need a routine and get bored of it in nine days. Keep the hour and change the place."],
        [1, "You feel well when the people around you feel well. Check whose tiredness you’re carrying before you call it yours."],
      ],
      [
        [1, "You say yes before the question is finished. Everything on your list was exciting the day you added it."],
        [0, "You take on a lot and refuse to drop any of it. That’s how a full life starts to feel like a shift."],
        [1, "Five things at once is when you feel awake. The sixth is the one that breaks the other five."],
        [0, "You make room for everyone and never close the door. The day goes to whoever needed you first."],
      ],
    ],
  },
  {
    planet: "Saturn",
    point: 6,
    about: "where you’re headed",
    sky: [
      "asks you to earn confidence by doing",
      "asks you to build something that holds weight",
      "asks you to stand by what you say",
      "asks you to set limits with people you love",
    ],
    hand: [
      [
        [1, "Once you decide, you go. What slows you is waiting for someone to say you’re allowed."],
        [1, "You’re building one thing, slowly, and it holds. Ask once a year if you’d still choose it."],
        [0, "You kept the direction and changed the reasons. The old explanation still comes out when people ask."],
        [0, "You hold your course until someone you love needs you to bend it. You’ve bent it more than you admit."],
      ],
      [
        [0, "You changed course once and still defend it. Nobody’s asking anymore."],
        [1, "You changed direction and built the road as you went. It took longer than anyone noticed."],
        [1, "You talked yourself into that change. The next one won’t need so many words."],
        [1, "By tradition, this is a change you made because of someone. Since then, you’ve been making the road your own."],
      ],
      [
        [1, "You’ve started over more than once, and each time it was your idea. That’s a skill, even when it looks like restlessness."],
        [0, "You want something permanent and keep moving the foundation. One of those versions was good enough to keep."],
        [0, "You change direction and feel you owe everyone an explanation. You could just go."],
        [0, "You’ve followed people, places and feelings, and called it fate. Some of it was."],
      ],
    ],
  },
];
const firstImpression = [
  "You walk in already decided.",
  "You take your time, and people calm down around you.",
  "You have three conversations going and you’re in all of them.",
  "You notice who hasn’t eaten.",
  "The room turns a little when you arrive, and you feel it when it doesn’t.",
  "You see the mistake on the menu and decide whether to be kind about it.",
  "You make everyone comfortable and then wonder what you wanted.",
  "You ask one question that is too deep for a first meeting.",
  "You’re halfway out the door with a better plan.",
  "You look like the one who knows what happens next.",
  "You’re friendly with everybody and hard to pin down.",
  "You pick up the mood of a place before your coat is off.",
];
const underneath = [
  "you’re angry for ten minutes and sorry for two days.",
  "you need things to stay put: the same cup, the same side of the bed, the same person.",
  "you talk yourself through every feeling, usually at 1 a.m.",
  "you remember the exact sentence that hurt.",
  "you want to be picked first, and you’d never say so.",
  "you replay the day looking for what you did wrong.",
  "you keep score of what’s fair and hate that you do.",
  "you forgive slowly and test quietly.",
  "you feel trapped long before anyone has closed a door.",
  "you’re tired of being the one who copes.",
  "you go quiet and far away exactly when someone needs you close.",
  "you cry at commercials and handle real disasters with a clear head.",
];
const thisWeek = [
  "Say one thing at home that you usually swallow. Start with “It’s small, but…”. Then stop talking and count to five.",
  "Find the request you’ve been softening for weeks. Cut every “just” and “maybe”. Send it on a weekday morning.",
  "Notice the hour when you feel most like yourself. Put nothing else in it for three days.",
  "Describe an ordinary Tuesday, five years into a marriage. Who makes the coffee? What’s annoying? What still makes you laugh? Read it to someone.",
  "Pick the place you keep reopening in another tab. Find out one real thing about it: the price of a room, or a flight in March.",
  "Explain what you’re learning to someone who doesn’t care about it. The spot where they get lost is your next lesson.",
  "Write to the person you think about and never message. Skip the apology for the silence. Send a memory.",
  "Ask a child one question you can’t answer yourself. If there are no children around, ask yourself what you wanted at nine and who noticed.",
];
const shapeOf = (arc) => (arc > 45 ? 2 : arc > 12 ? 1 : 0);
// One entry per line: verdict is true (agree), false (pull apart) or null (too faint).
function compare(metrics = lineStats()) {
  return pairs.map((pair, i) => {
    const [, arc, quality] = metrics[i],
      sign = Math.floor(chart.points[pair.point] / 30),
      element = elementOf(sign),
      [agrees, insight] = pair.hand[shapeOf(arc)][element],
      faint = quality === 1;
    return {
      line: names[i],
      color: lineColors[i],
      planet: pair.planet + " in " + signs[sign],
      about: pair.about,
      sky: `Your ${pair.planet} in ${signs[sign]} ${pair.sky[element]}.`,
      hand: chapterLead(i, metrics),
      verdict: faint ? null : !!agrees,
      word: faint ? "Open question" : agrees ? "They agree" : "They differ",
      insight: faint
        ? "The line is too faint in your photo to take a side. Try a brighter photo, or trace it yourself."
        : insight,
    };
  });
}
function agreement(rows) {
  const known = rows.filter((r) => r.verdict !== null),
    yes = known.filter((r) => r.verdict).length;
  if (!known.length) return "Your lines are <em>keeping quiet</em>";
  if (yes === known.length) return "Your hand and your sky <em>tell the same story</em>";
  if (!yes) return "Your hand went <em>its own way</em>";
  return `Your hand and your sky agree on <em>${yes} of ${known.length} lines</em>`;
}
function portrait() {
  const [moon, sun] = chart.trio;
  return {
    first: firstImpression[sun],
    later: "Underneath, " + underneath[moon],
  };
}
const heartQuestion = () => heartThoughts[statusList.indexOf(s.status)] || "Who in your life knows how much you care?";
const weekTask = () => thisWeek[Math.max(0, goals.indexOf(s.goals[0]))];
function freeReading(box) {
  const rows = compare(),
    [heart, head] = rows,
    me = portrait(),
    live = membership.available,
    [moon, sun] = chart.trio;
  const row = (r, open) =>
    `<div class="matchRow" style="--ink:${r.color}"><div><b>${r.line} line</b><small>${r.planet}</small></div><span class="verdict ${r.verdict === null ? "" : r.verdict ? "yes" : "no"}">${r.word}</span>${open ? `<p>${r.insight}</p>` : `<p class="closed">${art[5][0]} What it means for ${r.about}</p>`}</div>`;
  box.innerHTML = `<div class="free">
 <small class="folio">${signs[sun]} SUN　✦　${signs[moon]} MOON</small>
 <h2>${me.first}</h2>
 <p class="lead">${me.later}</p>
 <p>${skyPull()}</p>
 <article class="leaf heartLeaf"><div><b>Your heart line</b><small>HOW YOU LOVE</small></div>
 <canvas width="736" height="310" role="img" aria-label="Your heart line on your palm"></canvas>
 <p>${heart.hand}</p><p>${heart.sky}</p><p><strong>${heart.insight}</strong></p>
 <aside>ASK YOURSELF</aside><p class="ask">${heartQuestion()}</p></article>
 <section class="match"><small class="folio">HAND AND SKY</small><h2>${agreement(rows)}</h2>
 ${row(heart, false).replace(/<p class="closed">.*<\/p>/, "")}${row(head, true)}${row(rows[2], false)}${row(rows[3], false)}</section>
 <section class="task"><small class="folio">BEFORE SUNDAY</small><p>${weekTask()}</p></section>
 <section class="next"><h2>That was <em>two lines of four</em></h2>
 <p>The full reading opens the other two, then goes room by room: love, home, work, money, a turning point, and a letter that ties it all together.</p>
 ${live ? cont("render(16);jumpPlans()", "Open the full reading · " + price.first) + `<p class="terms">${price.first} for 7 days, then ${price.then} every ${price.every} until you cancel. Tax included.</p>` : ""}
 <button class="link" id="savePdf">Save this reading as a PDF</button></section>
 <details class="hasKey"><summary>I already have a key</summary><div id="save"></div></details>
 ${link("Start over", "reset()")}</div>${policies}`;
  const g = $(".heartLeaf canvas").getContext("2d");
  g.setTransform(2, 0, 0, 2, -64, 0);
  bookSnapshot(g, 0, 155, 0);
  $("#savePdf").onclick = async (e) => {
    const button = e.target;
    button.disabled = true;
    try {
      const pdf = await drawBook(null, (n) => (button.textContent = "Page " + n + "…"));
      const a = document.createElement("a");
      a.href = URL.createObjectURL(pdf);
      a.className = "link pdfReady";
      a.textContent = "Download your PDF";
      const note = document.createElement("p");
      note.className = "fine";
      note.setAttribute("role", "status");
      Reading.saver(a, pdf, "Vespera-Reading.pdf", note);
      button.replaceWith(a, note);
    } catch {
      button.disabled = false;
      button.textContent = "The PDF didn’t come together. Try again";
    }
  };
  keyForm($("#save"));
}
