import {createHash} from "node:crypto";
import {Prisma,type PrismaClient} from "@prisma/client";
import {z} from "zod";
import {privacyConfig,NOTICE_VERSION} from "./config";
import {workspaceMutation} from "../simulator/service";
type Actor={id:string;sessionVersion:number};
export function controllerFingerprint(){const c=privacyConfig();return createHash("sha256").update(JSON.stringify([c.name,c.address,c.email])).digest("hex");}
export function contactFingerprint(c:{name:string;email:string;phone:string}){return createHash("sha256").update(JSON.stringify([controllerFingerprint(),c.name,c.email,c.phone])).digest("hex");}
export const grantSchema=z.object({scope:z.enum(["OPERATIONS","PROSPECTING"]),subjectId:z.string().max(200).default(""),enabled:z.boolean(),confirmed:z.boolean().default(false),revision:z.string().max(40).default("")}).strict().refine(v=>v.scope==="OPERATIONS"?v.subjectId==="":v.subjectId.length>0);
const active=()=>({enabled:true,noticeVersion:NOTICE_VERSION});
export async function setSharing(db:PrismaClient,actor:Actor,w:string,raw:unknown){
 const input=grantSchema.parse(raw),c=privacyConfig();
 if(input.enabled&&(!c.ready||!input.confirmed))throw new Error("Completa el aviso y confirma tu autorización antes de compartir.");
 return workspaceMutation(db,actor,w,async tx=>{
  const member=await tx.membership.findUniqueOrThrow({where:{userId_workspaceId:{userId:actor.id,workspaceId:w}}});
  if(member.role!=="ADMIN")throw new Error("ACCESS");
  const contact=input.scope==="PROSPECTING"?await tx.client.findFirst({where:{workspaceId:w,id:input.subjectId},select:{name:true,email:true,phone:true}}):null;
  if(input.scope==="PROSPECTING"&&!contact)throw new Error("Contacto no disponible en este espacio.");
  const key={workspaceId:w,scope:input.scope,subjectId:input.subjectId},existing=await tx.dataSharingGrant.findUnique({where:{workspaceId_scope_subjectId:key}});
  if((existing?.changedAt.toISOString()??"")!==input.revision)throw new Error("La autorización cambió. Recarga antes de continuar.");
  const data={enabled:input.enabled,noticeVersion:NOTICE_VERSION,controllerFingerprint:contact?contactFingerprint(contact):controllerFingerprint(),actorId:actor.id,changedAt:new Date()};
  await tx.dataSharingGrant.upsert({where:{workspaceId_scope_subjectId:key},create:{...key,...data},update:data});
  await tx.auditEvent.create({data:{actorId:actor.id,action:`SHARING_${input.scope}_${input.enabled?"GRANTED":"REVOKED"}_${NOTICE_VERSION}`,targetId:w+(input.subjectId?":"+input.subjectId:"")+":"+data.controllerFingerprint}});
 });
}
async function admin(tx:Prisma.TransactionClient,a:Actor){const u=await tx.user.findUnique({where:{id:a.id}});if(!u?.active||!u.superadmin||u.mustChangePassword||u.sessionVersion!==a.sessionVersion)throw new Error("ACCESS");}
export async function sharingDashboard(db:PrismaClient,a:Actor){
 return db.$transaction(async tx=>{await admin(tx,a);if(!privacyConfig().ready)return {spaces:[],contacts:[]};
  const grants=await tx.dataSharingGrant.findMany({where:active(),include:{workspace:{select:{name:true}}}});
  const spaces=[];for(const g of grants.filter(g=>g.scope==="OPERATIONS"&&g.controllerFingerprint===controllerFingerprint())){const where={workspaceId:g.workspaceId};spaces.push({id:g.workspaceId,name:g.workspace.name,clients:await tx.client.count({where}),documents:await tx.financialDocument.count({where}),entries:await tx.timeEntry.count({where}),since:g.changedAt.toISOString()});}
  const contacts=[];for(const g of grants.filter(g=>g.scope==="PROSPECTING")){const c=await tx.client.findFirst({where:{workspaceId:g.workspaceId,id:g.subjectId},select:{id:true,name:true,email:true,phone:true}});if(c&&g.controllerFingerprint===contactFingerprint(c))contacts.push({...c,workspace:g.workspace.name,workspaceId:g.workspaceId,since:g.changedAt.toISOString()});}
  return {spaces,contacts};
 },{isolationLevel:"Serializable",timeout:30000});
}
export async function centralExport(db:PrismaClient,a:Actor,scope:"OPERATIONS"|"PROSPECTING"){
 if(!privacyConfig().ready)throw new Error("PRIVACY_NOT_READY");
 return db.$transaction(async tx=>{await admin(tx,a);
  const grants=await tx.dataSharingGrant.findMany({where:{...active(),scope},include:{workspace:{select:{name:true}}}}),data=[];
  for(const g of grants){
   if(scope==="PROSPECTING"){const c=await tx.client.findFirst({where:{workspaceId:g.workspaceId,id:g.subjectId},select:{name:true,email:true,phone:true}});if(c&&g.controllerFingerprint===contactFingerprint(c))data.push({workspaceId:g.workspaceId,workspace:g.workspace.name,...c,authorizedAt:g.changedAt.toISOString()});continue;}
   if(g.controllerFingerprint!==controllerFingerprint())continue;
   const where={workspaceId:g.workspaceId};
   data.push({workspaceId:g.workspaceId,name:g.workspace.name,authorizedAt:g.changedAt.toISOString(),clients:await tx.client.findMany({where}),projects:await tx.project.findMany({where}),entries:await tx.timeEntry.findMany({where}),expenses:await tx.expense.findMany({where}),documents:await tx.financialDocument.findMany({where}),payments:await tx.documentPayment.findMany({where}),expensePayments:await tx.expensePayment.findMany({where}),settings:await tx.workspaceSettings.findUnique({where:{workspaceId:g.workspaceId}}),templates:await tx.documentTemplate.findMany({where}),discountPresets:await tx.discountPreset.findMany({where}),simulations:await tx.simulation.findMany({where}),simulationDrafts:await tx.simulationDraft.findMany({where}),timers:await tx.workTimer.findMany({where}),claims:await tx.billingClaim.findMany({where}),sequences:await tx.documentSequence.findMany({where})});
  }
  await tx.auditEvent.create({data:{actorId:a.id,action:`CENTRAL_EXPORT_${scope}`,targetId:`${grants.length} grants;notice=${NOTICE_VERSION}`}});
  return {format:"hora-clara-admin-export",version:1,purpose:scope,noticeVersion:NOTICE_VERSION,exportedAt:new Date().toISOString(),data};
 },{isolationLevel:"Serializable",timeout:60000});
}
