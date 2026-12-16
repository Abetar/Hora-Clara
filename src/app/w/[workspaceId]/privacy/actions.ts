"use server";
import {requireWorkspace} from "@/lib/access";
import {db} from "@/lib/db";
import {setSharing} from "@/lib/privacy/service";
import {revalidatePath} from "next/cache";
export async function sharingAction(w:string,_:{error:string;success:string},form:FormData){
 const {user}=await requireWorkspace(w,true);
 try{await setSharing(db,user,w,{scope:form.get("scope"),subjectId:form.get("subjectId")??"",enabled:form.get("enabled")==="true",confirmed:form.get("confirmed")==="on",revision:form.get("revision")??""});revalidatePath(`/w/${w}/privacy`);revalidatePath("/admin");return {error:"",success:form.get("enabled")==="true"?"Autorización registrada.":"Autorización revocada. Ya no se permiten nuevas consultas o exportaciones."};}
 catch(e){return {error:e instanceof Error&&e.message!=="ACCESS"?e.message:"No fue posible guardar la autorización.",success:""};}
}
