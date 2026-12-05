'use strict';
const assert=require('node:assert/strict'),T=require('./tax.js');
const d={worked:20,billed:10,rate:350,period:'2026-12',qty:4,unit:168,extraCharge:0,extraCost:0,recharge:true,deduct:true,credit:true,costVat:16,vat:16,retMode:'none',retIsr:10,retVat:66.666667,prevIncome:0,prevDed:0,prevPaid:0,prevRet:0,loss:0,prevVat:0,allPaid:true,reserve:30};
let a=T.calculate(d);assert.equal(a.total,4839.52);assert.equal(a.credit,107.52);assert.equal(a.vatDue,560);assert.equal(a.provisional,67.2);assert.equal(a.net,2450);
a=T.calculate({...d,retMode:'professional'});assert.equal(a.retIsr,417.2);assert.equal(a.retVat,445.01);assert.equal(a.total,3977.31);assert.equal(a.provisional,0);assert.equal(a.net,2450);
assert.equal(T.isr(0,'2026-12'),0);assert.equal(T.isr(10135.12,'2026-12'),194.59);assert.equal(T.isr(7168.52,'2026-01'),420.95);assert.equal(T.calculate({...d,period:'2027-01'}).provisional,null);assert.equal(T.calculate({...d,allPaid:false}).net,null);assert.equal(T.calculate({...d,prevVat:1000}).vatDue,0);assert.equal(T.calculate({...d,credit:false}).credit,0);
console.log('Pruebas fiscales superadas.');
