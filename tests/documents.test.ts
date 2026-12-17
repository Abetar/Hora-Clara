import {test} from "node:test";
import assert from "node:assert/strict";
import {calculateDocument,allocate} from "../src/lib/operations/finance";
import {defaultDesign,type DocumentInput} from "../src/lib/operations/schema";
const base:DocumentInput={type:"BILL",clientId:"c",projectId:null,date:"2026-12-15",period:"2026-12",lines:[{id:"a",description:"Desarrollo web",detail:"",qty:1,rate:4000,vat:16,unit:"Servicio",source:""},{id:"b",description:"Workspace",detail:"",qty:1,rate:604.8,vat:16,unit:"Servicio",source:""},{id:"c",description:"Soporte",detail:"",qty:1,rate:250,vat:16,unit:"Servicio",source:""}],discounts:[],retIsr:0,retVat:0,notes:"",terms:"",design:defaultDesign,receiptPaymentId:null};
test("descuento por concepto reproduce el ejemplo solicitado",()=>{const c=calculateDocument({...base,discounts:[{id:"d",name:"Fidelidad",reason:"",type:"PERCENT",value:10,lines:["a"]}]});assert.equal(c.subtotalGross,"4854.80");assert.equal(c.discountTotal,"400.00");assert.equal(c.subtotal,"4454.80");assert.equal(c.vat,"712.77");assert.equal(c.total,"5167.57");});
test("reparto determinista de centavos y tasas mixtas",()=>{assert.deepEqual(allocate(1n,[{id:"b",value:1n},{id:"a",value:1n}]),[0n,1n]);const c=calculateDocument({...base,lines:[{...base.lines[0],rate:100,vat:16},{...base.lines[1],rate:100,vat:0}],discounts:[{id:"d",name:"General",reason:"",type:"FIXED",value:20,lines:[]}]});assert.equal(c.lines[0].base,"90.00");assert.equal(c.lines[1].base,"90.00");assert.equal(c.vat,"14.40");assert.equal(c.total,"194.40");});
test("descuentos secuenciales y retenciones permanecen separados",()=>{const c=calculateDocument({...base,lines:[{...base.lines[0],rate:100}],discounts:[{id:"d1",name:"Primero",reason:"",type:"PERCENT",value:10,lines:[]},{id:"d2",name:"Después",reason:"",type:"PERCENT",value:10,lines:[]}],retIsr:10,retVat:66.666667});assert.equal(c.subtotal,"81.00");assert.equal(c.discountTotal,"19.00");assert.equal(c.vat,"12.96");assert.equal(c.retIsr,"8.10");assert.equal(c.retVat,"8.64");assert.equal(c.total,"77.22");});
test("bases no negativas, porcentajes y referencias validados",()=>{assert.throws(()=>calculateDocument({...base,discounts:[{id:"d",name:"Error",reason:"",type:"FIXED",value:5000,lines:[]}]}));assert.throws(()=>calculateDocument({...base,discounts:[{id:"d",name:"Error",reason:"",type:"PERCENT",value:101,lines:[]}]}));assert.throws(()=>calculateDocument({...base,discounts:[{id:"d",name:"Error",reason:"",type:"FIXED",value:1,lines:["missing"]}]}));});
test("editar o eliminar descuentos en borrador recalcula sin alterar originales",()=>{const original=structuredClone(base);calculateDocument({...base,discounts:[{id:"d",name:"Cortesía",reason:"",type:"FIXED",value:20,lines:[]}]});assert.deepEqual(base,original);assert.equal(calculateDocument(base).discountTotal,"0.00");});

test("respaldo original conserva borrador y bloquea importación parcial si está incompleto",async()=>{
 const {normalizeBackup}=await import("../src/lib/operations/backup");
 const draft={id:"draft-1",folio:"HC-2026-0001",client:"Cliente histórico",project:"",date:"2026-12-15",period:"2026-12",type:"Cotización",status:"Borrador",retIsr:0,retVat:0,notes:"Borrador sin emitir",brand:{name:"Empresa",contact:"",color:"#1764c0",logo:""},lines:[{id:"line",description:"Servicio",qty:1,rate:350,vat:16,unit:"Servicio",detail:"",source:""}]};
 const backup={version:2,brand:draft.brand,docs:[],draft};const normalized=normalizeBackup(backup,"test-workspace");assert.equal(normalized.documents.length,1);assert.equal(normalized.documents[0].status,"DRAFT");assert.equal(normalized.documents[0].folio,null);assert.equal(normalized.documents[0].input.notes,"Borrador sin emitir");assert.throws(()=>normalizeBackup({...backup,draft:{...draft,client:""}},"test-workspace"));
});

test("vista cliente omite ceros, no duplica subtotales y conserva retenciones reales",async()=>{
 const {clientTotalRows,clientTotalLabel}=await import("../src/lib/operations/presentation");
 const input={...base,lines:[{...base.lines[0],rate:3500}]};
 const plain=calculateDocument(input),copy=structuredClone(plain);
 assert.deepEqual(clientTotalRows(plain),[["Subtotal","3500.00"],["IVA","560.00"]]);
 const retained=calculateDocument({...input,retIsr:10,retVat:66.666667});
 assert.deepEqual(clientTotalRows(retained).slice(-2),[["ISR que retiene el cliente","-350.00"],["IVA que retiene el cliente","-373.33"]]);
 assert.equal(retained.total,"3336.67");assert.deepEqual(plain,copy);
 assert.equal(clientTotalLabel("RECEIPT"),"Pago recibido · MXN");
 const receipt=calculateDocument({...input,type:"RECEIPT",receiptPaymentId:"payment",lines:[{...input.lines[0],vat:0}]});
 assert.deepEqual(clientTotalRows(receipt),[["Subtotal","3500.00"]]);
 const discounted=calculateDocument({...input,discounts:[{id:"d",name:"Cortesía",reason:"",type:"FIXED",value:100,lines:[]}]});
 assert.deepEqual(clientTotalRows(discounted).slice(0,3),[["Importe antes de descuentos","3500.00"],["Cortesía","-100.00"],["Subtotal","3400.00"]]);
});
