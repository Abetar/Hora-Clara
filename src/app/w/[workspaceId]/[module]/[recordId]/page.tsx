import {notFound} from "next/navigation";
import {pageData} from "@/lib/operations/page-data";
import Wizard from "./wizard";
export const dynamic="force-dynamic";
export default async function Page({params,searchParams}:{params:Promise<{workspaceId:string;module:string;recordId:string}>;searchParams:Promise<{payment?:string}>}){const {workspaceId,module,recordId}=await params;if(module!=="documents")notFound();const {shell,data}=await pageData(workspaceId);if(recordId!=="new"&&!data.documents.some(d=>d.id===recordId&&!d.deletedAt))notFound();const {payment}=await searchParams;return <Wizard shell={shell} initial={data} recordId={recordId} paymentId={payment}/>;}
