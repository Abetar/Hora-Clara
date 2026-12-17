import {D,type calculateDocument} from "./finance";
type Totals=ReturnType<typeof calculateDocument>;
/** Presentation only: never recalculate or mutate historical snapshots. */
export function clientTotalRows(t:Totals):[string,string][]{
 const discounted=new D(t.discountTotal).gt(0);
 return [
  ...(discounted?[["Importe antes de descuentos",t.subtotalGross],...t.discounts.filter(d=>new D(d.amount).gt(0)).map(d=>[d.name,"-"+d.amount])]:[]),
  ["Subtotal",t.subtotal],
  ...(new D(t.vat).gt(0)?[["IVA",t.vat]]:[]),
  ...(new D(t.retIsr).gt(0)?[["ISR que retiene el cliente","-"+t.retIsr]]:[]),
  ...(new D(t.retVat).gt(0)?[["IVA que retiene el cliente","-"+t.retVat]]:[])
 ] as [string,string][];
}
export function clientTotalLabel(type:string){return type==="RECEIPT"?"Pago recibido · MXN":"Total a pagar · MXN";}
