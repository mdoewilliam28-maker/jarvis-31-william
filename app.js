const $=id=>document.getElementById(id);
const chat=$('chat');
let preferredVoice=null;
let handsFree=false;
let recognition=null;
let speaking=false;
let restartTimer=null;
function chooseVoice(){
 if(!('speechSynthesis'in window))return;
 const voices=window.speechSynthesis.getVoices();
 const english=voices.filter(v=>/^en(-|_)/i.test(v.lang));
 const male=/\b(david|daniel|alex|aaron|arthur|fred|guy|james|oliver|george|male|mark|tom)\b/i;
 preferredVoice=english.find(v=>male.test(v.name))||english.find(v=>/male/i.test(v.name))||english[0]||null;
}
if('speechSynthesis'in window){chooseVoice();window.speechSynthesis.onvoiceschanged=chooseVoice;}
function resumeListening(){
 if(!handsFree||!recognition||speaking)return;
 clearTimeout(restartTimer);
 restartTimer=setTimeout(()=>{if(handsFree&&!speaking){try{recognition.start();}catch(e){}}},700);
}
function speak(text){
 if(!('speechSynthesis'in window))return;
 speaking=true;
 if(handsFree&&recognition){try{recognition.stop();}catch(e){}}
 window.speechSynthesis.cancel();
 const u=new SpeechSynthesisUtterance(text);
 u.lang=preferredVoice?.lang||'en-US';
 if(preferredVoice)u.voice=preferredVoice;
 u.rate=0.92;u.pitch=0.72;
 u.onend=()=>{speaking=false;resumeListening();};
 u.onerror=()=>{speaking=false;resumeListening();};
 window.speechSynthesis.speak(u);
}
function say(text,who='bot'){
 const d=document.createElement('div');d.className='message '+who;d.textContent=text;
 chat.appendChild(d);chat.scrollTop=chat.scrollHeight;
 if(who==='bot')speak(text);
}
function localReply(q){
 const s=q.toLowerCase();
 if(/^(hi|hello|hey)\b/.test(s))return 'Hello William. JARVIS is ready.';
 if(s.includes('time'))return 'The current device time is '+new Date().toLocaleTimeString()+'.';
 if(s.includes('date')||s.includes('day'))return 'Today is '+new Date().toLocaleDateString(undefined,{weekday:'long',year:'numeric',month:'long',day:'numeric'})+'.';
 if(s.includes('help'))return 'Ask me a factual question, check the time or date, or save a note by starting with “remember”.';
 if(s.startsWith('remember ')){const n=JSON.parse(localStorage.getItem('jarvisNotes')||'[]');n.push(q.slice(9));localStorage.setItem('jarvisNotes',JSON.stringify(n));$('notes').value=n.join('\n');return 'Saved to this device.';}
 return null;
}
async function onlineReply(q){
 const response=await fetch('/api/answer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:q}),cache:'no-store'});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.error||'Knowledge service unavailable');
 if(!data.answer)throw new Error('No answer returned');
 return data.answer;
}
$('chatForm').addEventListener('submit',async e=>{
 e.preventDefault();const q=$('prompt').value.trim();if(!q)return;
 say(q,'user');$('prompt').value='';
 const local=localReply(q);if(local){say(local);return;}
 const loading=document.createElement('div');loading.className='message bot';loading.textContent='Searching for an answer…';chat.appendChild(loading);chat.scrollTop=chat.scrollHeight;
 try{const answer=await onlineReply(q);loading.textContent=answer;chat.scrollTop=chat.scrollHeight;speak(answer);}
 catch(err){loading.textContent='I could not retrieve an answer right now. Check your internet connection and try again.';chat.scrollTop=chat.scrollHeight;speak(loading.textContent);}
});
$('clear').onclick=()=>{chat.innerHTML='';say('Conversation cleared.');};
$('notes').value=localStorage.getItem('jarvisNoteText')||'';
$('saveNote').onclick=()=>{localStorage.setItem('jarvisNoteText',$('notes').value);$('saved').textContent='Saved on this device.';};
function tick(){const d=new Date();$('clock').textContent=d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});$('date').textContent=d.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'});}
tick();setInterval(tick,1000);
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
if(SR){
 recognition=new SR();recognition.lang='en-US';recognition.continuous=true;recognition.interimResults=false;
 recognition.onstart=()=>{$('voiceStatus').textContent=handsFree?'HANDS-FREE LISTENING…':'LISTENING…';};
 recognition.onend=()=>{if(handsFree&&!speaking)resumeListening();else if(!handsFree)$('voiceStatus').textContent='VOICE CHAT OFF';};
 recognition.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){handsFree=false;$('handsFree').textContent='Enable hands-free voice';$('voiceStatus').textContent='MICROPHONE PERMISSION NEEDED';}else if(e.error!=='no-speech')$('voiceStatus').textContent='VOICE INPUT PAUSED';};
 recognition.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++){if(e.results[i].isFinal){const words=e.results[i][0].transcript.trim();if(words){$('prompt').value=words;$('chatForm').requestSubmit();}}}};
}else{$('voiceStatus').textContent='VOICE RECOGNITION NOT SUPPORTED IN THIS BROWSER';$('handsFree').disabled=true;}
$('handsFree').onclick=()=>{
 if(!recognition){$('voiceStatus').textContent='VOICE RECOGNITION NOT SUPPORTED';return;}
 if(handsFree){handsFree=false;clearTimeout(restartTimer);try{recognition.stop();}catch(e){}$('handsFree').textContent='Enable hands-free voice';$('voiceStatus').textContent='VOICE CHAT OFF';}
 else{handsFree=true;$('handsFree').textContent='Turn off hands-free voice';$('voiceStatus').textContent='REQUESTING MICROPHONE…';try{recognition.start();}catch(e){handsFree=false;$('handsFree').textContent='Enable hands-free voice';$('voiceStatus').textContent='TAP ENABLE AGAIN';}}
};
$('listen').onclick=()=>{
 if(handsFree){$('voiceStatus').textContent='HANDS-FREE IS ALREADY ACTIVE';return;}
 if(!recognition){$('voiceStatus').textContent='VOICE RECOGNITION NOT SUPPORTED';return;}
 try{recognition.start();}catch(e){$('voiceStatus').textContent='PLEASE WAIT AND TRY AGAIN';}
};
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js?v=3',{updateViaCache:'none'}).then(reg=>reg.update()).catch(()=>{}));
let installPrompt;$('install').hidden=true;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install').hidden=false;});
$('install').onclick=async()=>{if(installPrompt){installPrompt.prompt();installPrompt=null;$('install').hidden=true;}};
