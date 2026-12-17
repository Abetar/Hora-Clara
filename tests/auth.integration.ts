import {consumeRateLimit} from "../src/lib/security/rate-limit";
import {setSharing,centralExport,sharingDashboard} from "../src/lib/privacy/service";
import {mutateOperations,readOperations,snapshotOf} from "../src/lib/operations/service";
import {exportBackup,importBackup} from "../src/lib/operations/backup";
import {defaultSettings,defaultDesign,type DocumentInput} from "../src/lib/operations/schema";
import {monthlyReport} from "../src/lib/operations/report";
import type {WorkspaceData} from "../src/lib/operations/types";
import { saveSimulation,deleteSimulation,saveDraft,importSimulations } from "../src/lib/simulator/service";
import { defaultSimulation } from "../src/lib/simulator/schema";
import assert from "node:assert/strict";
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { verify } from "argon2";
import { hashPassword } from "../src/lib/password";
const container = "hc-auth-test-" + randomBytes(5).toString("hex");
const password = randomBytes(24).toString("hex");
const adminPassword = randomBytes(24).toString("hex");
const operatorPassword = randomBytes(24).toString("hex");
const dbPort = 55437, appPort = 3218;
const base = `http://127.0.0.1:${appPort}`;
const url = `postgresql://postgres:${password}@127.0.0.1:${dbPort}/hc_test`;
const privacyTest={PRIVACY_CONTROLLER_NAME:"Operador de prueba",PRIVACY_CONTROLLER_ADDRESS:"Domicilio ficticio de prueba",PRIVACY_CONTACT_EMAIL:"privacy@example.invalid"};
Object.assign(process.env,privacyTest);
const env = { ...process.env, DATABASE_URL: url, DATABASE_URL_UNPOOLED: url, AUTH_SECRET: randomBytes(48).toString("base64"), NEXTAUTH_URL: base, BOOTSTRAP_ADMIN_EMAIL: "admin@example.invalid", BOOTSTRAP_ADMIN_PASSWORD: adminPassword };
process.env.AUTH_SECRET=env.AUTH_SECRET;
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
let server: ChildProcess | undefined, created = false;
const pause = (ms: number) => new Promise(r => setTimeout(r, ms));
const run = (exe: string, args: string[]) => execFileSync(exe, args, { env, stdio: "pipe", timeout: 60000 });
class Browser {
 cookies = new Map<string,string>();
 async request(path: string, init: RequestInit = {}) {
  const res = await fetch(base + path, { ...init, redirect: "manual", headers: { ...init.headers, cookie: [...this.cookies].map(([k,v])=>k+"="+v).join("; ") } });
  for (const cookie of res.headers.getSetCookie()) { const pair = cookie.split(";",1)[0]; const at = pair.indexOf("="); this.cookies.set(pair.slice(0,at),pair.slice(at+1)); }
  return res;
 }
 async login(email: string, value: string) {
  const csrf = await (await this.request("/api/auth/csrf")).json() as { csrfToken: string };
  await this.request("/api/auth/callback/credentials", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ csrfToken: csrf.csrfToken, email, password: value, callbackUrl: base, json: "true" }) });
 }
 async session() { return await (await this.request("/api/auth/session")).json() as { user?: { id: string } }; }
}
function actionForm(html: string, match: string) {
 const form = [...html.matchAll(/<form\b[^>]*>([\s\S]*?)<\/form>/g)].map(x=>x[1]).find(x=>x.includes(match));
 assert.ok(form, "Formulario de acción no encontrado");
 const data = new FormData();
 const decode = (s: string) => s.replace(/&quot;/g,'"').replace(/&#x27;|&#39;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&");
 for (const tag of form.matchAll(/<input\b[^>]*>/g)) {
  const name = /name="([^"]+)"/.exec(tag[0])?.[1];
  if (name?.startsWith("$ACTION")) data.append(decode(name),decode(/value="([^"]*)"/.exec(tag[0])?.[1] ?? ""));
 }
 assert.ok([...data.keys()].some(x=>x.startsWith("$ACTION")),"Metadatos de acción ausentes"); return data;
}
async function main() {
 try {
  run("docker", ["run", "--rm", "-d", "--name", container, "-p", `127.0.0.1:${dbPort}:5432`, "-e", `POSTGRES_PASSWORD=${password}`, "-e", "POSTGRES_DB=hc_test", "postgres:17-alpine"]); created = true;
  let ready = false;
  for (let i=0;i<40;i++) { try { run("docker",["exec",container,"pg_isready","-U","postgres"]); ready=true; break; } catch { await pause(500); } }
  assert.ok(ready, "PostgreSQL temporal no inició");
  run(process.execPath,["node_modules/prisma/build/index.js","migrate","deploy"]);
  run(process.execPath,["--import","tsx","scripts/bootstrap.ts"]);
  assert.throws(() => run(process.execPath,["--import","tsx","scripts/bootstrap.ts"]), "bootstrap repetido debe rechazarse");
  const admin = await db.user.findUniqueOrThrow({ where: { email: env.BOOTSTRAP_ADMIN_EMAIL } });
  const own = await db.membership.findFirstOrThrow({ where: { userId: admin.id } });
  const privateWorkspace = await db.workspace.create({ data: { name: "Privado" } });
  const operator = await db.user.create({ data: { email: "operator@example.invalid", passwordHash: await hashPassword(operatorPassword), mustChangePassword: false, memberships: { create: { workspaceId: privateWorkspace.id, role: "OPERATOR" } } } });
  server = spawn(process.execPath,["node_modules/next/dist/bin/next","start","--hostname","127.0.0.1","--port",String(appPort)],{ env, stdio: "ignore" });
  let appReady=false;
  for(let i=0;i<60;i++){ try { if ((await fetch(base+"/login")).ok) { appReady=true; break; } } catch {} await pause(500); }
  assert.ok(appReady, "Next no inició");
  const anonymous = new Browser();
  assert.equal((await anonymous.request("/")).status,200,"landing pública sin login");
  assert.equal((await anonymous.request("/privacy")).status,200,"aviso público");
  const first=await anonymous.request("/login"),csp=first.headers.get("content-security-policy")??"",html=await first.text();
  const nonce=/nonce-([^' ]+)/.exec(csp)?.[1];assert.ok(nonce);assert.ok(html.includes(`nonce="${nonce}"`),"scripts llevan el nonce de la política");assert.ok(!csp.includes("'unsafe-eval'"),"producción sin eval");
  assert.notEqual((await anonymous.request("/login")).headers.get("content-security-policy"),csp,"nonce nuevo por solicitud");
  assert.equal(first.headers.get("strict-transport-security"),"max-age=31536000");assert.match(first.headers.get("cache-control")??"",/no-store/);
  const limits=await Promise.all(Array.from({length:12},()=>consumeRateLimit(db,"test-concurrent","same-subject",5,900)));assert.equal(limits.filter(Boolean).length,5,"límite atómico entre solicitudes concurrentes");

  assert.equal((await anonymous.request("/admin")).headers.get("location"),"/login");
  assert.equal((await anonymous.request("/register")).status,404);
  const a = new Browser(); await a.login(admin.email,adminPassword);
  assert.equal((await a.session()).user?.id,admin.id);
  assert.equal((await a.request("/app")).headers.get("location"),"/password");
  const passwordPage = await (await a.request("/password")).text();
  await Promise.all(Array.from({length:5},()=>consumeRateLimit(db,"password-change",admin.id,5,900)));
  const blockedPassword=actionForm(passwordPage,'name="current"');blockedPassword.set("current",adminPassword);blockedPassword.set("password","a-strong-test-password-123");blockedPassword.set("confirmation","a-strong-test-password-123");
  assert.match(await (await a.request("/password",{method:"POST",headers:{origin:base},body:blockedPassword})).text(),/Demasiados intentos/);await db.loginBucket.deleteMany();

  const passwordForm = actionForm(passwordPage,'name="current"');
  const newPassword = randomBytes(24).toString("hex");
  passwordForm.set("current",adminPassword); passwordForm.set("password",newPassword); passwordForm.set("confirmation",newPassword);
  const changed = await a.request("/password", { method: "POST", headers: { origin: base }, body: passwordForm });
  assert.equal(changed.status,303,"cambio de contraseña mediante formulario");
  const updatedAdmin = await db.user.findUniqueOrThrow({ where: { id: admin.id } });
  assert.equal(updatedAdmin.mustChangePassword,false); assert.equal(await verify(updatedAdmin.passwordHash,newPassword),true);
  assert.equal((await a.session()).user,undefined,"cambio revoca sesión previa");
  await a.login(admin.email,newPassword);
  assert.equal((await a.request("/app")).headers.get("location"),`/w/${own.workspaceId}`,"un solo espacio entra directamente");
  assert.equal((await a.request("/app?elegir=1")).status,200,"selector explícito disponible");
  assert.equal((await a.request(`/w/${own.workspaceId}`)).headers.get("location"),`/w/${own.workspaceId}/dashboard`,"inicio predeterminado es el dashboard");

  await db.user.update({where:{id:admin.id},data:{startPage:"documents"}});assert.equal((await a.request(`/w/${own.workspaceId}`)).headers.get("location"),`/w/${own.workspaceId}/documents`,"preferencia persistente de inicio");await db.user.update({where:{id:admin.id},data:{startPage:"dashboard"}});
  const extra=await db.workspace.create({data:{name:"Segundo espacio de prueba"}});
  await db.membership.create({data:{userId:admin.id,workspaceId:extra.id,role:"ADMIN"}});
  assert.equal((await a.request("/app")).status,200,"varios espacios permiten elegir");
  await db.membership.delete({where:{userId_workspaceId:{userId:admin.id,workspaceId:extra.id}}});
  const actor={id:updatedAdmin.id,sessionVersion:updatedAdmin.sessionVersion};
  const scenario=await saveSimulation(db,actor,own.workspaceId,{name:"Proyecto de prueba",input:defaultSimulation});
  const amended=await saveSimulation(db,actor,own.workspaceId,{id:scenario.id,revision:scenario.revision,name:"Proyecto actualizado",input:{...defaultSimulation,unit:151.2}});
  assert.equal(amended.revision,2);
  await assert.rejects(saveSimulation(db,actor,own.workspaceId,{id:scenario.id,revision:1,name:"Obsoleto",input:defaultSimulation}));
  await assert.rejects(saveSimulation(db,actor,privateWorkspace.id,{id:scenario.id,revision:2,name:"Intrusión",input:defaultSimulation}));
  await assert.rejects(saveSimulation(db,actor,own.workspaceId,{name:"Manipulado",input:defaultSimulation,total:1}));
  const writes=await Promise.allSettled(["Cambio A","Cambio B"].map(name=>saveSimulation(db,actor,own.workspaceId,{id:scenario.id,revision:2,name,input:defaultSimulation})));
  assert.equal(writes.filter(x=>x.status==="fulfilled").length,1,"concurrencia no sobrescribe sin revisión");
  const imported=[{legacyId:"legacy-scenario",name:"Histórico",input:defaultSimulation}];
  assert.equal((await importSimulations(db,actor,own.workspaceId,imported)).created,1);
  assert.equal((await importSimulations(db,actor,own.workspaceId,imported)).skipped,1);
  await assert.rejects(importSimulations(db,actor,own.workspaceId,[...imported,{...imported[0],legacyId:"invalid",input:{...defaultSimulation,billed:900}}]));
  assert.equal(await db.simulation.count({where:{workspaceId:own.workspaceId,legacyId:"invalid"}}),0);
  const operation=async(action:string,input:unknown)=>await mutateOperations(db,actor,own.workspaceId,action,input) as Record<string,unknown>;
  const createdClient=await operation("client",{name:"Cliente integrado",rate:350,fiscal:{}}),cid=String(createdClient.id);
  const createdProject=await operation("project",{name:"Proyecto integrado",clientId:cid}),pid=String(createdProject.id);
  await assert.rejects(mutateOperations(db,actor,privateWorkspace.id,"client",{name:"Intrusión",fiscal:{}}));
  const time=await operation("entry",{clientId:cid,projectId:pid,date:"2026-12-15",task:"Desarrollo web",hours:20,billed:10,rate:null}),entryId=String(time.id);
  assert.equal((await db.timeEntry.findUniqueOrThrow({where:{id:entryId}})).rate.toString(),"350");
  await operation("client",{id:cid,revision:1,name:"Cliente integrado",rate:400,fiscal:{}});
  assert.equal((await db.timeEntry.findUniqueOrThrow({where:{id:entryId}})).rate.toString(),"350","tarifa histórica conservada");
  const expense=await operation("expense",{clientId:cid,projectId:pid,name:"Workspace",month:"2026-12",end:"",frequency:"MONTHLY",qty:4,unit:151.2,vat:16,recharge:true}),expenseId=String(expense.id);
  await operation("timer",{mode:"start"});const timer=await db.workTimer.findUniqueOrThrow({where:{userId_workspaceId:{userId:actor.id,workspaceId:own.workspaceId}}});await operation("timer",{mode:"pause",revision:timer.revision});await db.workTimer.update({where:{userId_workspaceId:{userId:actor.id,workspaceId:own.workspaceId}},data:{elapsedMs:3600000n}});
  await operation("entry",{clientId:cid,projectId:pid,date:"2026-12-15",task:"Con cronómetro",hours:1,billed:1,rate:500,useTimer:true});assert.equal(await db.workTimer.count({where:{userId:actor.id,workspaceId:own.workspaceId}}),0);
  const invoice:DocumentInput={type:"BILL",clientId:cid,projectId:pid,date:"2026-12-15",period:"2026-12",lines:[{id:"web",description:"Desarrollo web",detail:"Con acentos: información, diseño",qty:1,rate:4000,vat:16,unit:"Servicio",source:`time:${entryId}`},{id:"workspace",description:"Workspace",detail:"",qty:4,rate:151.2,vat:16,unit:"Licencias",source:`expense:${expenseId}:2026-12`},{id:"support",description:"Soporte",detail:"",qty:1,rate:250,vat:16,unit:"Servicio",source:""}],discounts:[{id:"loyalty",name:"Fidelidad",reason:"Comercial",type:"PERCENT",value:10,lines:["web"]}],retIsr:0,retVat:0,notes:"Documento de prueba",terms:"Transferencia",design:defaultDesign,receiptPaymentId:null};
  const creationKey=crypto.randomUUID(),draftDoc=await operation("document",{input:invoice,final:false,requestId:creationKey});
  assert.equal((await operation("document",{input:invoice,final:false,requestId:creationKey})).id,draftDoc.id,"reintentos no duplican documentos");
  const issued=await operation("document",{id:draftDoc.id,revision:draftDoc.revision,input:{...invoice,total:1},final:true});const did=String(issued.id);
  assert.equal((issued.snapshot as {totals:{total:string}}).totals.total,"5167.57");
  await assert.rejects(operation("document",{id:did,revision:issued.revision,input:invoice,final:false}));
  await assert.rejects(operation("document",{input:invoice,final:true,requestId:crypto.randomUUID()}),"fuentes ya cobradas no se reutilizan");
  await assert.rejects(operation("entry",{id:entryId,revision:1,clientId:cid,projectId:pid,date:"2026-12-15",task:"Modificar cobrado",hours:20,billed:10,rate:1}));
  const paymentKey=crypto.randomUUID(),payment=await operation("payment",{documentId:did,date:"2026-12-15",amount:100,note:"Parcial",requestId:paymentKey});
  assert.equal((await operation("payment",{documentId:did,date:"2026-12-15",amount:100,note:"Parcial",requestId:paymentKey})).id,payment.id);
  await assert.rejects(operation("payment",{documentId:did,date:"2026-12-15",amount:99999,requestId:crypto.randomUUID()}));
  await assert.rejects(operation("cancelDocument",{id:did,revision:issued.revision}));
  const receipt=await operation("document",{input:{...invoice,type:"RECEIPT",receiptPaymentId:payment.id},final:true,requestId:crypto.randomUUID()});assert.equal((receipt.snapshot as {totals:{total:string}}).totals.total,"100.00");
  await assert.rejects(operation("document",{input:{...invoice,type:"RECEIPT",receiptPaymentId:null},final:true,requestId:crypto.randomUUID()}));
  await operation("settings",{input:{...defaultSettings,name:"Identidad nueva"},settingsRevision:0});
  assert.equal(snapshotOf(await db.financialDocument.findUniqueOrThrow({where:{id:did}})).brand.name,"Mi empresa","identidad histórica congelada");
  await operation("expensePayment",{expenseId,period:"2026-12",date:"2026-12-15",amount:100,note:"Pago parcial gasto",requestId:crypto.randomUUID()});
  const state=await readOperations(db,actor,own.workspaceId) as unknown as WorkspaceData,report=monthlyReport(state,"2026-12");assert.equal(report.received,"100.00");assert.equal(report.issued,"5167.57");assert.equal(report.discounts,"400.00");assert.equal(report.cashFlow,"0.00");
  for(const module of ["dashboard","simulator","hours","expenses","clients","documents","summary","settings","help"]){const response=await a.request(`/w/${own.workspaceId}/${module}`);assert.equal(response.status,200,`módulo ${module} accesible`);const html=await response.text();assert.ok(!html.includes("Pendiente de migración"));}
  const helpHtml=await(await a.request(`/w/${own.workspaceId}/help`)).text();
  assert.ok(helpHtml.includes("66.666667")&&helpHtml.includes("3,336.67"),"guía fiscal con bases y ejemplos");
  assert.equal((await a.request(`/w/${privateWorkspace.id}/help`)).status,404,"guía respeta membresía del espacio");
  assert.equal((await a.request(`/w/${own.workspaceId}/documents/${did}`)).status,200);
  const pdfResponse=await a.request(`/api/w/${own.workspaceId}/documents/${did}/pdf`);assert.equal(pdfResponse.status,200);assert.match(pdfResponse.headers.get("content-type")??"",/application\/pdf/);assert.equal(Buffer.from(await pdfResponse.arrayBuffer()).subarray(0,5).toString(),"%PDF-");
  assert.equal((await a.request(`/api/w/${privateWorkspace.id}/documents/${did}/pdf`)).status,404);
  const many=await operation("document",{input:{...invoice,type:"QUOTE",discounts:[],lines:Array.from({length:120},(_,i)=>({...invoice.lines[2],id:"line-"+i,description:"Concepto largo con acentos: información del servicio "+i}))},final:true,requestId:crypto.randomUUID()});
  const manyPdf=Buffer.from(await(await a.request(`/api/w/${own.workspaceId}/documents/${many.id}/pdf`)).arrayBuffer()).toString("latin1");assert.ok((manyPdf.match(/\/Type\s*\/Page\b/g)??[]).length>1,"PDF de varias páginas");
  const concurrentQuotes=Array.from({length:2},(_,i)=>({input:{...invoice,type:"QUOTE",discounts:[],lines:[{...invoice.lines[2],id:"concurrent-"+i,source:""}]},final:true,requestId:crypto.randomUUID()}));
  const issuedQuotes=await Promise.allSettled(concurrentQuotes.map(payload=>operation("document",payload)));
  const quoteResults=await Promise.all(issuedQuotes.map((result,i)=>result.status==="fulfilled"?Promise.resolve(result.value):operation("document",concurrentQuotes[i])));
  assert.equal(new Set(quoteResults.map(row=>row.folio)).size,2,"folios seguros bajo concurrencia");
  const competingPayments=await Promise.allSettled(Array.from({length:2},()=>operation("payment",{documentId:did,date:"2026-12-15",amount:3000,note:"Prueba concurrente",requestId:crypto.randomUUID()})));
  assert.equal(competingPayments.filter(r=>r.status==="fulfilled").length,1,"pagos concurrentes no exceden el saldo");
  await operation("discountPreset",{name:"Fidelidad frecuente",type:"PERCENT",value:10,reason:"Fidelidad"});
  await operation("timer",{mode:"start"});const exportTimer=await db.workTimer.findUniqueOrThrow({where:{userId_workspaceId:{userId:actor.id,workspaceId:own.workspaceId}}});await operation("timer",{mode:"pause",revision:exportTimer.revision});await db.workTimer.update({where:{userId_workspaceId:{userId:actor.id,workspaceId:own.workspaceId}},data:{elapsedMs:60000n}});
  // Edits are correction drafts: the original stays active until atomic replacement.
  await assert.rejects(operation("editDocument",{id:did,revision:issued.revision}),"pagos vinculados impiden edición destructiva");
  const correctionEntry=await operation("entry",{clientId:cid,projectId:pid,date:"2026-12-15",task:"Actividad para corrección",hours:1,billed:1,rate:100});
  const correctionInput={...invoice,discounts:[],lines:[{...invoice.lines[0],id:"correction-line",qty:1,rate:100,source:`time:${correctionEntry.id}`}]};
  const originalForEdit=await operation("document",{input:correctionInput,final:true,requestId:crypto.randomUUID()}),originalEditId=String(originalForEdit.id),originalEditSnapshot=JSON.stringify(originalForEdit.snapshot);
  await assert.rejects(mutateOperations(db,actor,privateWorkspace.id,"editDocument",{id:originalEditId,revision:originalForEdit.revision}));
  const correctionDraft=await operation("editDocument",{id:originalEditId,revision:originalForEdit.revision});assert.equal(correctionDraft.correctionOfId,originalEditId);assert.equal((await operation("editDocument",{id:originalEditId,revision:originalForEdit.revision})).id,correctionDraft.id,"reabrir no duplica correcciones");
  assert.equal((await db.financialDocument.findUniqueOrThrow({where:{id:originalEditId}})).status,"ISSUED","original sigue vigente durante edición");
  const correctedInput={...correctionInput,lines:correctionInput.lines.map(l=>({...l,rate:125}))};
  const correctionSaved=await operation("document",{id:correctionDraft.id,revision:correctionDraft.revision,input:correctedInput,final:false});
  const beforeCorrection=await readOperations(db,actor,own.workspaceId) as unknown as WorkspaceData;
  const conflictInput={...correctedInput,lines:correctedInput.lines.map(l=>({...l,source:`time:${entryId}`}))};await assert.rejects(operation("document",{id:correctionDraft.id,revision:correctionSaved.revision,input:conflictInput,final:true}),"conflictos revierten sustitución completa");
  assert.equal((await db.financialDocument.findUniqueOrThrow({where:{id:originalEditId}})).status,"ISSUED");
  const corrected=await operation("document",{id:correctionDraft.id,revision:correctionSaved.revision,input:correctedInput,final:true});
  const oldVersion=await db.financialDocument.findUniqueOrThrow({where:{id:originalEditId}});assert.equal(oldVersion.status,"CANCELLED");assert.equal(JSON.stringify(oldVersion.snapshot),originalEditSnapshot,"snapshot anterior inmutable");assert.notEqual(corrected.folio,originalForEdit.folio);assert.equal(await db.billingClaim.count({where:{documentId:String(corrected.id)}}),1);assert.equal(await db.billingClaim.count({where:{documentId:originalEditId}}),0);
  const afterCorrection=await readOperations(db,actor,own.workspaceId) as unknown as WorkspaceData;assert.equal(monthlyReport(afterCorrection,"2026-12").issuedCount,monthlyReport(beforeCorrection,"2026-12").issuedCount,"corrección no duplica documentos vigentes");
  await assert.rejects(operation("document",{id:correctionDraft.id,revision:correctionSaved.revision,input:correctedInput,final:true}),"reintento no sustituye dos veces");
  const paidWhileEditing=await operation("document",{input:{...correctionInput,lines:correctionInput.lines.map(l=>({...l,source:""}))},final:true,requestId:crypto.randomUUID()}),paidCorrection=await operation("editDocument",{id:paidWhileEditing.id,revision:paidWhileEditing.revision});
  await operation("payment",{documentId:paidWhileEditing.id,date:"2026-12-15",amount:1,note:"",requestId:crypto.randomUUID()});await assert.rejects(operation("document",{id:paidCorrection.id,revision:paidCorrection.revision,input:correctedInput,final:true}),"pago recibido durante edición bloquea sustitución");assert.equal((await db.financialDocument.findUniqueOrThrow({where:{id:String(paidWhileEditing.id)}})).status,"ISSUED");
  const raceOriginal=await operation("document",{input:{...correctionInput,lines:correctionInput.lines.map(l=>({...l,source:""}))},final:true,requestId:crypto.randomUUID()}),raceCorrection=await operation("editDocument",{id:raceOriginal.id,revision:raceOriginal.revision});
  const correctionRace=await Promise.allSettled([operation("document",{id:raceCorrection.id,revision:raceCorrection.revision,input:{...correctedInput,lines:correctedInput.lines.map(l=>({...l,source:""}))},final:true}),operation("payment",{documentId:raceOriginal.id,date:"2026-12-15",amount:1,note:"",requestId:crypto.randomUUID()})]);assert.equal(correctionRace.filter(r=>r.status==="fulfilled").length,1,"sustitución y pago concurrentes se excluyen");
  const raceOriginalStored=await db.financialDocument.findUniqueOrThrow({where:{id:String(raceOriginal.id)}});if(raceOriginalStored.status==="CANCELLED")assert.equal(await db.documentPayment.count({where:{documentId:raceOriginalStored.id}}),0,"una sustitución nunca cancela un documento pagado");
  // Recoverable document deletion reuses existing JSON and preserves financial history.
  await assert.rejects(operation("trashDocument",{id:did,revision:issued.revision}),"documentos con pagos conservan soporte");
  const trashEntry=await operation("entry",{clientId:cid,projectId:pid,date:"2026-12-15",task:"Actividad para papelera",hours:1,billed:1,rate:100});
  const trashInput={...invoice,discounts:[],lines:[{...invoice.lines[0],id:"trash-line",qty:1,rate:100,source:`time:${trashEntry.id}`}]};
  const trashBill=await operation("document",{input:trashInput,final:true,requestId:crypto.randomUUID()}),trashBillId=String(trashBill.id),savedSnapshot=JSON.stringify(trashBill.snapshot);
  await assert.rejects(mutateOperations(db,actor,privateWorkspace.id,"trashDocument",{id:trashBillId,revision:trashBill.revision}));
  await operation("trashDocument",{id:trashBillId,revision:trashBill.revision});
  let archived=await db.financialDocument.findUniqueOrThrow({where:{id:trashBillId}});assert.ok(archived.deletedAt);assert.equal(JSON.stringify(archived.snapshot),savedSnapshot,"no se duplica ni recalcula el JSON");assert.equal(await db.billingClaim.count({where:{documentId:trashBillId}}),0);
  assert.equal((await a.request(`/api/w/${own.workspaceId}/documents/${trashBillId}/pdf`)).status,404,"papelera no sirve PDF");
  await assert.rejects(operation("payment",{documentId:trashBillId,date:"2026-12-15",amount:1,note:"",requestId:crypto.randomUUID()}));
  await assert.rejects(operation("duplicate",{id:trashBillId}));
  const replacement=await operation("document",{input:trashInput,final:true,requestId:crypto.randomUUID()});
  await assert.rejects(operation("restoreDocument",{id:trashBillId,revision:archived.revision}),"restauración no duplica fuentes cobradas");
  await operation("trashDocument",{id:replacement.id,revision:replacement.revision});
  await operation("restoreDocument",{id:trashBillId,revision:archived.revision});
  archived=await db.financialDocument.findUniqueOrThrow({where:{id:trashBillId}});assert.equal(archived.deletedAt,null);assert.equal(archived.folio,trashBill.folio);assert.equal(JSON.stringify(archived.snapshot),savedSnapshot);assert.equal(await db.billingClaim.count({where:{documentId:trashBillId}}),1);
  await assert.rejects(operation("trashDocument",{id:trashBillId,revision:trashBill.revision}),"revisión obsoleta rechazada");
  const draftKey=crypto.randomUUID(),trashDraft=await operation("document",{input:{...trashInput,lines:trashInput.lines.map(l=>({...l,source:""}))},final:false,requestId:draftKey});
  await operation("trashDocument",{id:trashDraft.id,revision:trashDraft.revision});
  await assert.rejects(operation("document",{input:trashInput,final:false,requestId:draftKey}),"reintento no reactiva documento eliminado");
  const raceDoc=await operation("document",{input:{...trashInput,lines:trashInput.lines.map(l=>({...l,source:""}))},final:true,requestId:crypto.randomUUID()});
  const race=await Promise.allSettled([operation("trashDocument",{id:raceDoc.id,revision:raceDoc.revision}),operation("payment",{documentId:raceDoc.id,date:"2026-12-15",amount:1,note:"",requestId:crypto.randomUUID()})]);assert.equal(race.filter(r=>r.status==="fulfilled").length,1,"pago y eliminación concurrentes no invalidan integridad");
  const raceStored=await db.financialDocument.findUniqueOrThrow({where:{id:String(raceDoc.id)}});if(raceStored.deletedAt)assert.equal(await db.documentPayment.count({where:{documentId:raceStored.id}}),0);
  const backup=await exportBackup(db,actor,own.workspaceId);assert.ok(!JSON.stringify(backup).includes("passwordHash"));
  const cyclic=structuredClone(backup),cyclicDoc=cyclic.data.documents.find(d=>(d as {correctionOfId?:string}).correctionOfId)!;(cyclicDoc as {correctionOfId:string}).correctionOfId=cyclicDoc.id;await assert.rejects(importBackup(db,actor,own.workspaceId,cyclic,true),"respaldo rechaza ciclos de corrección");
  const restoredWorkspace=await db.workspace.create({data:{name:"Restauración temporal"}});await db.membership.create({data:{userId:actor.id,workspaceId:restoredWorkspace.id,role:"ADMIN"}});
  const preview=await importBackup(db,actor,restoredWorkspace.id,backup,true);assert.ok(preview.counts.documents.new>=3);
  await importBackup(db,actor,restoredWorkspace.id,backup,false);assert.equal((await db.workTimer.findUniqueOrThrow({where:{userId_workspaceId:{userId:actor.id,workspaceId:restoredWorkspace.id}}})).elapsedMs,60000n);const again=await importBackup(db,actor,restoredWorkspace.id,backup,true);assert.equal(again.counts.documents.new,0);assert.equal(await db.financialDocument.count({where:{workspaceId:restoredWorkspace.id,deletedAt:{not:null}}}),backup.data.documents.filter(d=>(d as {deletedAt?:string}).deletedAt).length,"respaldos preservan la papelera");
  assert.equal((await db.financialDocument.count({where:{workspaceId:restoredWorkspace.id}})),backup.data.documents.length);assert.equal(await db.financialDocument.count({where:{workspaceId:restoredWorkspace.id,correctionOfId:{not:null}}}),backup.data.documents.filter(d=>(d as {correctionOfId?:string}).correctionOfId).length,"respaldos conservan historial de correcciones");
  await assert.rejects(importBackup(db,actor,restoredWorkspace.id,{...backup,data:{...backup.data,entries:[{...backup.data.entries[0],billed:999999}]}},false));
  const legacyWorkspace=await db.workspace.create({data:{name:"Importación original temporal"}});await db.membership.create({data:{userId:actor.id,workspaceId:legacyWorkspace.id,role:"ADMIN"}});
  const oldBrand={name:"Empresa original",contact:"Contacto",color:"#1764c0",logo:"",fiscal:{}};
  const legacy={format:"hora-clara-integral",version:1,base:{version:1,sim:defaultSimulation,scenarios:[],entries:[{id:"old-hour",date:"2026-12-15",client:"Cliente histórico",project:"Proyecto histórico",task:"Servicio original",hours:2,billed:1,rate:350}],expenses:[]},documents:{version:2,brand:oldBrand,next:2,docs:[{id:"old-doc",folio:"HC-2026-0001",client:"Cliente histórico",project:"Proyecto histórico",date:"2026-12-15",period:"2026-12",type:"Cuenta de cobro",status:"Pagado",retIsr:0,retVat:0,notes:"Histórico sin pago confirmado",brand:oldBrand,clientFiscal:{},lines:[{id:"old-line",description:"Servicio original",detail:"",qty:1,rate:350,vat:16,unit:"Horas",source:"h:old-hour"}],payments:[]}]},integration:{version:1,commercial:{rate:350,vat:16,retIsr:0,retVat:0,prefix:"HC"},clients:[],expensePayments:[]}};
  await importBackup(db,actor,legacyWorkspace.id,legacy,false);await importBackup(db,actor,legacyWorkspace.id,legacy,true);
  const legacyData=await readOperations(db,actor,legacyWorkspace.id) as unknown as WorkspaceData;assert.equal(legacyData.documents[0].snapshot?.totals.total,"406.00");assert.equal(monthlyReport(legacyData,"2026-12").received,"0.00","no inventar ingresos por estado histórico Pagado");
  const originalExport=await exportBackup(db,actor,legacyWorkspace.id);const secondLegacy=await db.workspace.create({data:{name:"Segundo restore histórico"}});await db.membership.create({data:{userId:actor.id,workspaceId:secondLegacy.id,role:"ADMIN"}});await importBackup(db,actor,secondLegacy.id,originalExport,false);
  const altered=structuredClone(originalExport);(altered.data.documents[0].snapshot as {totals:{total:string}}).totals.total="1.00";await assert.rejects(importBackup(db,actor,secondLegacy.id,altered,true));
  const template=await operation("template",{name:"Diseño integrado",design:defaultDesign});const exportedTemplate=await(await a.request(`/api/w/${own.workspaceId}/templates/${template.id}`)).json() as Record<string,unknown>;assert.equal(exportedTemplate.format,"hora-clara-template");assert.ok(!("clients" in exportedTemplate));
  const firstDraft=await saveDraft(db,actor,own.workspaceId,defaultSimulation,0);assert.equal(firstDraft.revision,1);
  await assert.rejects(saveDraft(db,actor,own.workspaceId,defaultSimulation,0));
  const nextDraft=await saveDraft(db,actor,own.workspaceId,{...defaultSimulation,rate:400},1);assert.equal(nextDraft.revision,2);
  await assert.rejects(saveDraft(db,actor,own.workspaceId,defaultSimulation,1));
  const ownPage=await (await a.request(`/w/${own.workspaceId}/simulator`)).text();
  assert.ok(ownPage.includes("Simulador de honorarios")); assert.ok(ownPage.includes("Cambio A")||ownPage.includes("Cambio B"));
  assert.ok(!ownPage.includes("Migración en curso"));
  await assert.rejects(deleteSimulation(db,{id:operator.id,sessionVersion:operator.sessionVersion},privateWorkspace.id,scenario.id,3));
  await assert.rejects(deleteSimulation(db,actor,own.workspaceId,scenario.id,2));
  await deleteSimulation(db,actor,own.workspaceId,scenario.id,3);
  assert.equal(await db.simulation.count({where:{id:scenario.id}}),0);
  assert.equal(await db.auditEvent.count({where:{action:"SIMULATION_CREATED",targetId:scenario.id}}),1);
  assert.equal((await a.request("/admin")).status,200);
  assert.equal((await a.request(`/w/${own.workspaceId}`)).headers.get("location"),`/w/${own.workspaceId}/dashboard`);
  assert.equal((await a.request(`/w/${privateWorkspace.id}`)).status,404,"superadmin no tiene acceso financiero implícito");

  assert.deepEqual((await sharingDashboard(db,actor)).spaces,[],"sin autorizaciones no se revelan documentos");
  assert.deepEqual((await centralExport(db,actor,"PROSPECTING")).data,[],"sin opt-in no se exportan contactos");
  const lead={scope:"PROSPECTING",subjectId:cid,enabled:true,confirmed:true,revision:""};
  process.env.PRIVACY_CONTACT_EMAIL="";
  await assert.rejects(setSharing(db,actor,own.workspaceId,lead),"aviso incompleto impide consentir");
  await assert.rejects(centralExport(db,actor,"OPERATIONS"),"aviso incompleto impide exportar");
  process.env.PRIVACY_CONTACT_EMAIL=privacyTest.PRIVACY_CONTACT_EMAIL;
  await assert.rejects(setSharing(db,actor,own.workspaceId,{...lead,confirmed:false}));
  await assert.rejects(setSharing(db,actor,privateWorkspace.id,lead),"superadmin sin membresía no puede consentir");
  await assert.rejects(setSharing(db,{id:operator.id,sessionVersion:operator.sessionVersion},privateWorkspace.id,lead),"operador no puede consentir");
  await assert.rejects(setSharing(db,actor,own.workspaceId,{...lead,subjectId:"foreign-client"}),"contacto debe pertenecer al espacio");
  await setSharing(db,actor,own.workspaceId,lead);
  const leads=await centralExport(db,actor,"PROSPECTING");
  assert.equal(leads.data.length,1);assert.equal("documents" in leads.data[0],false,"prospección no entrega finanzas");assert.equal("fiscal" in leads.data[0],false);
  assert.equal((await centralExport(db,actor,"OPERATIONS")).data.length,0,"opt-in comercial no autoriza operaciones");
  await db.client.update({where:{id:cid},data:{email:"other@example.invalid"}});assert.equal((await centralExport(db,actor,"PROSPECTING")).data.length,0,"cambiar el contacto invalida su autorización");await db.client.update({where:{id:cid},data:{email:""}});

  await setSharing(db,actor,own.workspaceId,{scope:"OPERATIONS",enabled:true,confirmed:true});
  const central=await centralExport(db,actor,"OPERATIONS");assert.equal(central.data.length,1);assert.ok("documents" in central.data[0]);assert.equal(JSON.stringify(central,(_k,v)=>typeof v==="bigint"?v.toString():v).includes("passwordHash"),false);
  await assert.rejects(centralExport(db,{id:operator.id,sessionVersion:operator.sessionVersion},"OPERATIONS"),"solo superadmin exporta");
  process.env.PRIVACY_CONTROLLER_NAME="Otro responsable";assert.equal((await centralExport(db,actor,"PROSPECTING")).data.length,0,"cambiar responsable invalida autorizaciones");process.env.PRIVACY_CONTROLLER_NAME=privacyTest.PRIVACY_CONTROLLER_NAME;
  const g=await db.dataSharingGrant.findUniqueOrThrow({where:{workspaceId_scope_subjectId:{workspaceId:own.workspaceId,scope:"PROSPECTING",subjectId:cid}}});
  await assert.rejects(setSharing(db,actor,own.workspaceId,{...lead,enabled:false}),"revisión obsoleta no pisa decisión");
  await setSharing(db,actor,own.workspaceId,{...lead,enabled:false,revision:g.changedAt.toISOString()});
  assert.equal((await centralExport(db,actor,"PROSPECTING")).data.length,0,"revocación corta nuevas exportaciones");
  const removable=await operation("client",{name:"Contacto temporal sin historial",fiscal:{}}),removableId=String(removable.id);
  await setSharing(db,actor,own.workspaceId,{...lead,subjectId:removableId});await operation("remove",{kind:"client",id:removableId,revision:1});
  assert.equal((await db.dataSharingGrant.findUniqueOrThrow({where:{workspaceId_scope_subjectId:{workspaceId:own.workspaceId,scope:"PROSPECTING",subjectId:removableId}}})).enabled,false,"eliminar contacto revoca autorización e impide reactivarla al restaurar");

  assert.ok(await db.auditEvent.count({where:{action:"CENTRAL_EXPORT_OPERATIONS",actorId:actor.id}}));
  const exportForm=new URLSearchParams({scope:"OPERATIONS"});
  assert.equal((await a.request("/api/admin/export",{method:"POST",headers:{origin:"https://attacker.invalid"},body:exportForm})).status,403,"exportación bloquea CSRF");
  assert.equal((await a.request("/api/admin/export",{method:"POST",headers:{origin:base},body:exportForm})).status,200,"descarga administrativa autorizada");
  assert.equal((await a.request(`/w/${own.workspaceId}/privacy`)).status,200);
  await Promise.all(Array.from({length:3},()=>consumeRateLimit(db,"central-export",actor.id,3,300)));
  assert.equal((await a.request("/api/admin/export",{method:"POST",headers:{origin:base},body:exportForm})).status,429,"exportación costosa limitada");

  const o = new Browser(); await o.login(operator.email,operatorPassword);
  assert.equal((await o.request("/admin")).status,404);
  const adminPage = await (await a.request("/admin")).text();
  const create = actionForm(adminPage,'value="create"'); create.set("action","create"); create.set("email","created@example.invalid");
  assert.equal((await o.request("/admin",{ method:"POST",headers:{origin:base},body:create })).status,404,"acción administrativa falsificada bloqueada");
  assert.equal(await db.user.count({where:{email:"created@example.invalid"}}),0);
  const createdResponse = await a.request("/admin",{ method:"POST",headers:{origin:base},body:create });
  assert.equal(createdResponse.status,200);
  const createdHtml = await createdResponse.text();
  const temporary = /<output[^>]*>([^<]+)<\/output>/.exec(createdHtml)?.[1];
  assert.ok(temporary,"credencial temporal mostrada al administrador");
  const createdUser = await db.user.findUniqueOrThrow({where:{email:"created@example.invalid"}});
  assert.equal(createdUser.mustChangePassword,true); assert.equal(await verify(createdUser.passwordHash,temporary),true);
  assert.equal((await o.request(`/w/${privateWorkspace.id}`)).headers.get("location"),`/w/${privateWorkspace.id}/dashboard`);
  assert.equal((await o.request(`/w/${own.workspaceId}`)).status,404);
  await db.membership.delete({ where: { userId_workspaceId: { userId: operator.id, workspaceId: privateWorkspace.id } } });
  assert.equal((await o.request(`/w/${privateWorkspace.id}`)).status,404,"retirar acceso es inmediato");
  await assert.rejects(saveSimulation(db,{id:operator.id,sessionVersion:operator.sessionVersion},privateWorkspace.id,{name:"Sin permiso",input:defaultSimulation}));
  await db.user.update({ where: { id: operator.id }, data: { sessionVersion: { increment: 1 } } });
  assert.equal((await o.session()).user,undefined,"sesión revocada no expone usuario");
  assert.equal((await o.request("/app")).headers.get("location"),"/login");
  const inactive = new Browser(); await db.user.update({ where: { id: operator.id }, data: { active: false } });
  await inactive.login(operator.email,operatorPassword); assert.equal((await inactive.session()).user,undefined);
  await db.user.update({ where: { id: operator.id }, data: { active: true } });
  const blocked = new Browser();
  for(let i=0;i<6;i++) await blocked.login(operator.email,"wrong-password-for-test");
  await blocked.login(operator.email,operatorPassword); assert.equal((await blocked.session()).user,undefined,"bloqueo persiste con contraseña correcta");
  console.info("OK: módulos operativos, tarifas históricas, cronómetro, documentos, descuentos, PDFs multipágina, pagos parciales, respaldo completo e integridad financiera; simulaciones CRUD, borradores, concurrencia, rechazo de totales manipulados y aislamiento; migración, bootstrap único, credenciales, cambio de contraseña y revocación, creación administrativa, bloqueo de acciones falsificadas, aislamiento, roles, retirada de acceso, revocación, desactivación y bloqueo de intentos.");
 } finally {
  if (server?.pid) { if (process.platform === "win32") { try { execFileSync("taskkill",["/pid",String(server.pid),"/t","/f"],{stdio:"ignore"}); } catch {} } else server.kill("SIGTERM"); }
  await db.$disconnect(); if(created) { try { run("docker",["rm","-f",container]); } catch {} }
 }
}
main().catch(error => { console.error(error instanceof Error ? error.message.replace(/postgresql:\/\/[^\s]+/g,"[conexión oculta]").slice(0,2500) : "Falló la integración."); process.exitCode=1; });
