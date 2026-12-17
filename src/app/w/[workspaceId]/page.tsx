import {redirect} from "next/navigation";
import {requireWorkspace} from "@/lib/access";
import {validStartPage} from "@/lib/start-page";
export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{workspaceId:string}>}){const {workspaceId}=await params,{user}=await requireWorkspace(workspaceId);redirect(`/w/${workspaceId}/${validStartPage(user.startPage)}`);}
