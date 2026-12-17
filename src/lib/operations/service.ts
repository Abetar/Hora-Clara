import type {PrismaClient,Prisma} from "@prisma/client";
import {z} from "zod";
import {workspaceMutation} from "../simulator/service";
import {discountPresetSchema,clientSchema,projectSchema,entrySchema,expenseSchema,documentSchema,paymentSchema,expensePaymentSchema,settingsSchema,defaultSettings,templateSchema,designSchema,applies,type DocumentInput} from "./schema";
import {calculateDocument,cents,cash,D,type DocumentTotals} from "./finance";
const stable=(v:unknown):string=>JSON.stringify(v&&typeof v==="object"?Array.isArray(v)?v.map(x=>JSON.parse(stable(x))):Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b)).map(([k,x])=>[k,JSON.parse(stable(x))])):v??null);
type Actor={id:string;sessionVersion:number};
const json=<T>(v:T):T=>JSON.parse(JSON.stringify(v,(_k,x)=>typeof x==="bigint"?x.toString():x));
export type Snapshot={schemaVersion:number;input:DocumentInput;totals:DocumentTotals;client:Record<string,unknown>;project:string;brand:typeof defaultSettings;legacy?:unknown};
export function snapshotOf(doc:{snapshot:unknown}):Snapshot{return doc.snapshot as Snapshot;}
async function settings(tx:Prisma.TransactionClient,w:string){const row=await tx.workspaceSettings.findUnique({where:{workspaceId:w}});return row?settingsSchema.parse(row.input):defaultSettings;}
async function clientProject(tx:Prisma.TransactionClient,w:string,clientId:string|null,projectId:string|null){
 if(!clientId&&projectId)throw new Error("Selecciona cliente antes de proyecto.");
 const client=clientId?await tx.client.findFirst({where:{id:clientId,workspaceId:w}}):null;
 if(clientId&&!client)throw new Error("Cliente no disponible en este espacio.");
 const project=projectId?await tx.project.findFirst({where:{id:projectId,workspaceId:w,clientId:clientId!}}):null;
 if(projectId&&!project)throw new Error("El proyecto no pertenece al cliente.");return{client,project};
}
async function audit(tx:Prisma.TransactionClient,a:Actor,action:string,targetId:string){await tx.auditEvent.create({data:{actorId:a.id,action,targetId}});}
export async function readOperations(db:PrismaClient,a:Actor,w:string){
 for(let attempt=0;attempt<2;attempt++)try{return await workspaceMutation(db,a,w,async tx=>{
  // A PostgreSQL transaction owns one connection: query sequentially, never pipeline it.
  const clients=await tx.client.findMany({where:{workspaceId:w},orderBy:{name:"asc"}});
  const projects=await tx.project.findMany({where:{workspaceId:w},orderBy:{name:"asc"}});
  const entries=await tx.timeEntry.findMany({where:{workspaceId:w},orderBy:{date:"desc"}});
  const expenses=await tx.expense.findMany({where:{workspaceId:w},orderBy:{month:"desc"}});
  const documents=await tx.financialDocument.findMany({where:{workspaceId:w},orderBy:{updatedAt:"desc"}});
  const payments=await tx.documentPayment.findMany({where:{workspaceId:w}});
  const expensePayments=await tx.expensePayment.findMany({where:{workspaceId:w}});
  const templates=await tx.documentTemplate.findMany({where:{workspaceId:w}});
  const discountPresets=await tx.discountPreset.findMany({where:{workspaceId:w}});
  const config=await settings(tx,w);
  const timer=await tx.workTimer.findUnique({where:{userId_workspaceId:{userId:a.id,workspaceId:w}}});
  const membership=await tx.membership.findUniqueOrThrow({where:{userId_workspaceId:{userId:a.id,workspaceId:w}}});
  const claims=await tx.billingClaim.findMany({where:{workspaceId:w}});
  const revisionRow=await tx.workspaceSettings.findUnique({where:{workspaceId:w},select:{revision:true}});
  return json({clients,projects,entries,expenses,documents,payments,expensePayments,templates,discountPresets,settings:config,timer,role:membership.role,claims,settingsRevision:revisionRow?.revision??0});
 });}catch(error){const code=(error as {code?:string}).code;if(attempt||!["P1017","P1001","P1008","P2024","P2034"].includes(code??""))throw error;}
 throw new Error("No se pudo leer el espacio.");
}
export async function mutateOperations(db:PrismaClient,a:Actor,w:string,action:string,raw:unknown){
 const meta=z.object({id:z.string().max(200).optional(),revision:z.number().int().positive().optional()}).passthrough().parse(raw);const v=raw as Record<string,unknown>;
 return workspaceMutation(db,a,w,async tx=>{
  let result:unknown=null,target=w;
  const revision=meta.revision;
  const guarded=(where:Record<string,unknown>)=>{if(!revision)throw new Error("Falta revisión. Recarga el registro.");return {...where,workspaceId:w,revision};};
  if(action==="client"){
   const data=clientSchema.parse(raw);
   if(meta.id){const update=await tx.client.updateMany({where:guarded({id:meta.id}),data:{...data,revision:{increment:1}}});if(update.count!==1)throw new Error("El cliente cambió. Recarga.");target=meta.id;}
   else target=(await tx.client.create({data:{workspaceId:w,...data}})).id;
   result={id:target};
  }else if(action==="project"){
   const data=projectSchema.parse(raw);await clientProject(tx,w,data.clientId,null);
   if(meta.id){const update=await tx.project.updateMany({where:guarded({id:meta.id}),data:{name:data.name,revision:{increment:1}}});if(update.count!==1)throw new Error("El proyecto cambió. Recarga.");target=meta.id;}
   else target=(await tx.project.create({data:{workspaceId:w,...data}})).id;
   result={id:target};
  }else if(action==="entry"){
   const data=entrySchema.parse(raw),{client}=await clientProject(tx,w,data.clientId,data.projectId),config=await settings(tx,w);
   let hours=data.hours,billed=data.billed;
   if(data.useTimer){if(meta.id)throw new Error("El cronómetro solo puede crear una actividad nueva.");const timer=await tx.workTimer.findUniqueOrThrow({where:{userId_workspaceId:{userId:a.id,workspaceId:w}}});if(timer.startedAt)throw new Error("Pausa el cronómetro antes de registrar.");hours=Number(new D(timer.elapsedMs.toString()).div(3600000).toDecimalPlaces(2));if(hours<=0)hours=.01;}
   if(hours>10000)throw new Error("El tiempo supera el máximo de horas permitido por actividad.");
   if(billed>hours)throw new Error("Las horas cobrables superan las horas reales.");
   const saved={clientId:data.clientId,projectId:data.projectId,date:data.date,task:data.task,hours,billed,rate:data.rate??client?.rate??config.rate};
   if(meta.id){if(await tx.billingClaim.count({where:{workspaceId:w,source:`time:${meta.id}`}}))throw new Error("Una actividad cobrada conserva su información histórica.");const update=await tx.timeEntry.updateMany({where:guarded({id:meta.id}),data:{...saved,revision:{increment:1}}});if(update.count!==1)throw new Error("La actividad cambió. Recarga.");target=meta.id;}
   else target=(await tx.timeEntry.create({data:{workspaceId:w,...saved}})).id;
   if(data.useTimer)await tx.workTimer.delete({where:{userId_workspaceId:{userId:a.id,workspaceId:w}}});result={id:target};
  }else if(action==="expense"){
   const data=expenseSchema.parse(raw);await clientProject(tx,w,data.clientId,data.projectId);
   if(meta.id){if(await tx.billingClaim.count({where:{workspaceId:w,source:{startsWith:`expense:${meta.id}:`}}})||await tx.expensePayment.count({where:{workspaceId:w,expenseId:meta.id}}))throw new Error("El gasto con cobros o pagos conserva su importe histórico. Crea uno nuevo.");const update=await tx.expense.updateMany({where:guarded({id:meta.id}),data:{...data,revision:{increment:1}}});if(update.count!==1)throw new Error("El gasto cambió. Recarga.");target=meta.id;}
   else target=(await tx.expense.create({data:{workspaceId:w,...data}})).id;result={id:target};
  }else if(action==="remove"){
   const kind=z.enum(["entry","expense","project","client","template"]).parse(v.kind),id=z.string().min(1).parse(meta.id);
   if(kind==="entry"){
    if(await tx.billingClaim.count({where:{workspaceId:w,source:`time:${id}`}}))throw new Error("La actividad ya fue cobrada.");const r=await tx.timeEntry.deleteMany({where:guarded({id})});if(r.count!==1)throw new Error("El registro cambió.");
   }else if(kind==="expense"){
    if(await tx.billingClaim.count({where:{workspaceId:w,source:{startsWith:`expense:${id}:`}}})||await tx.expensePayment.count({where:{workspaceId:w,expenseId:id}}))throw new Error("El gasto tiene cobros o pagos.");const r=await tx.expense.deleteMany({where:guarded({id})});if(r.count!==1)throw new Error("El registro cambió.");
   }else if(kind==="client"){
    const used=await tx.project.count({where:{workspaceId:w,clientId:id}})+await tx.timeEntry.count({where:{workspaceId:w,clientId:id}})+await tx.expense.count({where:{workspaceId:w,clientId:id}})+await tx.financialDocument.count({where:{workspaceId:w,clientId:id}});if(used)throw new Error("El cliente tiene historial y no se puede eliminar.");const r=await tx.client.deleteMany({where:guarded({id})});if(r.count!==1)throw new Error("El registro cambió.");await tx.dataSharingGrant.updateMany({where:{workspaceId:w,scope:"PROSPECTING",subjectId:id},data:{enabled:false,actorId:a.id,changedAt:new Date()}});
   }else if(kind==="project"){
    if(await tx.timeEntry.count({where:{workspaceId:w,projectId:id}})||await tx.expense.count({where:{workspaceId:w,projectId:id}})||await tx.financialDocument.count({where:{workspaceId:w,projectId:id}}))throw new Error("El proyecto tiene historial.");const r=await tx.project.deleteMany({where:guarded({id})});if(r.count!==1)throw new Error("El registro cambió.");
   }else{const r=await tx.documentTemplate.deleteMany({where:{workspaceId:w,id}});if(r.count!==1)throw new Error("Plantilla no encontrada.");}target=id;
  }else if(action==="timer"){
   const mode=z.enum(["start","pause","resume","reset"]).parse(v.mode),key={userId_workspaceId:{userId:a.id,workspaceId:w}},timer=await tx.workTimer.findUnique({where:key});
   if(!timer){if(mode!=="start")throw new Error("El cronómetro no está iniciado.");result=await tx.workTimer.create({data:{userId:a.id,workspaceId:w,startedAt:new Date()}});}
   else{
    if(timer.revision!==revision)throw new Error("El cronómetro cambió en otra pestaña. Recarga.");
    if(mode==="start")throw new Error("Ya existe un cronómetro. Reanuda o registra el tiempo.");
    if(mode==="reset"){await tx.workTimer.delete({where:key});result=null;}
    else{if(mode==="pause"&&!timer.startedAt||mode==="resume"&&timer.startedAt)throw new Error("El estado del cronómetro cambió.");const elapsed=timer.elapsedMs+(timer.startedAt?BigInt(Math.max(0,Date.now()-timer.startedAt.getTime())):0n);result=await tx.workTimer.update({where:key,data:{elapsedMs:elapsed,startedAt:mode==="resume"?new Date():null,revision:{increment:1}}});}
   }
  }else if(action==="settings"){
   const member=await tx.membership.findUniqueOrThrow({where:{userId_workspaceId:{userId:a.id,workspaceId:w}}});if(member.role!=="ADMIN")throw new Error("Solo el administrador del espacio modifica la identidad y ajustes fiscales.");
   const input=settingsSchema.parse(v.input),existing=await tx.workspaceSettings.findUnique({where:{workspaceId:w}});
   if(existing){const r=await tx.workspaceSettings.updateMany({where:{workspaceId:w,revision:z.number().int().positive().parse(v.settingsRevision)},data:{input,revision:{increment:1}}});if(r.count!==1)throw new Error("Los ajustes cambiaron. Recarga.");}
   else await tx.workspaceSettings.create({data:{workspaceId:w,input}});result={saved:true};
  }else if(action==="discountPreset"){const input=discountPresetSchema.parse(raw);result=await tx.discountPreset.create({data:{workspaceId:w,name:input.name,input}});target=(result as {id:string}).id;
  }else if(action==="template"){
   const data=templateSchema.parse(raw);result=await tx.documentTemplate.create({data:{workspaceId:w,name:data.name,input:data.design}});target=(result as {id:string}).id;
  }else if(action==="document"){
   let input=documentSchema.parse(v.input);const {client,project}=await clientProject(tx,w,input.clientId,input.projectId);const config=await settings(tx,w);
   if(input.type==="RECEIPT"){
    if(!input.receiptPaymentId)throw new Error("Selecciona un pago real para emitir el recibo.");
    const payment=await tx.documentPayment.findFirst({where:{id:input.receiptPaymentId,workspaceId:w},include:{document:true}});if(!payment||payment.document.status==="CANCELLED"||payment.document.clientId!==input.clientId)throw new Error("El pago no pertenece al cliente.");
    if(input.projectId!==payment.document.projectId)throw new Error("El proyecto debe corresponder al pago seleccionado.");
    input={...input,lines:[{id:"receipt",description:`Pago recibido de ${payment.document.folio}`,qty:1,rate:Number(payment.amount),vat:0,unit:"Pago",detail:payment.note,source:""}],discounts:[],retIsr:0,retVat:0};
   }
   const totals=calculateDocument(input),final=z.boolean().parse(v.final??false);
   const creationKey=!meta.id?z.string().uuid().parse(v.requestId):null;
   if(creationKey){const previous=await tx.financialDocument.findUnique({where:{workspaceId_creationKey:{workspaceId:w,creationKey}}});if(previous){if(previous.deletedAt)throw new Error("Este documento está en la papelera. Restáuralo desde el historial.");if(stable(previous.input)!==stable(input))throw new Error("Este borrador ya se creó. Abre su versión guardada desde el historial.");return json(previous);}}
   let existing=meta.id?await tx.financialDocument.findFirst({where:{id:meta.id,workspaceId:w}}):null;
   if(meta.id&&(!existing||existing.deletedAt||existing.status!=="DRAFT"||existing.revision!==revision))throw new Error("El documento cambió o ya es definitivo. Duplica para crear otro.");
   let original:Awaited<ReturnType<typeof tx.financialDocument.findFirst>>=null;
   if(existing?.correctionOfId){
    original=await tx.financialDocument.findFirst({where:{workspaceId:w,id:existing.correctionOfId,status:"ISSUED",deletedAt:null}});
    if(!original||original.type==="RECEIPT"||original.receiptPaymentId||await tx.documentPayment.count({where:{workspaceId:w,documentId:original.id}}))throw new Error("El documento original cambió o tiene pagos. No se puede sustituir; conserva su historial y revisa la corrección.");
    if(input.type!==original.type)throw new Error("Una corrección debe conservar el tipo de documento original.");
    if(final){await tx.financialDocument.update({where:{id:original.id},data:{status:"CANCELLED",revision:{increment:1}}});await tx.billingClaim.deleteMany({where:{workspaceId:w,documentId:original.id}});await audit(tx,a,"DOCUMENT_REPLACED",original.id);}
   }
   if(final&&input.type==="BILL"){
    const sources=input.lines.map(l=>l.source).filter(Boolean);if(new Set(sources).size!==sources.length)throw new Error("Hay conceptos de origen duplicados.");
    for(const source of sources){
     if(source.startsWith("time:")){const row=await tx.timeEntry.findFirst({where:{workspaceId:w,id:source.slice(5),clientId:input.clientId,...(input.projectId?{projectId:input.projectId}:{}),date:{startsWith:input.period}}});if(!row)throw new Error("La actividad importada ya no pertenece al cliente, proyecto o periodo.");const concept=input.lines.find(l=>l.source===source)!;if(new D(concept.qty).gt(row.hours.toString()))throw new Error("Las horas cobrables del concepto superan las horas reales.");}
     else if(source.startsWith("expense:")){const [,id,period]=source.split(":");const row=await tx.expense.findFirst({where:{workspaceId:w,id,clientId:input.clientId,recharge:true,...(input.projectId?{projectId:input.projectId}:{})}});if(!row||period!==input.period||!applies(row,period))throw new Error("El gasto no es trasladable en ese periodo.");}
     else throw new Error("Origen de concepto no válido.");
    }
   }
   let folio:string|null=null;
   if(final){const year=Number(input.date.slice(0,4)),sequence=await tx.documentSequence.upsert({where:{workspaceId_type_year:{workspaceId:w,type:input.type,year}},create:{workspaceId:w,type:input.type,year,next:2},update:{next:{increment:1}}});folio=`${config.prefix}-${input.type==="BILL"?"CC":input.type==="QUOTE"?"COT":"REC"}-${year}-${String(sequence.next-1).padStart(4,"0")}`;}
   const snapshot:Snapshot={schemaVersion:1,input,totals,client:json(client!) as unknown as Record<string,unknown>,project:project?.name??"",brand:config};
   const data={type:input.type,status:final?"ISSUED":"DRAFT",clientId:input.clientId,projectId:input.projectId,date:input.date,period:input.period,input,snapshot:json(snapshot) as unknown as Prisma.InputJsonValue,receiptPaymentId:final?input.receiptPaymentId:null,folio};
   if(existing){const update=await tx.financialDocument.updateMany({where:{id:existing.id,workspaceId:w,status:"DRAFT",revision},data:{...data,revision:{increment:1}}});if(update.count!==1)throw new Error("El borrador cambió.");result=await tx.financialDocument.findFirstOrThrow({where:{id:existing.id,workspaceId:w}});}
   else result=await tx.financialDocument.create({data:{workspaceId:w,creationKey,...data}});
   target=(result as {id:string}).id;
   if(final&&input.type==="BILL")for(const line of input.lines.filter(l=>l.source))await tx.billingClaim.create({data:{workspaceId:w,source:line.source,documentId:target}});
  }else if(action==="editDocument"){
   const id=z.string().min(1).max(200).parse(meta.id),original=await tx.financialDocument.findFirstOrThrow({where:{workspaceId:w,id,deletedAt:null}});
   if(original.revision!==revision)throw new Error("El documento cambió. Recarga antes de editar.");
   if(original.status==="DRAFT")return json(original);
   if(original.status!=="ISSUED"||original.type==="RECEIPT"||original.receiptPaymentId||await tx.documentPayment.count({where:{workspaceId:w,documentId:id}}))throw new Error("Solo puedes editar documentos emitidos sin pagos vinculados. El historial de cobros se conserva.");
   const pending=await tx.financialDocument.findFirst({where:{workspaceId:w,correctionOfId:id,status:"DRAFT",deletedAt:null}});
   if(pending)return json(pending);
   const input=documentSchema.parse(original.input);
   result=await tx.financialDocument.create({data:{workspaceId:w,correctionOfId:id,type:original.type,clientId:original.clientId,projectId:original.projectId,date:original.date,period:original.period,input,snapshot:original.snapshot as Prisma.InputJsonValue}});target=(result as {id:string}).id;
  }else if(action==="duplicate"){
   const doc=await tx.financialDocument.findFirstOrThrow({where:{workspaceId:w,id:z.string().parse(meta.id),deletedAt:null}}),input=documentSchema.parse(doc.input);
   if(input.type==="RECEIPT")throw new Error("Un recibo solo se genera a partir de un pago real.");
   result=await tx.financialDocument.create({data:{workspaceId:w,type:input.type,clientId:doc.clientId,projectId:doc.projectId,date:doc.date,period:doc.period,input:{...input,lines:input.lines.map(l=>({...l,source:""}))}}});target=(result as {id:string}).id;
  }else if(action==="trashDocument"||action==="restoreDocument"){
   const id=z.string().min(1).max(200).parse(meta.id),doc=await tx.financialDocument.findFirstOrThrow({where:{workspaceId:w,id}});
   if(doc.revision!==revision)throw new Error("El documento cambió. Recarga antes de continuar.");
   if(action==="trashDocument"){
    if(doc.deletedAt)throw new Error("El documento ya está en la papelera.");
    if(doc.receiptPaymentId||await tx.documentPayment.count({where:{workspaceId:w,documentId:id}}))throw new Error("El documento está vinculado a pagos y debe conservarse como soporte del cobro.");
    await tx.financialDocument.update({where:{id},data:{deletedAt:new Date(),revision:{increment:1}}});
    await tx.billingClaim.deleteMany({where:{workspaceId:w,documentId:id}});
   }else{
    if(!doc.deletedAt)throw new Error("El documento ya está fuera de la papelera.");
    if(doc.status==="ISSUED"&&doc.type==="BILL"){
     const input=documentSchema.parse(doc.input),sources=input.lines.filter(l=>l.source).map(l=>l.source);
     if(await tx.billingClaim.count({where:{workspaceId:w,source:{in:sources}}}))throw new Error("No se puede restaurar: alguna actividad o gasto ya se usó en otro documento. Conserva este documento en la papelera para evitar un cobro duplicado.");
     for(const source of sources){
      if(source.startsWith("time:")&&!await tx.timeEntry.findFirst({where:{workspaceId:w,id:source.slice(5),clientId:doc.clientId}}))throw new Error("La actividad original ya no está disponible. No se puede restaurar este documento emitido.");
      if(source.startsWith("expense:")&&!await tx.expense.findFirst({where:{workspaceId:w,id:source.split(":")[1],clientId:doc.clientId}}))throw new Error("El gasto original ya no está disponible. No se puede restaurar este documento emitido.");
      await tx.billingClaim.create({data:{workspaceId:w,source,documentId:id}});
     }
    }
    await tx.financialDocument.update({where:{id},data:{deletedAt:null,revision:{increment:1}}});
   }target=id;
  }else if(action==="cancelDocument"){
   const id=z.string().parse(meta.id),doc=await tx.financialDocument.findFirstOrThrow({where:{workspaceId:w,id,deletedAt:null}});
   if(doc.revision!==revision)throw new Error("El documento cambió.");if(await tx.documentPayment.count({where:{workspaceId:w,documentId:id}}))throw new Error("El documento tiene pagos y no puede cancelarse sin una corrección contable.");
   await tx.financialDocument.update({where:{id},data:{status:"CANCELLED",revision:{increment:1}}});await tx.billingClaim.deleteMany({where:{workspaceId:w,documentId:id}});target=id;
  }else if(action==="payment"){
   const data=paymentSchema.parse(raw),doc=await tx.financialDocument.findFirstOrThrow({where:{id:data.documentId,workspaceId:w,type:"BILL",status:"ISSUED",deletedAt:null}});
   const previous=await tx.documentPayment.findUnique({where:{workspaceId_requestId:{workspaceId:w,requestId:data.requestId}}});
   if(previous){if(previous.documentId!==data.documentId||cents(previous.amount.toString())!==cents(data.amount))throw new Error("La referencia de pago ya fue utilizada.");return json(previous);}
   const paid=await tx.documentPayment.aggregate({where:{workspaceId:w,documentId:doc.id},_sum:{amount:true}}),total=snapshotOf(doc).totals.total;
   if(cents(data.amount)>cents(total)-cents(paid._sum.amount?.toString()??0))throw new Error("El pago supera el saldo pendiente.");
   result=await tx.documentPayment.create({data:{workspaceId:w,...data}});target=(result as {id:string}).id;
  }else if(action==="expensePayment"){
   const data=expensePaymentSchema.parse(raw),expense=await tx.expense.findFirstOrThrow({where:{workspaceId:w,id:data.expenseId}});if(!applies(expense,data.period))throw new Error("El gasto no aplica en ese periodo.");
   const previous=await tx.expensePayment.findUnique({where:{workspaceId_requestId:{workspaceId:w,requestId:data.requestId}}});if(previous){if(previous.expenseId!==data.expenseId||previous.period!==data.period||cents(previous.amount.toString())!==cents(data.amount))throw new Error("Referencia de pago repetida.");return json(previous);}
   const total=cents(new D(expense.qty.toString()).times(expense.unit.toString()).toDecimalPlaces(2).times(new D(1).plus(new D(expense.vat.toString()).div(100))));
   const paid=await tx.expensePayment.aggregate({where:{workspaceId:w,expenseId:expense.id,period:data.period},_sum:{amount:true}});if(cents(data.amount)>total-cents(paid._sum.amount?.toString()??0))throw new Error("El pago supera el costo pendiente del periodo.");
   result=await tx.expensePayment.create({data:{workspaceId:w,...data}});target=(result as {id:string}).id;
  }else throw new Error("Operación no disponible.");
  await audit(tx,a,action.toUpperCase(),target);return json(result);
 });
}
