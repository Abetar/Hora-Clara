import {notFound} from "next/navigation";
import {pageData} from "@/lib/operations/page-data";
import Module from "./module";
export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{workspaceId:string;module:string}>}){const {workspaceId,module}=await params;if(!["dashboard","hours","expenses","clients","documents","summary","settings"].includes(module))notFound();const {shell,data}=await pageData(workspaceId);return <Module shell={shell} initial={data} module={module}/>;}
