import { it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
function files(dir:string):string[]{return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(resolve(dir,e.name)):/\.tsx?$/.test(e.name)?[resolve(dir,e.name)]:[]);}
it('server credentials cannot enter any client import graph',()=>{
 const all=files(resolve('src'));
 function visit(file:string,seen:Set<string>){
  if(seen.has(file))return;seen.add(file);const source=readFileSync(file,'utf8');
  expect(source,`${file} is reachable from a client module`).not.toMatch(/SUPABASE_SERVICE_ROLE_KEY|GROQ_API_KEY|import\s+['"]server-only['"]/);
  for(const m of source.matchAll(/(?:from\s*|import\s*)['"]([^'"]+)['"]/g)){
   if(!m[1].startsWith('.')&&!m[1].startsWith('@/'))continue;
   const base=m[1].startsWith('@/')?resolve('src',m[1].slice(2)):resolve(dirname(file),m[1]);
   const dependency=all.find(f=>f===base+'.ts'||f===base+'.tsx'||f===resolve(base,'index.ts')||f===resolve(base,'index.tsx'));
   if(dependency)visit(dependency,seen);
  }
 }
 for(const file of all)if(/^\s*['"]use client['"]/.test(readFileSync(file,'utf8')))visit(file,new Set());
 expect(readFileSync('src/lib/supabase/service.ts','utf8')).toContain("import 'server-only'");
});
