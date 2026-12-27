import {signature,lineMap} from './portrait.mjs'
// Everything the face quiz, the price page and the book say about the chosen moment.
// The features pick the symbols. The situation always comes from the reader's answers.
export const topics=['Love & connection','Work & direction','A new chapter','In your own words']
export const behind=['Someone I can’t read','Work that takes too much','A change I keep circling']
export const moments=[
 ['I keep rereading a message','I’m always the one making plans','I say “it’s fine” when it isn’t'],
 ['I do more than I’m paid for','I keep putting off a big ask','I’m torn between two paths'],
 ['I can’t quite let go of the old plan','I know what I want and haven’t started','Everyone has an opinion about my next step']
]
export const replies=['I move before I’m ready','I wait for a clear sign','I ask someone I trust']
export const features=['Eyes','Nose','Lips','Jaw']
// Each feature has a sign and each sign one part of life: the promise of the ads, the price
// page and the book. Mian Xiang reads love at the eyes and money in the nose. Work and home
// for the lips and the jaw are our own choice, so no text may call them ancient.
export const spheres=['Love','Money','Work','Home']
// What the paid pages add to each part: what to do. Kept in step with `use` in face.mjs.
// When the sentence of each part is for: page 40 and the four chapters in face.mjs.
export const hard=['When you need something','At the checkout','In an interview or a meeting','When they ask one more thing']
export const promises=['one sentence to ask for what you need, and the hint to stop dropping.','a rule for the thing you buy just to feel ready.','what to say in an interview or a meeting, and what to do with your face while you say it.','a short no you don’t have to explain, and the habit to drop first.']
// The gap the whole reading is about: what people take from this face, and what is behind it.
export const wrongs=['They think I’m cold','They think I’m fine','They think I’m sure of myself','They think I’ll say yes']
// The price page answers that gap with what the reader gets. The book keeps this promise in
// first_minute, so a new headline needs a chapter that delivers it.
export const headlines=[
 'They think you’re cold. <em>Here’s how to change that.</em>',
 'They think you’re fine. <em>Here’s how to say you’re not.</em>',
 'They think you’re sure. <em>Here’s how to ask anyway.</em>',
 'They think you’ll say yes. <em>Here’s how to say no.</em>',
 'They get you wrong. <em>Here’s what to do about it.</em>'
]
// What a stranger takes from the mouth in this photo (corners up, level, down), and how that
// meets the way the reader says they are misread. By wrongs, then by mouth.
export const mouths=['Your mouth corners lift a little, even without a smile.','Your mouth sits level when you’re not using it.','Your mouth corners dip a little in this photo.']
const reads=[
 ['So the cold part isn’t your mouth. Look at the pause before you answer. People fill it in for you.','A level mouth tends to read as serious. You could be thinking about lunch. They think it’s about them.','That tends to read as a bad mood. You’re fine. They’ve already decided not to ask.'],
 ['That tends to read as “all good”. So nobody checks, even on the days you’d like them to.','Nothing in it asks for help, so nobody offers. That’s how “fine” sticks to you.','So your face does say something. You’re probably quicker with “I’m good” than they are with the question.'],
 ['That tends to read as ease. They don’t see how many times you went over it first.','A level mouth gives nothing away, and people tend to take that for certainty. Nobody asks what it took.','On a quiet face that tends to read as “I’ve decided.” You might still be deciding.'],
 ['That tends to read as a yes. You get asked first and thanked later.','A level mouth doesn’t say no. For someone with a favor to ask, that’s enough.','Your mouth is closer to a no than you are. They’ve learned to wait for your voice.'],
 ['That tends to read as open. So people stop looking and go with their first guess.','A level mouth gives people very little to go on. They fill in the rest.','That tends to read as a mood. They answer the mood and miss the person.']
]
// One thing to do about it today, free on the price page and again on page 3 of the book.
// It is about timing and habit. It never says that something is wrong with the face.
const tips=[
 ['Next time you say hello, hold their eyes one second longer. The lift is already there. Let them see it.','Next time you say hello, let the corners lift on their name. Two seconds is enough. Then go back to your own face.','Next time you say hello, raise your eyebrows a little on the first word. It warms the whole face without a fake smile.'],
 ['When you’re not fine, let the corners drop before you answer. Your words land when your face agrees with them.','When you’re not fine, say “not really” first and explain second. Your face won’t say it for you.','Skip “I’m good” once today and say one true thing, like “I’m tired”. Your face has already started that sentence.'],
 ['Before you ask for help, let the smile go for one second. The question gets taken seriously.','When you ask for something, tilt your head a little and slow down. It sounds like a question again.','Say “I haven’t decided yet” out loud. A still face plus silence sounds like a final answer.'],
 ['Before you answer a favor, let the corners drop for one second. After that, a no sounds like a no.','Before you answer a favor, take one full breath. A quick reply from you gets heard as a yes.','Say no once today and stop talking after it. Your face already backs you up.'],
 ['Before you say the thing that matters, stop and keep your face still for one second. People hear the next sentence better.','When you say the thing that matters, look at one person, not at the room.','Raise your eyebrows a little on your first word today. People come closer to the next one.']
]
export const firstRead=(wrong,mouth)=>[mouths[mouth],reads[wrong][mouth],tips[wrong][mouth]]
// Each question also takes the reader's own words. Then the number points past the end of its
// list (wrong 4, moment 9, reply 3) and facts.own holds the text.
export const cleanOwn=v=>String(v??'').replace(/[\u0000-\u001f\u007f<>{}\\`]/g,' ').replace(/\s+/g,' ').trim().slice(0,80)
// Some words need a person, not a reading. We sell nothing then.
export const heavy=v=>/suicid|self[- ]?harm|kill(ing)? (myself|me\b)|(want|wanna|going) (to )?die|end (my life|it all)|(hurt|cut)(ting|ing)? myself|(don.?t|do not) want to (live|be here|exist|be alive)|matarme|quiero morir|суицид|не хочу жить|убить себя|покончить с/i.test(v)
export const safe=v=>v.replace(/[&"']/g,c=>'&#'+c.charCodeAt()+';')
export const wrongText=f=>wrongs[f.wrong]??f.own?.wrong
export const replyText=f=>replies[f.reply]??f.own?.reply
export const momentText=f=>f.moment===9?f.own?.moment:moments[Math.floor(f.moment/3)][f.moment%3]
// One sentence that runs through a book, by moment (across the quiz) and first reaction.
const threads=[
 ['You answer fast so nobody can tell you reread it, and the question you had never goes out.','You’re waiting for a sentence you could ask for.','You’ve shown that message to everyone except the person who wrote it.','The message hasn’t changed. What you need from it has.'],
 ['You book the table before anyone can forget to ask you, so you never find out who would have.','You want them to go first, and the reservation page is already open on your phone.','Your friends know you’re tired of planning. The person you plan for has no idea.','You’ve been holding the calendar for two people, and only one of them knows.'],
 ['You say “it’s fine” to end the moment, and the moment follows you home.','You say “it’s fine” and wait for someone to notice that it isn’t.','Everyone close to you knows it wasn’t fine, except the one you said it to.','You say “it’s fine” so often that people stopped checking.'],
 ['You pick things up before anyone asks, and now nobody remembers they weren’t yours.','You’re waiting for someone to notice the extra work, and you do it too well to be noticed.','You’ve asked everyone if it’s fair. Nobody who can change it has heard the question.','The extra work has your name on it now, and nobody remembers asking.'],
 ['You run toward everything except the one question that could get a no.','You’re waiting for the right moment to ask, and you’ve already let a few of them pass.','You’ve rehearsed the ask with everyone but the person who can say yes.','The ask gets longer every week, and nobody has heard it.'],
 ['You want to pick fast so the wanting stops, and you know that isn’t the same as choosing.','You keep both doors open and call it thinking.','You ask people which path to take and listen for the answer that disappoints you.','You keep comparing two paths, and you already defend one of them harder.'],
 ['You started the next thing quickly, so nobody would see you miss the last one.','You’re keeping a chair free for a plan that already left.','People tell you to move on, and you haven’t told them what you still miss.','You moved on in every way people can see.'],
 ['You go first in everything small, and stand very still in front of the big one.','You’re waiting to feel ready, and ready keeps moving.','You’ve described the first step so well that people think you took it.','What you want is clear. What it’s waiting for isn’t.'],
 ['You decide quickly so the voices stop, then spend a week defending it.','You’re waiting for the opinions to agree with each other. They’re waiting for you.','You ask for advice to be kind, and now everyone thinks they have a vote.','You’ve heard everyone’s opinion in their own voice, and yours only in theirs.'],
 ['You move first and explain later, and this one still needs a sentence from you.','You’re waiting for a sign, and you’re the one who knows what it would look like.','You ask people you trust, and you already know which answer you’re hoping for.','You put it in your own words, and that was the part you’d been putting off.']
]
export const faceThread=({moment,reply})=>threads[moment][reply]
// The first words of the four feature chapters, printed as they are.
const scenes=[
 ['You open the thread to check a single word. Each time you read it, the tone changes a little. The words themselves haven’t moved.','You can send another clever reply or ask when you’ll see each other. Only one of those answers the question you opened the chat to settle.','You type “no worries” and hover over Send. What you wanted was a little more notice.','A text can take up an entire evening without anyone sending a second message.'],
 ['You know their free evenings by heart. When did they last ask about yours?','Planning can be a pleasure. It becomes a job when the whole connection depends on you opening the calendar.','“Whatever works” leaves out the one evening you hoped to keep for yourself.','You can be excited to see someone and still leave the next invitation to them.'],
 ['The moment worth revisiting is the pause just before you said it was fine. What did you hope they would notice?','Keeping the evening peaceful may be costing you a second conversation tomorrow.','“It’s fine” may have been a way to buy time. You can come back with a better sentence.','You can change your answer even if everyone has already relaxed around your first one.'],
 ['Look at the last three problems people brought straight to you. Which of them used to belong to someone else?','There are two different wishes here. You might want the bigger role, or you might want your evenings back.','Updating someone on a finished project is a rare chance to name the decisions you made along the way.','An extra task that lands on your desk every Friday has quietly become part of your job.'],
 ['Each new draft of your request may be getting longer while the actual ask gets smaller.','Would you rather leave the meeting with a decision, a date or permission to try something? Pick one.','The clearest part of your message may be the sentence you moved to the bottom.','There is a point where polishing the pitch starts delaying the answer.'],
 ['Notice which option you explain with a title and which one you explain by describing a day.','Imagine an ordinary Tuesday in each role. Which problem would you rather be solving at four in the afternoon?','You may need a conversation with someone who has done the job, especially about its least glamorous hour.','Both paths cost something. Which cost would you resent paying six months from now?'],
 ['When you picture the old plan, what do you miss most about the day you made it?','One promise in that plan may still matter even if the route has changed.','It can be hard to tell someone who cheered for the first version that you want a different ending.','Keeping a memory doesn’t require keeping a deadline.'],
 ['Think of the last time you almost began. What was the very next action you avoided?','Choose the smallest version of the change that would teach you something real.','A quiet first step might be easier than announcing the entire plan.','If the first attempt has to be impressive, even clearing an hour can feel expensive.'],
 ['When the advice stops for a moment, whose words do you still hear?','There may be a difference between the choice you want and the choice that would end the discussion fastest.','It’s easy to spend a whole conversation defending an idea you haven’t had a chance to try.','Someone can care deeply about your next step without getting a vote.'],
 ['You put it in your own words just now. Which word did you change before you settled on that one?','There are two ways to go from here. One is quicker to explain, and the other is the one you keep thinking about.','There’s a short version of this you tell people, and a longer one you tell nobody. The longer one has better sentences.','Some of this is yours to decide, and some of it was handed to you. It helps to know which pile is bigger.']
]
export const faceScene=(moment,z)=>scenes[moment][z]
const readings=[
 ['There’s a difference between “I want to see you” and “Thursday at seven.” Which one did you get?','You can read “soon” ten times and still have no idea whether to keep Friday free.','“I miss you” tells you how someone feels. “Thursday at seven” tells you whether to keep the evening free.'],
 ['Try leaving one detail open. If you pick the day, who picks the place?','Count the invitations you’ve made. Then count the times someone made space for you without being asked.','What would it feel like to be the one who gets a time, a place and a simple “I booked it”?'],
 ['Which word did you almost say before you settled on “fine”?','“It’s fine” may have ended the conversation a few minutes before you knew what you wanted to say.','If you could reopen that conversation without an argument, which sentence would you start with?'],
 ['Look at the last favor you did twice. When did it turn into a responsibility?','If you took a week off, which parts of your job would need more than one person to cover?','Imagine they offered you the title tomorrow. Would you still want to give some of the work back?'],
 ['In the draft of your request, where does the first actual question appear?','Each revision buys a little more time. It also gives the other person one less day to say yes.','Suppose the answer is yes. What exactly would you want them to agree to?'],
 ['Which option sounds better when you describe a Tuesday instead of a job title?','One path may be easier to explain at dinner. Which would you rather wake up to on Monday?','If both paths paid the same, which ordinary part of the day would decide it for you?'],
 ['Which small part of the old plan would you pack for the next one?','You can miss the person you were when you made a plan and still be glad you changed it.','What could you keep from the old dream if you let the deadline go?'],
 ['What was the very first thing you pictured doing, before you started making a list?','A perfect first attempt is hard to schedule. A ten-minute experiment might fit before lunch.','If nobody would ever see your first attempt, what would you try tonight?'],
 ['Whose words do you hear when you start to explain your choice?','The advice that ends a family discussion might leave your own question wide open.','If everyone promised to support either choice, whose opinion would you still want to hear?'],
 ['You wrote that in a few words. What did you leave out?','If a friend sent you that sentence, what would you ask first?','You didn’t pick from a list. You already had a name for this.']
]
export function preview(values,moment,reply){
 const [gap,,tilt]=signature(values),insight=readings[moment][tilt]
 return {
  symbol:lineMap(values,0),
  observation:['Your outer eye corners dip slightly','Your eye corners sit nearly level','Your outer eye corners lift slightly'][tilt]+', and the space between your eyes is '+['narrower than','about','wider than'][gap]+' one eye width in this photo.',
  insight,
  turn:insight.endsWith('?')?['Before you act, say out loud which answer you’re hoping for.','Pick one sign you could check today.','Answer in your own words before you ask a friend.','Answer it the way you’d actually say it.'][reply]:['Before you act, say out loud which answer you’re hoping for.','What would count as a clear enough answer to stop waiting?','What would you say to a friend in exactly your position?','What would make this week feel different from the last one?'][reply]
 }
}
