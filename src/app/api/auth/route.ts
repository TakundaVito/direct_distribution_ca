import { z } from 'zod';
import { sessionClient } from '@/lib/supabase/session';
import { authConfigured,currentUser } from '@/lib/auth';
import { allowRequest } from '@/lib/rate-limit';
import { checkOrigin,readJson,errorResponse } from '@/lib/http';
import { CommerceError } from '@/lib/commerce-input';
import { env } from '@/lib/env';
const input=z.discriminatedUnion('action',[
 z.object({action:z.literal('signIn'),email:z.email().max(254),password:z.string().min(1).max(128)}).strict(),
 z.object({action:z.literal('signUp'),email:z.email().max(254),password:z.string().min(12).max(128),name:z.string().trim().min(2).max(100)}).strict(),
 z.object({action:z.literal('reset'),email:z.email().max(254)}).strict(),
 z.object({action:z.literal('updatePassword'),password:z.string().min(12).max(128)}).strict(),
 z.object({action:z.literal('signOut')}).strict()
]);
export async function POST(request:Request){try{
 checkOrigin(request);if(!authConfigured())throw new CommerceError(503,'Account sign-in is temporarily unavailable. Please try again later.');
 if(!await allowRequest(request,env().CATALOG_MODE==='preview','auth',20))throw new CommerceError(429,'Too many attempts. Please try again later.');
 const body=await readJson(request,input),client=await sessionClient();
 if(body.action==='signOut'){await client.auth.signOut();return Response.json({message:'You are signed out.'});}
 if(body.action==='reset'){await client.auth.resetPasswordForEmail(body.email,{redirectTo:new URL('/auth/callback?next=/account/password',env().NEXT_PUBLIC_SITE_URL).toString()});return Response.json({message:'If an account matches that email, a password reset link will arrive shortly.'});}
 if(body.action==='updatePassword'){if(!await currentUser())throw new CommerceError(401,'Open your password reset link or sign in first.');const {error}=await client.auth.updateUser({password:body.password});if(error)throw new CommerceError(400,'The password could not be updated. Open a fresh reset link and try again.');return Response.json({message:'Password updated.',redirect:'/account'});}
 if(body.action==='signUp'){const {error}=await client.auth.signUp({email:body.email,password:body.password,options:{data:{display_name:body.name},emailRedirectTo:new URL('/auth/callback',env().NEXT_PUBLIC_SITE_URL).toString()}});if(error)throw new CommerceError(400,'Account creation could not be completed. Check your details or try signing in.');return Response.json({message:'Check your email to confirm your account, then sign in.'});}
 const {error}=await client.auth.signInWithPassword({email:body.email,password:body.password});if(error)throw new CommerceError(401,'The email or password was not recognised.');return Response.json({message:'Signed in.',redirect:'/account'});
 }catch(error){return errorResponse(error);}}
