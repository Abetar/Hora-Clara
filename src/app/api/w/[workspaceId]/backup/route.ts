import {consumeRateLimit,limitedResponse} from "@/lib/security/rate-limit";
import {requireWorkspace} from "@/lib/access";
import {db} from "@/lib/db";
import {exportBackup} from "@/lib/operations/backup";
export async function GET(_request:Request,{params}:{params:Promise<{workspaceId:string}>}){const {workspaceId}=await params,{user}=await requireWorkspace(workspaceId);if(!await consumeRateLimit(db,"backup",user.id,6,300))return limitedResponse();return new Response(JSON.stringify(await exportBackup(db,user,workspaceId),null,2),{headers:{"Content-Type":"application/json; charset=utf-8","Content-Disposition":'attachment; filename="hora-clara-respaldo.json"',"Cache-Control":"private, no-store"}});}
