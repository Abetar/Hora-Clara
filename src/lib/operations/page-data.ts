import "server-only";
import {db} from "../db";
import {requireWorkspace} from "../access";
import {readOperations} from "./service";
import type {WorkspaceData} from "./types";
export async function pageData(workspaceId:string){const {user}=await requireWorkspace(workspaceId);const [workspace,count,data]=await Promise.all([db.workspace.findUniqueOrThrow({where:{id:workspaceId},select:{name:true}}),db.membership.count({where:{userId:user.id}}),readOperations(db,user,workspaceId)]);return{shell:{workspaceId,workspaceName:workspace.name,superadmin:user.superadmin,canSwitch:count>1,startPage:user.startPage},data:data as unknown as WorkspaceData};}
