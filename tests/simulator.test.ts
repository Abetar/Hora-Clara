import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { calculateSimulation,estimateIsr } from "../src/lib/simulator/finance";
import { defaultSimulation as base,simulationSchema } from "../src/lib/simulator/schema";
const legacy=createRequire(import.meta.url)("../tax.js");
test("original defaults and screenshot retain totals and real hours",()=>{
 const result=calculateSimulation(base);assert.equal(result.total,"4839.52");assert.equal(result.net,"2450.00");
 assert.equal(calculateSimulation({...base,unit:151.2}).total,"4761.57");
 assert.equal(result.courtesy,"3500.00");assert.equal(base.worked,20);
});
test("reference parity across periods, retentions, costs and credit",()=>{
 for(let month=1;month<=12;month++)for(const retMode of ["none","professional","manual"] as const)for(const credit of [true,false]){
  const input={...base,period:`2026-${String(month).padStart(2,"0")}`,retMode,credit,prevIncome:60000,prevDed:15000,prevPaid:100,prevRet:20};
  const old=legacy.calculate(input),current=calculateSimulation(input);
  for(const key of Object.keys(old)) assert.equal(current[key as keyof typeof current],old[key]===null?null:Number(old[key]).toFixed(2),`${key}/${month}/${retMode}/${credit}`);
 }
});
test("unsupported years and unpaid assumptions do not invent tax estimates",()=>{
 assert.equal(calculateSimulation({...base,period:"2027-01"}).provisional,null);
 assert.equal(calculateSimulation({...base,allPaid:false}).net,null);
 assert.equal(calculateSimulation({...base,prevVat:1000}).vatDue,"0.00");
 assert.equal(estimateIsr("10135.12","2026-12")?.toFixed(2),"194.59");
 assert.equal(estimateIsr("7168.52","2026-01")?.toFixed(2),"420.95");
});
test("decimal rounding is exact, including binary-float edge cases",()=>{
 assert.equal(calculateSimulation({...base,billed:1,rate:1.005}).fees,"1.01");
 assert.equal(calculateSimulation({...base,billed:1,rate:2.675}).fees,"2.68");
 assert.equal(calculateSimulation({...base,worked:0,billed:0,qty:0,extraCharge:0,extraCost:0}).total,"0.00");
});
test("malformed, non-finite, excessive hours and invalid tax rates are rejected",()=>{
 for(const input of [{...base,billed:21},{...base,rate:NaN},{...base,vat:101},{...base,period:"2026-13"},{...base,qty:1.5},{...base,extraCost:-1}]) assert.equal(simulationSchema.safeParse(input).success,false);
 assert.equal(calculateSimulation({...base,retMode:"manual",retIsr:100,retVat:100}).total,"0.00");
});


test("legacy and integral backups preserve simulation IDs and values",async()=>{
 const {readLegacySimulations}=await import("../src/lib/simulator/import");
 const backup={version:1,scenarios:[{id:"old-1",name:"Proyecto original",sim:base}]};
 const simple=readLegacySimulations(backup),integral=readLegacySimulations({format:"hora-clara-integral",version:1,base:backup});
 assert.deepEqual(simple,integral);assert.equal(simple[0].legacyId,"old-1");assert.deepEqual(simple[0].input,base);
 assert.throws(()=>readLegacySimulations({...backup,scenarios:[...backup.scenarios,...backup.scenarios]}));
 assert.throws(()=>readLegacySimulations({version:99,scenarios:backup.scenarios}));
});
