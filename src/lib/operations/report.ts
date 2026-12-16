import {D,cents,cash} from "./finance";
import {applies} from "./schema";
import type {WorkspaceData} from "./types";
export function monthlyReport(data:WorkspaceData,month:string,clientId=""){
 const match=(row:{clientId:string|null})=>!clientId||row.clientId===clientId;
 const entries=data.entries.filter(x=>x.date.startsWith(month)&&match(x)),expenses=data.expenses.filter(x=>applies(x,month)&&match(x));
 const docs=data.documents.filter(x=>!x.deletedAt&&x.status==="ISSUED"&&x.type==="BILL"&&match(x));
 const byId=new Map(docs.map(x=>[x.id,x])),expenseIds=new Set(data.expenses.filter(match).map(x=>x.id));
 const paid=data.payments.filter(p=>p.date.startsWith(month)&&byId.has(p.documentId)),expensePaid=data.expensePayments.filter(p=>p.date.startsWith(month)&&expenseIds.has(p.expenseId));
 const sum=(xs:bigint[])=>xs.reduce((a,b)=>a+b,0n),worked=entries.reduce((s,x)=>s.plus(x.hours),new D(0)).toFixed(2),billed=entries.reduce((s,x)=>s.plus(x.billed),new D(0)).toFixed(2);
 const fees=sum(entries.map(x=>cents(new D(x.billed).times(x.rate)))),courtesy=sum(entries.map(x=>cents(new D(x.hours).minus(x.billed).times(x.rate))));
 const issued=docs.filter(x=>x.date.startsWith(month)),received=sum(paid.map(p=>cents(p.amount))),costPaid=sum(expensePaid.map(p=>cents(p.amount)));
 const projectedCost=sum(expenses.map(e=>cents(new D(e.qty).times(e.unit).toDecimalPlaces(2).times(new D(1).plus(new D(e.vat).div(100))))));
 const pending=sum(docs.filter(x=>x.period===month).map(doc=>cents(doc.snapshot?.totals.total??0)-sum(data.payments.filter(p=>p.documentId===doc.id).map(p=>cents(p.amount)))));
 const discounts=sum(issued.map(x=>cents(x.snapshot?.totals.discountTotal??0))),gross=sum(issued.map(x=>cents(x.snapshot?.totals.subtotalGross??0))),net=sum(issued.map(x=>cents(x.snapshot?.totals.subtotal??0)));
 const recognized=(field:"vat"|"retIsr"|"retVat"|"subtotal")=>sum(paid.map(p=>{const totals=byId.get(p.documentId)?.snapshot?.totals;if(!totals||totals.total==="0.00")return 0n;return cents(new D(totals[field]).times(p.amount).div(totals.total));}));
 const inputVat=sum(expensePaid.map(p=>{const e=data.expenses.find(e=>e.id===p.expenseId)!;if(!e.creditable)return 0n;return cents(new D(p.amount).times(e.vat).div(new D(100).plus(e.vat)));}));
 const reserve=cents(D.max(0,new D(cash(recognized("subtotal")-costPaid+inputVat))).times(data.settings.reserve).div(100));
 return {worked,billed,fees:cash(fees),courtesy:cash(courtesy),issuedCount:issued.length,issued:cash(sum(issued.map(x=>cents(x.snapshot?.totals.total??0)))),received:cash(received),pending:cash(pending),projectedCost:cash(projectedCost),costPaid:cash(costPaid),cashFlow:cash(received-costPaid),discounts:cash(discounts),gross:cash(gross),net:cash(net),vat:cash(recognized("vat")),inputVat:cash(inputVat),retIsr:cash(recognized("retIsr")),retVat:cash(recognized("retVat")),reserve:cash(reserve),estimatedProfit:cash(recognized("subtotal")-costPaid+inputVat)};
}
export function csv(rows:(string|number)[][]){return "\uFEFF"+rows.map(row=>row.map(value=>{let text=String(value);if(typeof value==="string"&&/^[\s\u0000-\u001f]*[=+@-]|^[\t\r\n]/.test(text))text="'"+text;return '"'+text.replaceAll('"','""')+'"';}).join(",")).join("\r\n");}
