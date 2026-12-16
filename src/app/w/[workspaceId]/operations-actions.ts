"use server";
import {requireWorkspace} from "@/lib/access";
import {db} from "@/lib/db";
import {mutateOperations,readOperations} from "@/lib/operations/service";
import {z} from "zod";
export async function operate(workspaceId:string,action:string,input:unknown){
 const {user}=await requireWorkspace(workspaceId);
 try{const result=await mutateOperations(db,user,workspaceId,action,input);return{ok:true as const,data:JSON.parse(JSON.stringify(result)) as unknown};}
 catch(error){const e=error as {code?:string;message?:string};return{ok:false as const,error:error instanceof z.ZodError?error.issues[0]?.message??"Revisa los campos.":e.code==="P2002"?"El folio, pago, cliente o concepto ya está registrado. No se duplicó.":e.code==="P2034"?"Otro usuario modificó estos datos. Recarga y vuelve a intentarlo.":e.code?"No se pudo completar la operación. Revisa las referencias.":e.message==="ACCESS"?"Tu acceso cambió. Vuelve a entrar.":e.message??"No se pudo completar la operación."};}
}
export async function refreshOperations(workspaceId:string){const {user}=await requireWorkspace(workspaceId);try{return JSON.parse(JSON.stringify(await readOperations(db,user,workspaceId)));}catch{throw new Error("La conexión se interrumpió. Recarga para consultar el estado guardado.");}}
