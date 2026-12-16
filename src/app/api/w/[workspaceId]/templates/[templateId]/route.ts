import {requireWorkspace} from "@/lib/access";
import {db} from "@/lib/db";
import {designSchema} from "@/lib/operations/schema";
export async function GET(_request:Request,{params}:{params:Promise<{workspaceId:string;templateId:string}>}){const {workspaceId,templateId}=await params;await requireWorkspace(workspaceId);const template=await db.documentTemplate.findFirst({where:{id:templateId,workspaceId}});if(!template)return new Response("Plantilla no disponible",{status:404});return Response.json({format:"hora-clara-template",version:1,name:template.name,design:designSchema.parse(template.input)},{headers:{"Content-Disposition":'attachment; filename="hora-clara-diseno.json"',"Cache-Control":"private, no-store"}});}
