import { eq,desc,and } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { products,productImages,rentalItems,photoPackages,payments,orders,commerceSettings,auditLog } from '@/db/schema';
import { getKnowledge,getSeoSettings } from '@/lib/site-settings';
import { workspaceInput } from '@/lib/workspace-input';
import { checkOrigin,readJson,errorResponse } from '@/lib/http';
import { CommerceError } from '@/lib/commerce-input';
import { env } from '@/lib/env';
export async function GET(){try{const identity=await requireAdmin();const [items,rentals,packages,transactions,knowledge,seo]=await Promise.all([
 db().select({id:products.id,name:products.name,slug:products.slug,description:products.description,priceCents:products.priceCents,category:products.category,stock:products.stock,published:products.published,image:productImages.url}).from(products).leftJoin(productImages,and(eq(productImages.productId,products.id),eq(productImages.position,0))).orderBy(products.name).limit(200),
 db().select().from(rentalItems).orderBy(rentalItems.name).limit(200),db().select().from(photoPackages).orderBy(photoPackages.name).limit(100),
 db().select({id:payments.id,orderId:payments.orderId,providerId:payments.providerId,amountCents:payments.amountCents,currency:payments.currency,status:payments.status,createdAt:payments.createdAt,email:orders.email,customer:orders.name,orderStatus:orders.status}).from(payments).innerJoin(orders,eq(orders.id,payments.orderId)).orderBy(desc(payments.createdAt)).limit(100),getKnowledge(),getSeoSettings()]);
 return Response.json({items,rentals,packages,transactions,knowledge,seo,owner:identity.role==='owner',preview:env().CATALOG_MODE==='preview',paypalEnvironment:env().PAYPAL_ENV},{headers:{'Cache-Control':'private, no-store'}});
 }catch(error){return errorResponse(error);}}
export async function POST(request:Request){try{checkOrigin(request);const identity=await requireAdmin();const body=await readJson(request,workspaceInput,100000);if(['knowledge','seo'].includes(body.action)&&identity.role!=='owner')throw new CommerceError(403,'Only the business owner can publish AI knowledge or SEO changes.');
 await db().transaction(async tx=>{let entityId=identity.user.id;
 if(body.action==='knowledge'||body.action==='seo'){await tx.insert(commerceSettings).values({key:body.action,value:body.value}).onConflictDoUpdate({target:commerceSettings.key,set:{value:body.value,updatedAt:new Date()}});}
 else {const {action,id,...input}=body;entityId=id??randomUUID();
  if(action==='product'){const {image,...values}=input as Extract<typeof body,{action:'product'}>;if(id){const [row]=await tx.update(products).set(values).where(eq(products.id,id)).returning();if(!row)throw new CommerceError(404,'Product not found.');await tx.delete(productImages).where(and(eq(productImages.productId,id),eq(productImages.position,0)));}else await tx.insert(products).values({...values,id:entityId});await tx.insert(productImages).values({productId:entityId,url:image,alt:values.name,width:1000,height:1000,position:0});}
  else if(action==='rentalItem'){const {image,...values}=input as Extract<typeof body,{action:'rentalItem'}>;if(id){const [row]=await tx.update(rentalItems).set({...values,imageUrl:image,imageAlt:values.name}).where(eq(rentalItems.id,id)).returning();if(!row)throw new CommerceError(404,'Rental item not found.');}else await tx.insert(rentalItems).values({...values,id:entityId,imageUrl:image,imageAlt:values.name});}
  else {const values=input as Extract<typeof body,{action:'photoPackage'}>;if(id){const [row]=await tx.update(photoPackages).set(values).where(eq(photoPackages.id,id)).returning();if(!row)throw new CommerceError(404,'Package not found.');}else await tx.insert(photoPackages).values({...values,id:entityId});}
 }
 await tx.insert(auditLog).values({actorId:identity.user.id,action:body.action+'.updated',entityType:body.action,entityId,details:{updated:true}});
 });return Response.json({message:'Changes saved.'});
 }catch(error){const code=(error as {cause?:{code?:string}})?.cause?.code;if(code==='23505')return errorResponse(new CommerceError(409,'That web address is already in use. Choose a different URL name.'));return errorResponse(error);}}
