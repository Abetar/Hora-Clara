import {consumeRateLimit,limitedResponse} from "@/lib/security/rate-limit";
import {requireSuperadmin} from "@/lib/access";
import {db} from "@/lib/db";
import {centralExport} from "@/lib/privacy/service";
export async function POST(request:Request){
 const origin=request.headers.get("origin");if(!origin||origin!==new URL(process.env.NEXTAUTH_URL||request.url).origin)return new Response("Origen no permitido",{status:403});
 const user=await requireSuperadmin();if(!await consumeRateLimit(db,"central-export",user.id,3,300))return limitedResponse();const form=await request.formData(),scope=form.get("scope");if(scope!=="OPERATIONS"&&scope!=="PROSPECTING")return new Response("Formato no válido",{status:400});
 try{const data=await centralExport(db,user,scope);return new Response(JSON.stringify(data,(_k,v)=>typeof v==="bigint"?v.toString():v,2),{headers:{"Content-Type":"application/json; charset=utf-8","Content-Disposition":`attachment; filename="hora-clara-${scope.toLowerCase()}.json"`,"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});}catch{return new Response("No fue posible exportar. Revisa permisos y configuración de privacidad.",{status:403,headers:{"Cache-Control":"no-store"}});}
}
