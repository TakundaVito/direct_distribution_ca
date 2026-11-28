import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import type { JournalArticle } from '@/lib/journal';
export function JournalCard({article}:{article:JournalArticle}){return <Link href={'/news/'+article.slug} className="journal-card"><div className="journal-card-image"><Image src={article.image} alt={article.imageAlt} fill sizes="(max-width:700px) 90vw, 30vw"/><span>{article.category}</span></div><div className="journal-card-copy"><p className="journal-date"><time dateTime={article.date}>28 November 2026</time> · DD Journal</p><h3>{article.title}</h3><p>{article.excerpt}</p><span className="journal-read">Read the story<ArrowUpRight size={16}/></span></div></Link>;}
