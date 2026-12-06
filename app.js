const $=id=>document.getElementById(id);
const chat=$('chat');
let preferredVoice=null,handsFree=false,recognition=null,speaking=false,restartTimer=null,speechRun=0;
let history=[];
const maleVoiceHints=/\b(male|david|daniel|alex|aaron|arthur|fred|guy|james|oliver|george|mark|tom|rishi|ryan|liam|google uk english male|microsoft (david|mark|guy|ryan))\b/i;
function voices(){return 'speechSynthesis'in window?window.speechSynthesis.getVoices():[];}
function chooseVoice(){
 const all=voices(),english=all.filter(v=>/^en([_-]|$)/i.test(v.lang));
 const select=$('voiceChoice');if(!select)return;
 const previous=localStorage.getItem('jarvisVoiceURI')||select.value;
 select.innerHTML='';
 const auto=document.createElement('option');auto.value='auto';auto.textContent='Automatic — prefer male voice';select.append(auto);
 english.forEach(v=>{const o=document.createElement('option');o.value=v.voiceURI;o.textContent=v.name+' — '+v.lang;select.append(o);});
 const namedMale=english.find(v=>maleVoiceHints.test(v.name));
 const chosen=english.find(v=>v.voiceURI===previous);
 preferredVoice=chosen||namedMale||english.find(v=>/en-US/i.test(v.lang))||english[0]||null;
 select.value=chosen?chosen.voiceURI:'auto';
 select.onchange=()=>{const selected=voices().find(v=>v.voiceURI===select.value);preferredVoice=select.value==='auto'?(namedMale||english.find(v=>/en-US/i.test(v.lang))||english[0]||null):selected||null;if(select.value==='auto')localStorage.removeItem('jarvisVoiceURI');else localStorage.setItem('jarvisVoiceURI',select.value);};
}
if('speechSynthesis'in window){chooseVoice();window.speechSynthesis.onvoiceschanged=chooseVoice;}
function resumeListening(){if(!handsFree||!recognition||speaking||document.visibilityState==='hidden')return;clearTimeout(restartTimer);restartTimer=setTimeout(()=>{if(handsFree&&!speaking){try{recognition.start();}catch(e){}}},700);}
function speak(text){
 if(!('speechSynthesis'in window)||!text)return;
 const run=++speechRun;speaking=true;$('voiceViz').classList.add('active');
 if(handsFree&&recognition){try{recognition.stop();}catch(e){}}
 window.speechSynthesis.cancel();
 const chunks=String(text).match(/[^.!?\n]+[.!?]?|\n+/g)||[String(text)];
 const queue=[];let part='';
 for(const raw of chunks){const next=(part+' '+raw).trim();if(next.length>220&&part){queue.push(part);part=raw.trim();}else part=next;}
 if(part)queue.push(part);
 let index=0;
 const finish=()=>{if(run!==speechRun)return;speaking=false;$('voiceViz').classList.remove('active');resumeListening();};
 const next=()=>{if(run!==speechRun)return;if(index>=queue.length){finish();return;}
  const u=new SpeechSynthesisUtterance(queue[index++]);u.lang=preferredVoice?.lang||'en-US';if(preferredVoice)u.voice=preferredVoice;u.rate=.92;u.pitch=.82;
  let settled=false;const done=()=>{if(settled)return;settled=true;if(run===speechRun)next();};
  u.onend=done;u.onerror=done;window.speechSynthesis.speak(u);
 };
 try{window.speechSynthesis.resume();next();}catch(e){finish();}
}
function say(text,who='bot',voice=true){
 const d=document.createElement('div');d.className='message '+who;d.textContent=text;chat.appendChild(d);chat.scrollTop=chat.scrollHeight;
 if(who==='bot'&&voice)speak(text);
}
function localReply(q){
 const s=q.toLowerCase();
 if(/^(hi|hello|hey)\b/.test(s))return 'Hello. JARVIS is online and ready to help.';
 if(s.includes('time'))return 'The current device time is '+new Date().toLocaleTimeString()+'.';
 if(s.includes('date')||s.includes('day'))return 'Today is '+new Date().toLocaleDateString(undefined,{weekday:'long',year:'numeric',month:'long',day:'numeric'})+'.';
 if(s.includes('help'))return 'You can ask me questions, have a conversation, or save a note by starting with “remember”.';
 if(s.startsWith('remember ')){const existing=localStorage.getItem('jarvisNoteText')||'';const next=existing?existing+'\n'+q.slice(9):q.slice(9);localStorage.setItem('jarvisNoteText',next);$('notes').value=next;$('saved').textContent='Saved on this device.';return 'Saved to this device.';}
 return null;
}
async function onlineReply(q){
 const response=await fetch('/api/answer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:q,history:history.slice(-12)}),cache:'no-store'});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.error||'AI service unavailable');
 if(!data.answer)throw new Error('No answer returned');
 return data.answer;
}
async function ask(q){
 say(q,'user',false);const local=localReply(q);
 if(local){say(local);return;}
 const loading=document.createElement('div');loading.className='message bot';loading.textContent='Thinking…';chat.appendChild(loading);chat.scrollTop=chat.scrollHeight;
 try{
  const answer=await onlineReply(q);loading.textContent=answer;chat.scrollTop=chat.scrollHeight;
  history.push({role:'user',content:q},{role:'assistant',content:answer});history=history.slice(-20);speak(answer);
 }catch(err){const message=err.message||'';loading.textContent=message.includes('not configured')?'AI connection is not configured. Ask a parent or guardian to check the Vercel API secret.':message.includes('Too many requests')?message:message.includes('provider could not complete')?'The AI provider rejected the request. Check the API key, API account access and billing.':'I could not reach the AI service. Please try again shortly.';chat.scrollTop=chat.scrollHeight;speak(loading.textContent);}
}
$('chatForm').addEventListener('submit',e=>{e.preventDefault();const q=$('prompt').value.trim();if(!q)return;$('prompt').value='';ask(q);});
$('clear').onclick=()=>{chat.innerHTML='';history=[];say('Conversation cleared.');};
$('notes').value=localStorage.getItem('jarvisNoteText')||'';
$('saveNote').onclick=()=>{localStorage.setItem('jarvisNoteText',$('notes').value);$('saved').textContent='Saved on this device.';};
function tick(){const d=new Date();$('clock').textContent=d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});$('date').textContent=d.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'});}
tick();setInterval(tick,1000);
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
if(SR){
 recognition=new SR();recognition.lang='en-US';recognition.continuous=true;recognition.interimResults=true;
 recognition.onstart=()=>{$('voiceStatus').textContent='LISTENING · SPEAK NATURALLY';$('voiceViz').classList.add('active');};
 recognition.onend=()=>{if(handsFree&&!speaking){recognition.continuous=true;resumeListening();}else if(!handsFree){$('voiceStatus').textContent='VOICE CHAT OFF';$('voiceViz').classList.remove('active');}};
 recognition.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){handsFree=false;$('handsFree').textContent='Enable hands-free voice';$('voiceStatus').textContent='MICROPHONE PERMISSION NEEDED';}else if(e.error!=='no-speech')$('voiceStatus').textContent='VOICE INPUT PAUSED';};
 recognition.onresult=e=>{let finalText='';for(let i=e.resultIndex;i<e.results.length;i++){const words=e.results[i][0].transcript.trim();$('liveTranscript').textContent=words;if(e.results[i].isFinal)finalText+=words+' ';}if(finalText.trim()){ $('liveTranscript').textContent='';ask(finalText.trim());}};
}else{$('voiceStatus').textContent='VOICE RECOGNITION NOT SUPPORTED IN THIS BROWSER';$('handsFree').disabled=true;}
$('handsFree').onclick=()=>{
 if(!recognition)return;
 if(handsFree){handsFree=false;clearTimeout(restartTimer);try{recognition.stop();}catch(e){}$('handsFree').textContent='Enable hands-free voice';$('voiceStatus').textContent='VOICE CHAT OFF';$('voiceViz').classList.remove('active');}
 else{handsFree=true;$('handsFree').textContent='Turn off hands-free voice';$('voiceStatus').textContent='REQUESTING MICROPHONE…';try{recognition.start();}catch(e){handsFree=false;$('handsFree').textContent='Enable hands-free voice';$('voiceStatus').textContent='TAP ENABLE AGAIN';}}
};
$('listen').onclick=()=>{if(handsFree){$('voiceStatus').textContent='HANDS-FREE IS ALREADY ACTIVE';return;}if(!recognition)return;recognition.continuous=false;$('voiceStatus').textContent='LISTENING · ASK YOUR QUESTION';try{recognition.start();}catch(e){$('voiceStatus').textContent='PLEASE WAIT AND TRY AGAIN';}};
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js?v=6',{updateViaCache:'none'}).then(reg=>reg.update()).catch(()=>{}));
let installPrompt;$('install').hidden=true;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install').hidden=false;});
$('install').onclick=async()=>{if(installPrompt){installPrompt.prompt();installPrompt=null;$('install').hidden=true;}};
