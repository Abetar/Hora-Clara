import {createHash} from "node:crypto";
import {assertJsonBudget} from "../security/json";
import {z} from "zod";
import {Prisma,type PrismaClient} from "@prisma/client";
import {discountPresetSchema,clientSchema,projectSchema,entrySchema,expenseSchema,documentSchema,settingsSchema,designSchema,defaultDesign,defaultSettings,paymentSchema,expensePaymentSchema} from "./schema";
import {simulationSchema,defaultSimulation} from "../simulator/schema";
import {calculateDocument,cents,cash} from "./finance";
import {readOperations,type Snapshot} from "./service";
import {workspaceMutation} from "../simulator/service";
type Row=Record<string,unknown>;
const object=z.record(z.string(),z.unknown());
const str=(v:unknown)=>z.string().max(200).parse(v);
const list=(v:unknown)=>z.array(object).max(10000).parse(v??[]);
const norm=(s:string)=>s.trim().toLocaleLowerCase("es-MX");
const hash=(s:string)=>createHash("sha256").update(s).digest("hex");
const canonical=(v:unknown):string=>JSON.stringify(v&&typeof v==="object"?Array.isArray(v)?v.map(x=>JSON.parse(canonical(x))):Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b)).map(([k,x])=>[k,JSON.parse(canonical(x))])):v??null);
export async function exportBackup(db:PrismaClient,a:{id:string;sessionVersion:number},w:string){const data=await readOperations(db,a,w);const simulations=await db.simulation.findMany({where:{workspaceId:w}});const timer=data.timer?{elapsedMs:(BigInt(data.timer.elapsedMs)+(data.timer.startedAt?BigInt(Math.max(0,Date.now()-new Date(String(data.timer.startedAt)).getTime())):0n)).toString()}:null;return {format:"hora-clara-cloud",version:1,workspaceId:w,exportedAt:new Date().toISOString(),data:{timer,discountPresets:data.discountPresets,clients:data.clients,projects:data.projects,entries:data.entries,expenses:data.expenses,documents:data.documents,payments:data.payments,expensePayments:data.expensePayments,templates:data.templates,settings:data.settings,simulations}};}
export function normalizeBackup(raw:unknown,w:string){
 assertJsonBudget(raw);
 const envelope=object.parse(raw),native=envelope.format==="hora-clara-cloud";
 if(native&&envelope.version!==1)throw new Error("Versión de respaldo no compatible.");
 const same=native&&envelope.workspaceId===w,map=(kind:string,id:unknown)=>same?str(id):"imp_"+hash(w+"|"+kind+"|"+str(id)).slice(0,32);
 const req=(kind:string,id:string)=>{const h=hash(w+kind+id);return `${h.slice(0,8)}-${h.slice(8,12)}-4${h.slice(13,16)}-a${h.slice(17,20)}-${h.slice(20,32)}`;};
 let source:Row;
 const warnings:string[]=[];
 if(native)source=object.parse(envelope.data);
 else{
  const integral=envelope.format==="hora-clara-integral";
  if(integral&&envelope.version!==1)throw new Error("Versión integral no compatible.");
  const base=integral?(envelope.base?object.parse(envelope.base):{}):envelope.version===1?envelope:{};
  const docs=integral?object.parse(envelope.documents):envelope.version===2?envelope:{version:2,docs:[],brand:{name:"Mi empresa",contact:"",color:"#1764c0",logo:""}};
  const meta=integral?object.parse(envelope.integration):{},commercial=meta.commercial?object.parse(meta.commercial):{};
  if(!integral&&envelope.version!==1&&envelope.version!==2)throw new Error("Formato histórico no reconocido.");
  if(Object.keys(base).length&&base.version!==1||docs.version!==2)throw new Error("Versión histórica no compatible.");
  const names=new Map<string,Row>();for(const c of list(meta.clients)){const parsed=clientSchema.parse(c);if(names.has(norm(parsed.name)))throw new Error("Clientes duplicados en el respaldo.");names.set(norm(parsed.name),{id:str(c.id),...parsed});}
  const entries=list(base.entries),expenses=list(base.expenses),documents=list(docs.docs),projects=new Map<string,Row>();
  if(docs.draft){const draft=object.parse(docs.draft),lines=list(draft.lines);const meaningful=!!String(draft.client??"").trim()||!!String(draft.project??"").trim()||!!String(draft.notes??"").trim()||lines.some(l=>String(l.description??"").trim()||Number(l.rate??0)>0);
   if(meaningful){if(!String(draft.client??"").trim()||!String(draft.date??"").trim()||!String(draft.period??"").trim())throw new Error("El respaldo contiene un borrador con datos pero sin cliente, fecha o periodo. Complétalo en la versión original y vuelve a exportar; no se importó parcialmente.");const existing=documents.find(d=>d.id===draft.id);if(!existing||canonical(existing)!==canonical(draft)){documents.push({...draft,id:existing?"draft:"+str(draft.id):draft.id,status:"Borrador",folio:null});warnings.push("Se conserva también el borrador de documento guardado en la aplicación original.");}}
   else warnings.push("El borrador vacío generado por la aplicación original no contiene datos y se omite.");
  }
  for(const row of [...entries,...expenses,...documents]){const name=String(row.client??"").trim();if(name&&!names.has(norm(name)))names.set(norm(name),{id:"name:"+norm(name),...clientSchema.parse({name})});}
  const clientId=(name:unknown)=>names.get(norm(String(name??"")))?.id as string|undefined;
  for(const row of [...entries,...documents]){const name=String(row.project??"").trim(),cid=clientId(row.client);if(name&&cid){const key=cid+"|"+norm(name);if(!projects.has(key))projects.set(key,{id:"project:"+hash(key).slice(0,32),name,clientId:cid});}}
  const projectId=(row:Row)=>projects.get(clientId(row.client)+"|"+norm(String(row.project??"")))?.id??null;
  const rawBrand=docs.brand?object.parse(docs.brand):{},defaultConfig=settingsSchema.parse({...defaultSettings,name:rawBrand.name??"Mi empresa",contact:rawBrand.contact??"",fiscal:rawBrand.fiscal??{},rate:commercial.rate??350,vat:commercial.vat??16,retIsr:commercial.retIsr??0,retVat:commercial.retVat??0,prefix:commercial.prefix??"HC",bank:commercial.payment??"",design:{...defaultDesign,color:rawBrand.color??defaultDesign.color,logo:rawBrand.logo??""}});
  const payments:Row[]=[];
  const convertedDocs=documents.map(row=>{
   const type=row.type==="Cotización"?"QUOTE":row.type==="Recibo de pago"?"RECEIPT":row.type==="Cuenta de cobro"?"BILL":null;if(!type)throw new Error("Tipo de documento histórico desconocido.");
   const brand=row.brand?object.parse(row.brand):rawBrand;
   const input={type,clientId:clientId(row.client),projectId:projectId(row),date:row.date,period:row.period,lines:list(row.lines).map(l=>({...l,description:String(l.description??"").trim()||"Concepto pendiente",source:String(l.source??"").replace(/^h:/,"time:").replace(/^g:/,"expense:")})),discounts:[],retIsr:row.retIsr??0,retVat:row.retVat??0,notes:row.notes??"",terms:"",receiptPaymentId:null,design:{...defaultDesign,color:brand.color??defaultDesign.color,logo:brand.logo??"",logoSize:brand.logoSize==="large"?90:brand.logoSize==="small"?40:60}};
   const parsed=documentSchema.parse(input),totals=calculateDocument(parsed);
   // Preserve the exact cents produced by the historical PDF engine, including its rounding policy.
   const oldLines=list(row.lines).map(l=>{const base=Math.round((Number(l.qty)*Number(l.rate)+Number.EPSILON)*100),tax=Math.round(base*Number(l.vat)/100);return {base,tax};});
   const base=oldLines.reduce((s,l)=>s+l.base,0),vat=oldLines.reduce((s,l)=>s+l.tax,0),ri=Math.round(base*parsed.retIsr/100),rv=Math.round(vat*parsed.retVat/100);
   totals.lines=totals.lines.map((l,i)=>({...l,gross:cash(BigInt(oldLines[i].base)),base:cash(BigInt(oldLines[i].base)),tax:cash(BigInt(oldLines[i].tax)),total:cash(BigInt(oldLines[i].base+oldLines[i].tax))}));
   Object.assign(totals,{subtotalGross:cash(BigInt(base)),subtotal:cash(BigInt(base)),vat:cash(BigInt(vat)),retIsr:cash(BigInt(ri)),retVat:cash(BigInt(rv)),total:cash(BigInt(base+vat-ri-rv))});
   const client=names.get(norm(String(row.client)))!;
   const snapshot:Snapshot={schemaVersion:1,input:parsed,totals,client:{...client,fiscal:row.clientFiscal??client.fiscal},project:String(row.project??""),brand:settingsSchema.parse({...defaultConfig,name:brand.name??defaultConfig.name,contact:brand.contact??defaultConfig.contact,fiscal:brand.fiscal??{}}),legacy:{format:"hora-clara-original",document:row}};
   for(const p of list(row.payments))payments.push({...p,documentId:row.id,requestId:req("payment",str(p.id))});
   const status=row.status==="Borrador"?"DRAFT":row.status==="Cancelado"?"CANCELLED":"ISSUED";
   return{id:str(row.id),legacyId:str(row.id),type,status,clientId:parsed.clientId,projectId:parsed.projectId,date:parsed.date,period:parsed.period,folio:status==="DRAFT"?null:row.folio,input:parsed,snapshot,revision:1,receiptPaymentId:null};
  });
  const scenarios=list(base.scenarios);
  if(base.sim){const current={...defaultSimulation,...object.parse(base.sim)};simulationSchema.parse(current);if(!scenarios.some(s=>canonical(s.sim)===canonical(current))){scenarios.push({id:"current:"+hash(canonical(current)),name:"Simulación actual del respaldo",sim:current});warnings.push("La simulación actual no guardada se conserva como una simulación reutilizable.");}}
  let timer:null|{elapsedMs:string}=null;
  if(typeof base.timer==="number"&&base.timer>0){const end=typeof base.timerPaused==="number"?base.timerPaused:typeof envelope.exportedAt==="string"?Date.parse(envelope.exportedAt):NaN;if(!Number.isFinite(end)||end<base.timer)throw new Error("El respaldo contiene un cronómetro sin fecha de exportación válida. Expórtalo nuevamente desde la versión original.");timer={elapsedMs:String(Math.floor(end-base.timer))};warnings.push("El tiempo del cronómetro se restaura pausado en el instante del respaldo; no suma tiempo posterior a la exportación.");}
  source={timer,clients:[...names.values()],projects:[...projects.values()],entries:entries.map(row=>({...row,clientId:clientId(row.client),projectId:projectId(row)})),expenses:expenses.map(row=>({...row,clientId:clientId(row.client)??null,projectId:null,frequency:row.recurring?"MONTHLY":"ONCE"})),documents:convertedDocs,payments,expensePayments:list(meta.expensePayments).map(row=>({...row,requestId:req("expensePayment",str(row.id))})),templates:[],settings:defaultConfig,simulations:scenarios.map(row=>({id:row.id,legacyId:row.id,name:row.name,input:{...defaultSimulation,...object.parse(row.sim)}}))};
 }
 const sourceOf=(source:string)=>{if(source.startsWith("time:"))return "time:"+map("entry",source.slice(5));if(source.startsWith("expense:")){const [,id,period]=source.split(":");return `expense:${map("expense",id)}:${period}`;}if(source)throw new Error("Referencia de concepto no reconocida.");return "";};
 const clients=list(source.clients).map(row=>({id:map("client",row.id),legacyId:row.legacyId?str(row.legacyId):!native?str(row.id):null,workspaceId:w,...clientSchema.parse({...row,rate:row.rate==null?null:Number(row.rate)})}));
 const projects=list(source.projects).map(row=>({id:map("project",row.id),legacyId:row.legacyId?str(row.legacyId):!native?str(row.id):null,workspaceId:w,...projectSchema.parse({...row,clientId:map("client",row.clientId)})}));
 const entries=list(source.entries).map(row=>{const {useTimer,...data}=entrySchema.parse({...row,clientId:map("client",row.clientId),projectId:row.projectId?map("project",row.projectId):null,hours:Number(row.hours),billed:Number(row.billed),rate:Number(row.rate)});void useTimer;return{id:map("entry",row.id),legacyId:row.legacyId?str(row.legacyId):!native?str(row.id):null,workspaceId:w,...data,rate:data.rate??0};});
 const expenses=list(source.expenses).map(row=>({id:map("expense",row.id),legacyId:row.legacyId?str(row.legacyId):!native?str(row.id):null,workspaceId:w,...expenseSchema.parse({...row,clientId:row.clientId?map("client",row.clientId):null,projectId:row.projectId?map("project",row.projectId):null,qty:Number(row.qty),unit:Number(row.unit),vat:Number(row.vat)})}));
 const documents=list(source.documents).map(row=>{
  const old=object.parse(row.input),input=documentSchema.parse({...old,clientId:map("client",old.clientId),projectId:old.projectId?map("project",old.projectId):null,receiptPaymentId:old.receiptPaymentId?map("payment",old.receiptPaymentId):null,lines:list(old.lines).map(l=>({...l,source:sourceOf(String(l.source??""))}))});
  const status=z.enum(["DRAFT","ISSUED","CANCELLED"]).parse(row.status),snapshot=row.snapshot?object.parse(row.snapshot):null;
  if(!snapshot&&status!=="DRAFT")throw new Error("Documento definitivo sin copia histórica.");
  let historical:Snapshot|null=null;
  if(snapshot){const original=snapshot as unknown as Snapshot,computed=calculateDocument(input);if(!original.legacy&&canonical(computed)!==canonical({...original.totals,lines:original.totals.lines.map(l=>({...l,source:sourceOf(l.source)}))}))throw new Error("Los importes del documento no coinciden con sus conceptos.");let totals=computed;
   if(original.legacy){
    const archive=object.parse(original.legacy);if(archive.format!=="hora-clara-original")throw new Error("Formato de archivo histórico no reconocido.");
    const historical=object.parse(archive.document),lines=list(historical.lines);
    if(lines.length!==input.lines.length||input.discounts.length||Number(historical.retIsr??0)!==input.retIsr||Number(historical.retVat??0)!==input.retVat)throw new Error("El documento histórico no coincide con el respaldo original.");
    const values=lines.map((row,i)=>{const current=input.lines[i];if(Number(row.qty)!==current.qty||Number(row.rate)!==current.rate||Number(row.vat)!==current.vat)throw new Error("Precios históricos modificados en el respaldo.");const base=Math.round((current.qty*current.rate+Number.EPSILON)*100),tax=Math.round(base*current.vat/100);return{base,tax};});
    const base=values.reduce((s,l)=>s+l.base,0),vat=values.reduce((s,l)=>s+l.tax,0),ri=Math.round(base*input.retIsr/100),rv=Math.round(vat*input.retVat/100);
    totals={...computed,lines:computed.lines.map((line,i)=>({...line,gross:cash(BigInt(values[i].base)),base:cash(BigInt(values[i].base)),tax:cash(BigInt(values[i].tax)),total:cash(BigInt(values[i].base+values[i].tax))})),subtotalGross:cash(BigInt(base)),subtotal:cash(BigInt(base)),vat:cash(BigInt(vat)),retIsr:cash(BigInt(ri)),retVat:cash(BigInt(rv)),total:cash(BigInt(base+vat-ri-rv))};
    const expected={...original.totals,lines:original.totals.lines.map(l=>({...l,source:sourceOf(l.source)}))};if(canonical(totals)!==canonical(expected))throw new Error("Los importes históricos no coinciden con el generador original.");
   }if(!totals||!/^-?\d+\.\d{2}$/.test(totals.total)||cents(totals.total)<0n)throw new Error("Importe histórico inválido.");historical={...original,input,totals:{...totals,lines:totals.lines.map((l,i)=>({...l,source:input.lines[i]?.source??""}))},brand:settingsSchema.parse(original.brand)};}
  return {id:map("document",row.id),workspaceId:w,type:input.type,status,correctionOfId:row.correctionOfId?map("document",row.correctionOfId):null,deletedAt:row.deletedAt?new Date(z.iso.datetime().parse(row.deletedAt)):null,clientId:input.clientId,projectId:input.projectId,date:input.date,period:input.period,folio:row.folio?z.string().max(120).parse(row.folio):null,input,snapshot:historical as unknown as Prisma.InputJsonValue,receiptPaymentId:row.receiptPaymentId?map("payment",row.receiptPaymentId):null,legacyId:row.legacyId?str(row.legacyId):null};
 });
 const payments=list(source.payments).map(row=>({id:map("payment",row.id),legacyId:row.legacyId?str(row.legacyId):!native?str(row.id):null,workspaceId:w,...paymentSchema.parse({...row,documentId:map("document",row.documentId),amount:Number(row.amount),requestId:req("payment",str(row.id))})}));
 const expensePayments=list(source.expensePayments).map(row=>({id:map("expensePayment",row.id),legacyId:row.legacyId?str(row.legacyId):!native?str(row.id):null,workspaceId:w,...expensePaymentSchema.parse({...row,expenseId:map("expense",row.expenseId),amount:Number(row.amount),requestId:req("expensePayment",str(row.id))})}));
 const templates=list(source.templates).map(row=>({id:map("template",row.id),workspaceId:w,name:z.string().min(1).max(100).parse(row.name),input:designSchema.parse(row.input),version:z.number().int().positive().parse(row.version??1)}));
 const simulations=list(source.simulations).map(row=>({id:map("simulation",row.id),workspaceId:w,name:z.string().min(1).max(100).parse(row.name),input:simulationSchema.parse(row.input),legacyId:row.legacyId?str(row.legacyId):null}));
 const discountPresets=list(source.discountPresets).map(row=>({id:map("discountPreset",row.id),workspaceId:w,name:z.string().min(1).max(120).parse(row.name),input:discountPresetSchema.parse(row.input)}));
 const timer=source.timer?z.object({elapsedMs:z.string().regex(/^\d+$/).refine(v=>BigInt(v)<=36000000000n,"El cronómetro supera 10000 horas.")}).parse(source.timer):null;
 const config=settingsSchema.parse(source.settings??defaultSettings);
 for(const [name,rows] of Object.entries({clients,projects,entries,expenses,documents,payments,expensePayments,templates,simulations})){if(new Set(rows.map(r=>r.id)).size!==rows.length)throw new Error(`Identificadores repetidos en ${name}.`);}
 if(new Set(clients.map(c=>norm(c.name))).size!==clients.length)throw new Error("El respaldo contiene nombres de clientes duplicados.");
 const clientIds=new Set(clients.map(c=>c.id)),projectMap=new Map(projects.map(p=>[p.id,p])),docMap=new Map(documents.map(d=>[d.id,d])),expenseIds=new Set(expenses.map(e=>e.id));
 for(const row of [...projects,...entries,...expenses,...documents]){if(row.clientId&&!clientIds.has(row.clientId))throw new Error("Referencia a cliente no incluido en el respaldo.");if("projectId" in row&&row.projectId&&projectMap.get(row.projectId)?.clientId!==row.clientId)throw new Error("Proyecto y cliente no corresponden.");}
 const checkedCorrections=new Set<string>();
 for(const document of documents){let current=document;const path=new Set<string>();while(current.correctionOfId&&!checkedCorrections.has(current.id)){if(path.has(current.id))throw new Error("El historial de correcciones contiene un ciclo.");path.add(current.id);const parent=docMap.get(current.correctionOfId);if(!parent||parent.type!==current.type)throw new Error("La corrección no tiene un documento original compatible en el respaldo.");if(!current.deletedAt&&current.status==="ISSUED"&&parent.status!=="CANCELLED")throw new Error("Una corrección emitida debe sustituir un documento cancelado.");current=parent;}for(const id of path)checkedCorrections.add(id);}

 for(const p of payments){const doc=docMap.get(p.documentId);if(!doc||doc.type!=="BILL"||doc.status!=="ISSUED"||doc.deletedAt)throw new Error("Pago sin cuenta de cobro activa.");}
 for(const p of expensePayments)if(!expenseIds.has(p.expenseId))throw new Error("Pago sin gasto de origen.");
 for(const doc of documents){const paid=payments.filter(p=>p.documentId===doc.id).reduce((s,p)=>s+cents(p.amount),0n);const snapshot=doc.snapshot as unknown as Snapshot;if(paid>cents(snapshot?.totals.total??0))throw new Error("Los pagos superan el total de un documento.");if(doc.type==="RECEIPT"&&!snapshot?.legacy&&(!doc.receiptPaymentId||!payments.some(p=>p.id===doc.receiptPaymentId)))throw new Error("Recibo sin pago real.");}
 const claims=documents.filter(d=>!d.deletedAt&&d.type==="BILL"&&d.status==="ISSUED").flatMap(d=>d.input.lines.filter(l=>l.source).map(l=>({workspaceId:w,source:l.source,documentId:d.id})));
 if(new Set(claims.map(c=>c.source)).size!==claims.length)throw new Error("El respaldo cobra una actividad o gasto en dos documentos.");
 return {timer,warnings,discountPresets,clients,projects,entries,expenses,documents,payments,expensePayments,templates,simulations,settings:config,claims};
}
export async function importBackup(db:PrismaClient,a:{id:string;sessionVersion:number},w:string,raw:unknown,preview:boolean){
 const data=normalizeBackup(raw,w);
 return workspaceMutation(db,a,w,async tx=>{
  const membership=await tx.membership.findUniqueOrThrow({where:{userId_workspaceId:{userId:a.id,workspaceId:w}}});if(membership.role!=="ADMIN")throw new Error("Solo el administrador del espacio importa respaldos.");
  const groups=["clients","projects","entries","expenses","documents","payments","expensePayments","templates","simulations","discountPresets"] as const;
  const tables={discountPresets:tx.discountPreset,clients:tx.client,projects:tx.project,entries:tx.timeEntry,expenses:tx.expense,documents:tx.financialDocument,payments:tx.documentPayment,expensePayments:tx.expensePayment,templates:tx.documentTemplate,simulations:tx.simulation};
  const counts:Record<string,{new:number;duplicates:number}>={},fresh:Record<string,Row[]>={};
  // Concrete tables are accessed through a narrow CRUD shape solely for the backup batch.
  type Batch={findMany(args:{where:{workspaceId:string}}):Promise<Row[]>;createMany(args:{data:Row[]}):Promise<unknown>};
  for(const key of groups){const table=tables[key] as unknown as Batch,existing=await table.findMany({where:{workspaceId:w}}),byId=new Map(existing.map(r=>[r.id,r]));fresh[key]=[];let duplicates=0;
   for(const row of data[key]){const old=byId.get(row.id)??("legacyId" in row&&row.legacyId?existing.find(r=>r.legacyId===row.legacyId):undefined);if(!old&&key==="clients"&&existing.some(r=>norm(String(r.name))===norm(String((row as unknown as Row).name))))throw new Error("Un cliente del respaldo ya existe con otro identificador: "+String((row as unknown as Row).name));if(old){const fields=Object.keys(row).filter(k=>!["id","requestId"].includes(k));const comparable=(value:unknown)=>value&&typeof value==="object"&&"toFixed" in value?String(value):value;const left=Object.fromEntries(fields.map(k=>[k,comparable(old[k])])),right=Object.fromEntries(fields.map(k=>[k,comparable((row as unknown as Row)[k])]));for(const k of ["rate","hours","billed","qty","unit","vat","amount"])if(k in left&&left[k]!=null&&right[k]!=null){left[k]=Number(left[k]);right[k]=Number(right[k]);}if(canonical(left)!==canonical(right))throw new Error(`Conflicto en ${key}, ID ${row.id}. No se reemplazaron datos.`);duplicates++;}else fresh[key].push(row as unknown as Row);}
   counts[key]={new:fresh[key].length,duplicates};
  }
  const priorSettings=await tx.workspaceSettings.findUnique({where:{workspaceId:w}});if(priorSettings&&canonical(priorSettings.input)!==canonical(data.settings))throw new Error("Los ajustes del respaldo difieren de los actuales. No se reemplazaron.");
  const existingTimer=await tx.workTimer.findUnique({where:{userId_workspaceId:{userId:a.id,workspaceId:w}}});
  if(data.timer&&existingTimer&&(existingTimer.startedAt||existingTimer.elapsedMs!==BigInt(data.timer.elapsedMs)))throw new Error("Ya hay un cronómetro con otro tiempo en este espacio. Regístralo antes de importar; no se reemplazó.");
  if(data.timer)counts.timer={new:existingTimer?0:1,duplicates:existingTimer?1:0};
  if(preview)return{counts,notes:["Importación aditiva y transaccional: no reemplaza datos actuales.","Los conflictos detienen toda la importación.",...data.warnings]};
  for(const key of groups){if(fresh[key].length)await(tables[key] as unknown as Batch).createMany({data:key==="documents"?fresh[key].map(row=>({...row,correctionOfId:null,receiptPaymentId:null,...(row.snapshot===null?{snapshot:Prisma.DbNull}:{})})):fresh[key]});}
  for(const doc of data.documents.filter(d=>d.correctionOfId))await tx.financialDocument.updateMany({where:{id:doc.id,workspaceId:w},data:{correctionOfId:doc.correctionOfId}});
  for(const doc of data.documents.filter(d=>d.receiptPaymentId))await tx.financialDocument.updateMany({where:{id:doc.id,workspaceId:w},data:{receiptPaymentId:doc.receiptPaymentId}});
  if(!priorSettings)await tx.workspaceSettings.create({data:{workspaceId:w,input:data.settings}});
  const existingClaims=await tx.billingClaim.findMany({where:{workspaceId:w,source:{in:data.claims.map(c=>c.source)}}}),claimMap=new Map(existingClaims.map(c=>[c.source,c.documentId]));
  for(const claim of data.claims)if(claimMap.has(claim.source)&&claimMap.get(claim.source)!==claim.documentId)throw new Error("Una fuente ya fue cobrada por otro documento.");
  const newClaims=data.claims.filter(c=>!claimMap.has(c.source));if(newClaims.length)await tx.billingClaim.createMany({data:newClaims});
  for(const doc of data.documents.filter(d=>d.folio)){const match=doc.folio!.match(/-(CC|COT|REC)-(\d{4})-(\d+)$/);if(match){const year=Number(match[2]),next=Number(match[3])+1;if(!Number.isSafeInteger(next))throw new Error("Folio fuera de rango.");const key={workspaceId_type_year:{workspaceId:w,type:doc.type,year}},sequence=await tx.documentSequence.findUnique({where:key});if(!sequence)await tx.documentSequence.create({data:{workspaceId:w,type:doc.type,year,next}});else if(sequence.next<next)await tx.documentSequence.update({where:key,data:{next}});}}
  if(data.timer&&!existingTimer)await tx.workTimer.create({data:{userId:a.id,workspaceId:w,startedAt:null,elapsedMs:BigInt(data.timer.elapsedMs)}});
  await tx.auditEvent.create({data:{actorId:a.id,action:"BACKUP_IMPORTED",targetId:w}});return{counts,notes:["Respaldo importado por completo."]};
 },60000);
}
