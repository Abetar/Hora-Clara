import Decimal from "decimal.js";
import {documentSchema,type DocumentInput} from "./schema";
export const D=Decimal.clone({precision:48,rounding:Decimal.ROUND_HALF_UP});
export const cents=(v:Decimal.Value)=>BigInt(new D(v).times(100).toDecimalPlaces(0).toFixed(0));
export const cash=(n:bigint)=>new D(n.toString()).div(100).toFixed(2);
export const fmt=(n:string|number|null|undefined)=>{if(n==null)return "—";const value=new D(n).toFixed(2),[a,b]=value.replace("-","").split(".");return(value.startsWith("-")?"-":"")+"$"+BigInt(a).toLocaleString("es-MX")+"."+b;};
export function allocate(total:bigint,bases:{id:string;value:bigint}[]){
 const sum=bases.reduce((a,b)=>a+b.value,0n);if(total<0n||total>sum)throw new Error("El descuento supera la base elegible.");
 if(!sum)return bases.map(()=>0n);
 const parts=bases.map((b,i)=>({i,id:b.id,part:total*b.value/sum,remainder:total*b.value%sum}));
 let left=total-parts.reduce((a,b)=>a+b.part,0n);
 const order=[...parts].sort((a,b)=>a.remainder===b.remainder?(a.id<b.id?-1:a.id>b.id?1:0):a.remainder>b.remainder?-1:1);
 for(const item of order){if(!left)break;parts[item.i].part++;left--;}
 return parts.map(p=>p.part);
}
export function calculateDocument(raw:DocumentInput){
 const input=documentSchema.parse(raw),gross=input.lines.map(l=>cents(new D(l.qty).times(l.rate))),bases=[...gross];
 const discounts=input.discounts.map(discount=>{
  if(discount.lines.some(id=>!input.lines.some(l=>l.id===id)))throw new Error("El descuento refiere conceptos inexistentes.");
  const indexes=input.lines.map((line,i)=>({line,i})).filter(x=>!discount.lines.length||discount.lines.includes(x.line.id));
  const eligible=indexes.reduce((s,x)=>s+bases[x.i],0n);
  const value=discount.type==="FIXED"?cents(discount.value):BigInt(new D(eligible.toString()).times(discount.value).div(100).toDecimalPlaces(0).toFixed());
  const parts=allocate(value,indexes.map(x=>({id:x.line.id,value:bases[x.i]})));indexes.forEach((x,i)=>{bases[x.i]-=parts[i];});
  return {...discount,amount:cash(value)};
 });
 const tax=bases.map((base,i)=>BigInt(new D(base.toString()).times(input.lines[i].vat).div(100).toDecimalPlaces(0).toFixed()));
 const sum=(xs:bigint[])=>xs.reduce((a,b)=>a+b,0n),subtotalGross=sum(gross),subtotal=sum(bases),vat=sum(tax);
 const retIsr=BigInt(new D(subtotal.toString()).times(input.retIsr).div(100).toDecimalPlaces(0).toFixed()),retVat=BigInt(new D(vat.toString()).times(input.retVat).div(100).toDecimalPlaces(0).toFixed());
 const total=subtotal+vat-retIsr-retVat;if(total<0n)throw new Error("Las retenciones superan el importe.");
 return {schemaVersion:1,lines:input.lines.map((line,i)=>({...line,gross:cash(gross[i]),discount:cash(gross[i]-bases[i]),base:cash(bases[i]),tax:cash(tax[i]),total:cash(bases[i]+tax[i])})),discounts,subtotalGross:cash(subtotalGross),discountTotal:cash(subtotalGross-subtotal),subtotal:cash(subtotal),vat:cash(vat),retIsr:cash(retIsr),retVat:cash(retVat),total:cash(total)};
}
export type DocumentTotals=ReturnType<typeof calculateDocument>;
