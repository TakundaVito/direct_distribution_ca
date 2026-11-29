import { assistantInput,assistantContext,parseAssistantReply } from '@/lib/assistant';
import { getCatalog } from '@/lib/catalog';
import { checkOrigin,errorResponse,readJson } from '@/lib/http';
import { CommerceError } from '@/lib/commerce-input';
import { allowRequest } from '@/lib/rate-limit';
import { getKnowledge } from '@/lib/site-settings';
import { env } from '@/lib/env';
let usage={count:0,reset:0};
export function GET(){return Response.json({configured:!!process.env.GROQ_API_KEY},{headers:{'Cache-Control':'no-store'}});}
export async function POST(request:Request){try{
 checkOrigin(request);const body=await readJson(request,assistantInput,16000);const key=process.env.GROQ_API_KEY;
 if(!key)throw new CommerceError(503,'The AI assistant is not connected yet. You can still search the collection or start a booking request.');
 const preview=env().CATALOG_MODE==='preview';if(!await allowRequest(request,preview,'assistant',20))throw new CommerceError(429,'You have reached the hourly chat limit. Please try again later.');
 const now=Date.now();if(usage.reset<=now)usage={count:0,reset:now+3600000};if(usage.count>=100)throw new CommerceError(429,'The assistant is busy. Please try again later.');usage.count++;
 const catalog=await getCatalog();const knowledge=await getKnowledge();
 const response=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.GROQ_MODEL||'openai/gpt-oss-20b',messages:[{role:'system',content:assistantContext(catalog,preview,knowledge.entries.filter(e=>e.published).map(({title,content})=>({title,content})))},...body.messages],max_completion_tokens:1500,stream:false}),signal:AbortSignal.timeout(20000),cache:'no-store'});
 if(!response.ok)throw new CommerceError(response.status===429?429:503,'The assistant is temporarily unavailable. Please try again shortly.');
 const reply=parseAssistantReply(await response.json());if(!reply)throw new CommerceError(503,'The assistant could not complete its reply. Please try again.');
 return Response.json({reply},{headers:{'Cache-Control':'no-store'}});
 }catch(error){return errorResponse(error);}}
