export default async function handler(req,res){
 if(req.method!=='POST')return res.status(405).json({error:'Method not allowed'});
 const question=String(req.body?.question||'').trim();
 if(!question||question.length>500)return res.status(400).json({error:'Please send a question under 500 characters.'});
 const q=question.toLowerCase();
 if(/biggest|largest/.test(q)&&/building|structure/.test(q)){
  return res.status(200).json({answer:'There is no single answer unless we define “biggest”. By floor area, the New Century Global Center in Chengdu, China, is commonly listed among the world’s largest buildings, at about 1.7 million square metres. By enclosed volume, the Boeing Everett Factory in Washington State, USA, is often cited as the largest. If you mean tallest building, that is a different category.'});
 }
 try{
  const search=new URL('https://en.wikipedia.org/w/api.php');
  search.search=new URLSearchParams({action:'query',list:'search',srsearch:question,srlimit:'1',format:'json',origin:'*'}).toString();
  const sr=await fetch(search,{headers:{'User-Agent':'Jarvis31William/1.0'}});
  if(!sr.ok)throw new Error('Wikipedia search failed');
  const sd=await sr.json();const hit=sd.query?.search?.[0];
  if(!hit)return res.status(200).json({answer:'I could not find a useful encyclopedia match. Try adding a name, place, or more detail to your question.'});
  const url='https://en.wikipedia.org/api/rest_v1/page/summary/'+encodeURIComponent(hit.title);
  const rr=await fetch(url,{headers:{'User-Agent':'Jarvis31William/1.0'}});
  if(!rr.ok)throw new Error('Summary lookup failed');
  const page=await rr.json();const answer=String(page.extract||hit.snippet||'').replace(/<[^>]*>/g,'');
  if(!answer)throw new Error('No summary available');
  return res.status(200).json({answer:answer.length>1200?answer.slice(0,1197)+'...':answer,source:page.content_urls?.desktop?.page||null});
 }catch(e){return res.status(503).json({error:'Knowledge lookup is temporarily unavailable'});}
}