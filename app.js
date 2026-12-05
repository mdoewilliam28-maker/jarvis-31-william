const $=id=>document.getElementById(id);
const chat=$('chat');
let preferredVoice=null;
function chooseVoice(){
  if(!('speechSynthesis'in window))return;
  const voices=window.speechSynthesis.getVoices();
  const preferred=voices.filter(v=>/^en(-|_)/i.test(v.lang));
  const maleNames=/\b(david|daniel|alex|aaron|arthur|fred|guy|james|oliver|george|male)\b/i;
  preferredVoice=preferred.find(v=>maleNames.test(v.name))||preferred.find(v=>/natural|enhanced/i.test(v.name))||preferred[0]||null;
}
if('speechSynthesis'in window){chooseVoice();window.speechSynthesis.onvoiceschanged=chooseVoice;}
function speak(text){
  if(!('speechSynthesis'in window))return;
  window.speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(text);
  u.lang=preferredVoice?.lang||'en-US';
  if(preferredVoice)u.voice=preferredVoice;
  u.rate=0.94;
  u.pitch=0.78;
  window.speechSynthesis.speak(u);
}
function say(text,who='bot'){
  const d=document.createElement('div');
  d.className='message '+who;
  d.textContent=text;
  chat.appendChild(d);
  chat.scrollTop=chat.scrollHeight;
  if(who==='bot')speak(text);
}
function localReply(q){
  const s=q.toLowerCase();
  if(/^(hi|hello|hey)\b/.test(s))return 'Hello William. JARVIS is ready.';
  if(s.includes('time'))return 'The current device time is '+new Date().toLocaleTimeString()+'.';
  if(s.includes('date')||s.includes('day'))return 'Today is '+new Date().toLocaleDateString(undefined,{weekday:'long',year:'numeric',month:'long',day:'numeric'})+'.';
  if(s.includes('help'))return 'You can ask me general knowledge questions, check the time or date, and save notes by starting with “remember”.';
  if(s.startsWith('remember ')){
    const n=JSON.parse(localStorage.getItem('jarvisNotes')||'[]');
    n.push(q.slice(9));
    localStorage.setItem('jarvisNotes',JSON.stringify(n));
    $('notes').value=n.join('\n');
    return 'Saved to this device.';
  }
  return null;
}
async function onlineReply(q){
  const response=await fetch('/api/answer',{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({question:q})
  });
  if(!response.ok)throw new Error('Answer service unavailable');
  const data=await response.json();
  if(!data.answer)throw new Error('No answer returned');
  return data.answer;
}
$('chatForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const q=$('prompt').value.trim();
  if(!q)return;
  say(q,'user');
  $('prompt').value='';
  const local=localReply(q);
  if(local){say(local);return;}
  const loading=document.createElement('div');
  loading.className='message bot';
  loading.textContent='Checking my knowledge sources…';
  chat.appendChild(loading);
  chat.scrollTop=chat.scrollHeight;
  try{
    const answer=await onlineReply(q);
    loading.textContent=answer;
    chat.scrollTop=chat.scrollHeight;
    speak(answer);
  }catch(err){
    loading.textContent='I could not reach my online knowledge service just now. Please check your internet connection and try again.';
    chat.scrollTop=chat.scrollHeight;
    speak(loading.textContent);
  }
});
$('clear').onclick=()=>{chat.innerHTML='';say('Conversation cleared.');};
$('notes').value=localStorage.getItem('jarvisNoteText')||'';
$('saveNote').onclick=()=>{
  localStorage.setItem('jarvisNoteText',$('notes').value);
  $('saved').textContent='Saved on this device.';
};
function tick(){
  const d=new Date();
  $('clock').textContent=d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
  $('date').textContent=d.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
}
tick();setInterval(tick,1000);
let recognition;
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
if(SR){
  recognition=new SR();
  recognition.lang='en-US';
  recognition.interimResults=false;
  recognition.onstart=()=>$('voiceStatus').textContent='LISTENING…';
  recognition.onend=()=>$('voiceStatus').textContent='TAP THE CORE TO SPEAK';
  recognition.onerror=()=>$('voiceStatus').textContent='VOICE INPUT UNAVAILABLE';
  recognition.onresult=e=>{$('prompt').value=e.results[0][0].transcript;$('chatForm').requestSubmit();};
}
$('listen').onclick=()=>{
  if(!recognition){$('voiceStatus').textContent='VOICE RECOGNITION NOT SUPPORTED IN THIS BROWSER';return;}
  try{recognition.start();}catch(e){$('voiceStatus').textContent='PLEASE WAIT AND TRY AGAIN';}
};
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
let installPrompt;
$('install').hidden=true;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install').hidden=false;});
$('install').onclick=async()=>{if(installPrompt){installPrompt.prompt();installPrompt=null;$('install').hidden=true;}};
