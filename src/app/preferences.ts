"use server";
import {requireUser} from "@/lib/access";
import {db} from "@/lib/db";
import {startPages} from "@/lib/start-page";
import {revalidatePath} from "next/cache";
export async function saveStartPage(value:string){const user=await requireUser();if(!startPages.some(p=>p.value===value))return {ok:false};const changed=await db.user.updateMany({where:{id:user.id,active:true,sessionVersion:user.sessionVersion},data:{startPage:value}});if(changed.count!==1)return {ok:false};revalidatePath("/app");return {ok:true};}
