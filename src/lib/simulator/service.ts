import type { Prisma, PrismaClient } from "@prisma/client";
import { calculateSimulation } from "./finance";
import { simulationSchema } from "./schema";
import { z } from "zod";
export const saveSchema=z.object({ id:z.string().cuid().optional(), revision:z.number().int().min(1).optional(), name:z.string().trim().min(1).max(100), input:simulationSchema }).strict();
type Actor={id:string;sessionVersion:number};
export async function workspaceMutation<T>(db:PrismaClient,actor:Actor,workspaceId:string,fn:(tx:Prisma.TransactionClient)=>Promise<T>,timeoutMs=15000):Promise<T>{
 return db.$transaction(async tx=>{
  const user=await tx.user.findUnique({where:{id:actor.id}});
  const member=await tx.membership.findUnique({where:{userId_workspaceId:{userId:actor.id,workspaceId}}});
  if(!user?.active||user.mustChangePassword||user.sessionVersion!==actor.sessionVersion||!member)throw new Error("ACCESS");
  return fn(tx);
 },{isolationLevel:"Serializable",timeout:timeoutMs});
}
export async function saveSimulation(db:PrismaClient,actor:Actor,workspaceId:string,raw:unknown){
 const data=saveSchema.parse(raw); calculateSimulation(data.input);
 return workspaceMutation(db,actor,workspaceId,async tx=>{
  let id=data.id;
  if(id){
   if(!data.revision)throw new Error("CONFLICT");
   const changed=await tx.simulation.updateMany({where:{id,workspaceId,revision:data.revision},data:{name:data.name,input:data.input,revision:{increment:1}}});
   if(changed.count!==1)throw new Error("CONFLICT");
  }else{
   const created=await tx.simulation.create({data:{workspaceId,name:data.name,input:data.input}}); id=created.id;
  }
  await tx.auditEvent.create({data:{actorId:actor.id,action:data.id?"SIMULATION_UPDATED":"SIMULATION_CREATED",targetId:id}});
  return tx.simulation.findFirstOrThrow({where:{id,workspaceId}});
 });
}
export async function deleteSimulation(db:PrismaClient,actor:Actor,workspaceId:string,id:string,revision:number){
 z.string().cuid().parse(id);z.number().int().positive().parse(revision);
 return workspaceMutation(db,actor,workspaceId,async tx=>{
  const removed=await tx.simulation.deleteMany({where:{id,workspaceId,revision}});
  if(removed.count!==1)throw new Error("CONFLICT");
  await tx.auditEvent.create({data:{actorId:actor.id,action:"SIMULATION_DELETED",targetId:id}});
 });
}
export async function saveDraft(db:PrismaClient,actor:Actor,workspaceId:string,raw:unknown,revision:number){
 const input=simulationSchema.parse(raw);calculateSimulation(input);z.number().int().nonnegative().parse(revision);
 return workspaceMutation(db,actor,workspaceId,async tx=>{
  if(revision===0){return tx.simulationDraft.create({data:{userId:actor.id,workspaceId,input}});}
  const changed=await tx.simulationDraft.updateMany({where:{userId:actor.id,workspaceId,revision},data:{input,revision:{increment:1}}});
  if(changed.count!==1)throw new Error("CONFLICT");
  return tx.simulationDraft.findUniqueOrThrow({where:{userId_workspaceId:{userId:actor.id,workspaceId}}});
 });
}

export async function importSimulations(db:PrismaClient,actor:Actor,workspaceId:string,raw:unknown){
 const {importSchema}=await import("./import");const rows=importSchema.parse(raw);rows.forEach(row=>calculateSimulation(row.input));
 return workspaceMutation(db,actor,workspaceId,async tx=>{
  const existing=await tx.simulation.findMany({where:{workspaceId,legacyId:{in:rows.map(x=>x.legacyId)}},select:{legacyId:true}});
  const ids=new Set(existing.map(x=>x.legacyId)),fresh=rows.filter(x=>!ids.has(x.legacyId));
  if(fresh.length)await tx.simulation.createMany({data:fresh.map(row=>({workspaceId,...row}))});
  await tx.auditEvent.create({data:{actorId:actor.id,action:"SIMULATIONS_IMPORTED",targetId:workspaceId}});
  return {created:fresh.length,skipped:rows.length-fresh.length};
 });
}

