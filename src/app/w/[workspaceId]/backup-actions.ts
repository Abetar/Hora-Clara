"use server";
import {requireWorkspace} from "@/lib/access";
import {db} from "@/lib/db";
import {importBackup} from "@/lib/operations/backup";
import {z} from "zod";
import {consumeRateLimit} from "@/lib/security/rate-limit";
export async function restoreBackup(workspaceId:string,raw:unknown,preview=true){const {user}=await requireWorkspace(workspaceId,true);try{if(!await consumeRateLimit(db,"restore",user.id,8,300))return{ok:false as const,error:"Demasiados intentos de importación. Espera cinco minutos."};return{ok:true as const,...await importBackup(db,user,workspaceId,raw,preview)};}catch(e){return{ok:false as const,error:e instanceof z.ZodError?"Respaldo inválido: "+e.issues.slice(0,3).map(i=>i.path.join(".")+" "+i.message).join(" · "):e instanceof Error&&!('code' in e)?e.message:"La importación encontró un conflicto de referencias o una operación concurrente. No se importó parcialmente."};}}
