"use server";
import { revalidatePath } from "next/cache";
import { requireWorkspace } from "@/lib/access";
import { db } from "@/lib/db";
import { saveSimulation,deleteSimulation,saveDraft,importSimulations } from "@/lib/simulator/service";
import { simulationSchema } from "@/lib/simulator/schema";
function message(error:unknown){return error instanceof Error&&error.message==="CONFLICT"?"Esta simulación cambió en otra pestaña. Recarga antes de guardar.":"No se pudo guardar. Revisa los valores, tu acceso y la conexión e inténtalo de nuevo.";}
export async function save(workspaceId:string,raw:unknown){
 const {user}=await requireWorkspace(workspaceId);
 try{const result=await saveSimulation(db,user,workspaceId,raw);revalidatePath(`/w/${workspaceId}/simulator`);return {ok:true as const,simulation:{id:result.id,name:result.name,revision:result.revision,input:simulationSchema.parse(result.input)}};}
 catch(error){return {ok:false as const,error:message(error)};}
}
export async function remove(workspaceId:string,id:string,revision:number){
 const {user}=await requireWorkspace(workspaceId);
 try{await deleteSimulation(db,user,workspaceId,id,revision);revalidatePath(`/w/${workspaceId}/simulator`);return {ok:true as const};}catch(error){return {ok:false as const,error:message(error)};}
}
export async function draft(workspaceId:string,input:unknown,revision:number){
 const {user}=await requireWorkspace(workspaceId);
 try{const result=await saveDraft(db,user,workspaceId,input,revision);return {ok:true as const,revision:result.revision};}catch(error){return {ok:false as const,error:message(error)};}
}

export async function previewImport(workspaceId:string,raw:unknown){
 await requireWorkspace(workspaceId);
 try{const {importSchema}=await import("@/lib/simulator/import");const rows=importSchema.parse(raw);const duplicates=await db.simulation.count({where:{workspaceId,legacyId:{in:rows.map(x=>x.legacyId)}}});return {ok:true as const,duplicates};}catch{return {ok:false as const,error:"El respaldo no contiene simulaciones compatibles."};}
}
export async function importSaved(workspaceId:string,raw:unknown){
 const {user}=await requireWorkspace(workspaceId);
 try{const counts=await importSimulations(db,user,workspaceId,raw);const rows=await db.simulation.findMany({where:{workspaceId},orderBy:{updatedAt:"desc"}});revalidatePath(`/w/${workspaceId}/simulator`);return {ok:true as const,...counts,simulations:rows.map(s=>({id:s.id,name:s.name,revision:s.revision,input:simulationSchema.parse(s.input)}))};}catch{return {ok:false as const,error:"No se importó ningún cambio. Revisa el respaldo o vuelve a intentarlo."};}
}
