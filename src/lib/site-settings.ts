import 'server-only';
import { eq } from 'drizzle-orm';
import { db } from './db';
import { env } from './env';
import { commerceSettings } from '@/db/schema';
import { knowledgeSchema,seoSchema,defaultSeo } from './workspace-input';
export async function getKnowledge(){if(!env().DATABASE_URL)return {entries:[]};const [row]=await db().select().from(commerceSettings).where(eq(commerceSettings.key,'knowledge'));const parsed=knowledgeSchema.safeParse(row?.value);return parsed.success?parsed.data:{entries:[]};}
export async function getSeoSettings(){if(!env().DATABASE_URL)return defaultSeo;const [row]=await db().select().from(commerceSettings).where(eq(commerceSettings.key,'seo'));const parsed=seoSchema.safeParse(row?.value);return parsed.success?parsed.data:defaultSeo;}
