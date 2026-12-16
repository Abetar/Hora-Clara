import Decimal from "decimal.js";
import { simulationSchema, type SimulationInput } from "./schema";
// Decimal arithmetic throughout; MXN amounts rounded HALF_UP to cents at the original checkpoints.
const D = Decimal.clone({ precision: 48, rounding: Decimal.ROUND_HALF_UP });
const d = (n: Decimal.Value) => new D(n);
const r = (n: Decimal.Value) => d(n).toDecimalPlaces(2);
const positive = (n: Decimal.Value) => D.max(0,n);
const monthlyUpper=[844.59,7168.51,12598.02,14644.64,17533.64,35362.83,55736.68,106410.50,141880.66,425641.99];
const monthlyFixed=[0,16.22,420.95,1011.68,1339.14,1856.84,5665.16,10457.09,25659.23,37009.69,133488.54];
const decUpper=[10135.11,86022.11,151176.19,175735.66,210403.69,424353.97,668840.14,1276925.98,1702567.97,5107703.92];
const decFixed=[0,194.59,5051.37,12140.13,16069.64,22282.14,67981.92,125485.07,307910.81,444116.23,1601862.46];
const rates=[1.92,6.4,10.88,16,17.92,21.36,23.52,30,32,34,35];
export function estimateIsr(value: Decimal.Value, period: string): Decimal | null {
 if (!/^2026-(0[1-9]|1[0-2])$/.test(period)) return null;
 const m=Number(period.slice(5)), base=r(positive(value)); if(base.isZero()) return d(0);
 const upper=m===12?decUpper.map(d):monthlyUpper.map(x=>r(d(x).times(m)));
 const fixed=m===12?decFixed.map(d):monthlyFixed.map(x=>r(d(x).times(m)));
 let i=upper.findIndex(x=>base.lte(x)); if(i===-1)i=rates.length-1;
 const lower=i?upper[i-1].plus("0.01"):d("0.01");
 return r(fixed[i].plus(base.minus(lower).times(rates[i]).div(100)));
}
export function calculateSimulation(input: SimulationInput) {
 const s=simulationSchema.parse(input), n=(k:keyof SimulationInput)=>d(String(s[k]));
 const fees=r(n("billed").times(n("rate"))), license=r(n("qty").times(n("unit")));
 const cost=r(license.plus(n("extraCost"))), charge=r((s.recharge?license:d(0)).plus(n("extraCharge")));
 const subtotal=r(fees.plus(charge)), vat=r(subtotal.times(n("vat")).div(100)), costVat=r(cost.times(n("costVat")).div(100));
 const retIsr=r(subtotal.times(s.retMode==="professional"?d(10):s.retMode==="manual"?n("retIsr"):d(0)).div(100));
 const retVat=r(vat.times(s.retMode==="professional"?d(2).div(3):s.retMode==="manual"?n("retVat").div(100):d(0)));
 const gross=r(subtotal.plus(vat)), total=r(gross.minus(retIsr).minus(retVat));
 if(total.isNegative()) throw new Error("Las retenciones configuradas superan el importe del documento.");
 const credit=s.credit?costVat:d(0), deduct=s.deduct?r(cost.plus(s.credit?0:costVat)):d(0);
 const profit=r(subtotal.minus(cost).minus(costVat.minus(credit)));
 const base=r(positive(n("prevIncome").plus(subtotal).minus(n("prevDed")).minus(deduct).minus(n("loss"))));
 const tax=estimateIsr(base,s.period);
 const provisional=tax===null||!s.allPaid?null:r(positive(tax.minus(n("prevPaid")).minus(n("prevRet")).minus(retIsr)));
 const vatBalance=s.allPaid?r(vat.minus(retVat).minus(credit).minus(n("prevVat"))):null;
 const vatDue=vatBalance===null?null:positive(vatBalance), reserveTarget=r(positive(profit).times(n("reserve")).div(100));
 const reserveExtra=provisional===null?null:r(positive(reserveTarget.minus(retIsr).minus(provisional)));
 const cash=r(total.minus(cost).minus(costVat));
 const net=provisional===null?null:r(cash.minus(vatDue!).minus(provisional).minus(reserveExtra!));
 const courtesy=r(n("worked").minus(n("billed")).times(n("rate")));
 const costPaid=r(cost.plus(costVat));
 const values={costPaid,fees,license,cost,charge,subtotal,vat,costVat,retIsr,retVat,gross,total,credit,deduct,profit,base,tax,provisional,vatBalance,vatDue,reserveTarget,reserveExtra,cash,net,courtesy};
 return Object.fromEntries(Object.entries(values).map(([k,v])=>[k,v===null?null:v.toFixed(2)])) as { [K in keyof typeof values]: string | null };
}

