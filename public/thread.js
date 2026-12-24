// What a hand says as a whole, and the part of each line people rarely hear. The price page
// shows the beginning, the book prints it in full, and the server writes the chapters around it.
{
 const shape=arc=>arc>45?2:arc>12?1:0
 // One sentence that runs through the book, by heart line (across) and fate line (down).
 const threads=[
  ['You show love by doing, and you’ve held one course so long that nobody asks if you still want it.','You changed direction for good reasons, and told almost no one what it cost.','You keep starting over, and you let people think it was easy.'],
  ['You say half of what you feel, and your plans were built on that half.','You adjust so quietly that the people close to you believe nothing changed.','You leave doors open just in case, and the people who matter can feel the draft.'],
  ['You give yourself away early, then hold the course long after it stopped giving back.','You feel everything at once and decide slowly, and you live in the gap between the two.','You fall for what’s next with your whole heart, while what you already have waits its turn.']
 ]
 const quietFate=['You love in actions, and the people you love are waiting for the sentence.','You say half of what you feel and wait for someone to ask about the rest.','You give yourself away early and wonder later who noticed.']
 globalThis.bookThread=lines=>{
  const [heart,,,fate]=lines
  if(heart[2]===1)return 'You notice everything about other people and file your own needs under later.'
  return fate[2]===1?quietFate[shape(heart[1])]:threads[shape(heart[1])][shape(fate[1])]
 }
 const secrets=[
  [['Someone close to you thinks you care less than you do.','You’ve shown them in a dozen small ways. The ride, the repair, the thing you remembered. They were waiting for a sentence. It’s a short one, and you’ve almost said it more than once.'],
   ['There’s a sentence you keep stopping one word short of.','People who love you have learned to read the pause. They guess, and some of them guess wrong. The part you leave out is usually the part that would change the conversation.'],
   ['You were all in before they knew your middle name.','That isn’t the weakness you were told it was. The trouble starts later, when you keep giving at the speed of the first month and wait, without saying so, for someone to match it.']],
  [['You already know the answer. You’re still collecting proof.','Somewhere there’s a decision you’ve researched to death. The facts stopped changing a while ago. What you’re waiting for is permission, and nobody else is going to send it.'],
   ['Your first answer was right. Then you asked around.','You weigh both sides so fairly that you lose track of which one was yours. Watch what you feel when someone agrees with you too quickly. That flicker of disappointment is information.'],
   ['You’ve already lived through a conversation that hasn’t happened.','You know what they’ll say, how you’ll answer and where the room goes quiet. It saves you from surprises and costs you some good ones. One of those imagined endings is wrong, and it’s the one you’re avoiding.']],
  [['You’re tired of something you haven’t named out loud.','You save your strength so well that people assume there’s always some left. Look at who asks you at the last minute. It’s often the same person, and you’ve never told them what a yes costs.'],
   ['One small thing holds your whole week up.','When it goes, everything wobbles, and you blame the wrong thing. It’s rarely the big event. It’s the walk, the early night, the hour nobody books. Check whether you’ve given it away lately.'],
   ['You said yes to something you already regret.','It sounded like fun, and it still might be. But you’re carrying it next to four other things that sounded like fun. One of them is asking to be dropped, and you know which.']],
  [['Nobody has asked lately if this is still your road.','Holding a direction is your gift, and it makes any change look like failure. It isn’t. There’s a version of your plan you outgrew without a word, and you’re still keeping its promises.'],
   ['You turned once, and you’re still explaining it.','The people who questioned that change have mostly moved on. You haven’t. The next turn is easier than you think, because the hard part of the last one was doing it without their blessing.'],
   ['You’ve started over more often than people know.','From outside it looks restless. From inside, each start kept one thing from the one before. Put those pieces side by side and they stop looking like detours. They look like a direction.']]
 ]
 const quiet=['This line is quiet in your photo. Quiet isn’t empty.','Palmists treat a faint line as a part of life you haven’t settled yet, which makes it the most open page in the book. It asks before it tells, and it lets you answer first.']
 globalThis.lineSecret=(index,[,arc,quality])=>quality===1?quiet:secrets[index][shape(arc)]
}
