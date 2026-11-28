import { z } from 'zod';
import { CommerceError } from './commerce-input';
export const userAction=z.object({id:z.uuid(),action:z.enum(['suspend','restore']),reason:z.string().trim().min(3).max(300)}).strict();
export function assertUserManagement(actorRole:string,actorId:string,targetId:string,targetRole?:string){
 if(actorRole!=='owner')throw new CommerceError(403,'Only the owner can manage users.');
 if(actorId===targetId)throw new CommerceError(403,'You cannot suspend or restore your own account here.');
 if(targetRole)throw new CommerceError(403,'Business administrator accounts are protected. Manage these through the owner provisioning process.');
}
export function isSuspended(until?:string|null){return !!until&&Date.parse(until)>Date.now();}
