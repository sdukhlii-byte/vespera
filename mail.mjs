const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const labels={
 'https://vesperalines.com/quiz-palm':'Start a new scan',
 'https://whop.com/@me/settings/orders/':'Whop Orders'
}
function link(url){
 const confirm=url.includes('#confirm='),stop=url.includes('#stop=')
 const member=url.startsWith('https://vesperalines.com/member.html')
 const label=confirm?'Confirm my reminders':stop?'Stop reminders':member?'Open My Vespera':labels[url]
 if(!label)return escape(url)
 const style=confirm||member?'display:inline-block;background:#ffd2aa;color:#291b28;padding:14px 22px;border-radius:12px;font-weight:bold;text-decoration:none':'color:#82412c;text-decoration:underline'
 return '<a style="'+style+'" href="'+escape(url)+'">'+label+'</a>'
}
export function htmlMail(subject,text){
 const paragraphs=text.split('\n\n').map(line=>{
  const parts=line.split(/(https:\/\/(?:vesperalines\.com|whop\.com)\/[^\s]+)/g)
  return '<p style="margin:0 0 18px">'+parts.map((s,i)=>i%2?(s.startsWith('https://vesperalines.com/member.html')&&parts[0]?' <br><br>':'')+link(s):escape(s).replaceAll('\n','<br>')).join('')+'</p>'
 }).join('')
 return `<!doctype html><html lang="en"><body style="margin:0;background:#f6eee7;padding:18px 10px">
 <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#fffaf4;border-radius:18px;overflow:hidden">
 <tr><td align="center" bgcolor="#1e1422" style="padding:24px;color:#fff4e5;font:32px Georgia,serif"><img width="54" height="54" src="https://vesperalines.com/vespera-mail.png" alt="" style="vertical-align:middle;border:0"> Vespera</td></tr>
 <tr><td style="padding:28px 7% 12px;color:#392a38;font:16px/1.6 Arial,sans-serif"><h1 style="font:30px/1.14 Georgia,serif;margin:0 0 22px;color:#291b28">${escape(subject)}</h1>${paragraphs}</td></tr>
 <tr><td align="center" style="padding:18px;border-top:1px solid #ecddd2;color:#684e54;font:14px Arial,sans-serif"><a style="color:#684e54" href="https://vesperalines.com/member.html">My Vespera</a>　·　<a style="color:#684e54" href="https://vesperalines.com/privacy.html">Privacy</a></td></tr>
 </table></body></html>`
}

// Leave unset once the domain mailbox accepts inbound mail.
export function replyAddress(env){
 const email=env.BREVO_REPLY_TO?.trim()
 return /^[^\s@<>]{1,64}@[a-z0-9.-]{1,180}\.[a-z]{2,24}$/i.test(email||'')?email:env.REMINDER_FROM
}
