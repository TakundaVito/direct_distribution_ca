import type { CatalogItem } from './catalog-types';
export type SearchOptions={q:string;kind:string;sort:string};
export function searchCatalog(items:CatalogItem[],{q,kind,sort}:SearchOptions){
 const terms=q.trim().toLocaleLowerCase('en-CA').split(/\s+/).filter(Boolean);
 const result=items.filter(i=>(!['product','rental'].includes(kind)||i.kind===kind)&&terms.every(term=>`${i.name} ${i.category} ${i.description}`.toLocaleLowerCase('en-CA').includes(term)));
 if(sort==='price-low')result.sort((a,b)=>a.priceCents-b.priceCents);
 else if(sort==='price-high')result.sort((a,b)=>b.priceCents-a.priceCents);
 else result.sort((a,b)=>a.name.localeCompare(b.name,'en-CA'));
 return result;
}
