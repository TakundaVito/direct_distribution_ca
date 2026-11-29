import { z } from 'zod';
const image=z.string().regex(/^\/(?:logo\.jpg|catalog\/[a-zA-Z0-9-]+\.jpg)$/,'Choose an image from the collection.');
const base={id:z.uuid().optional(),name:z.string().trim().min(2).max(150),slug:z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(150),description:z.string().trim().min(1).max(4000),published:z.boolean()};
export const knowledgeSchema=z.object({entries:z.array(z.object({id:z.uuid(),title:z.string().trim().min(2).max(150),content:z.string().trim().min(1).max(2000),published:z.boolean()}).strict()).max(30)}).strict().refine(v=>new Set(v.entries.map(e=>e.id)).size===v.entries.length,'Each knowledge entry must have its own ID.');
export const seoPaths=['/','/products','/rentals','/photography','/bookings','/contact','/news'] as const;
export const seoSchema=z.object({siteName:z.string().trim().min(2).max(80),pages:z.array(z.object({path:z.enum(seoPaths),title:z.string().trim().min(2).max(70),description:z.string().trim().min(10).max(180)}).strict()).max(7)}).strict().refine(v=>new Set(v.pages.map(p=>p.path)).size===v.pages.length,'Use one SEO entry per page.');
export const workspaceInput=z.discriminatedUnion('action',[
 z.object({action:z.literal('product'),...base,priceCents:z.number().int().min(1).max(100000000),stock:z.number().int().min(0).max(100000),category:z.string().trim().min(1).max(80),image}).strict(),
 z.object({action:z.literal('rentalItem'),...base,priceCents:z.number().int().min(0).max(100000000),depositCents:z.number().int().min(0).max(100000000).nullable(),rateUnit:z.string().trim().max(40).nullable(),bufferDays:z.number().int().min(0).max(30),category:z.string().trim().min(1).max(80),image}).strict(),
 z.object({action:z.literal('photoPackage'),...base,priceCents:z.number().int().min(0).max(100000000).nullable()}).strict(),
 z.object({action:z.literal('knowledge'),value:knowledgeSchema}).strict(),
 z.object({action:z.literal('seo'),value:seoSchema}).strict()
]);
export type Knowledge=z.infer<typeof knowledgeSchema>;
export type SeoSettings=z.infer<typeof seoSchema>;
export const defaultSeo:SeoSettings={siteName:'Direct Distribution SupplyNest',pages:[]};
