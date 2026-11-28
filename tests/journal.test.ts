import { it,expect } from 'vitest';
import { existsSync } from 'node:fs';
import { journal,findArticle,filterJournal } from '../src/lib/journal';
it('keeps published story URLs unique and cover images available',()=>{expect(new Set(journal.map(a=>a.slug)).size).toBe(journal.length);for(const article of journal){expect(article.slug).toMatch(/^[a-z0-9-]+$/);expect(existsSync('public'+article.image)).toBe(true);expect(article.sections.length).toBeGreaterThan(0);}});
it('finds exact article slugs without falling back to unrelated stories',()=>{expect(findArticle(journal[0].slug)?.title).toBe(journal[0].title);expect(findArticle('not-a-real-story')).toBeUndefined();});
it('combines journal search with topic filters',()=>{expect(filterJournal('RENTAL','Event guides')).toHaveLength(1);expect(filterJournal('rental','News')).toHaveLength(0);expect(filterJournal('','All')).toHaveLength(journal.length);});
