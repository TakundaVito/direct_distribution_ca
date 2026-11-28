import { it,expect } from 'vitest';
import snapshot from '../src/data/catalog.json';
import { searchCatalog } from '../src/lib/catalog-search';
import type { CatalogItem } from '../src/lib/catalog-types';
const items=snapshot.map(i=>({...i,kind:i.kind as 'product'|'rental',id:i.slug,preview:true,depositCents:null,rateUnit:null,bufferDays:0})) satisfies CatalogItem[];
it('searches names, categories and descriptions without case sensitivity',()=>{const result=searchCatalog(items,{q:'  ARCH  ',kind:'all',sort:'name'});expect(result.some(i=>i.slug==='arch-rental')).toBe(true);expect(searchCatalog(items,{q:'no-such-item-xyz',kind:'all',sort:'name'})).toEqual([]);});
it('filters by collection and sorts integer prices',()=>{const result=searchCatalog(items,{q:'',kind:'rental',sort:'price-low'});expect(result.every(i=>i.kind==='rental')).toBe(true);expect(result.map(i=>i.priceCents)).toEqual(result.map(i=>i.priceCents).sort((a,b)=>a-b));expect(searchCatalog(items,{q:'arch',kind:'product',sort:'name'})).toHaveLength(0);});
