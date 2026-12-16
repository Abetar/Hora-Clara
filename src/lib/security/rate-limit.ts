import {createHmac} from "node:crypto";
import {isIP} from "node:net";
import type {PrismaClient} from "@prisma/client";
let lastPrune=0;
export function bucketKey(scope:string,subject:string){const secret=process.env.AUTH_SECRET;if(!secret||secret.length<32)throw new Error("AUTH_CONFIG");return createHmac("sha256",secret).update(scope+":"+subject).digest("hex");}
export function trustedClientIp(headers:Record<string,unknown>){if(process.env.VERCEL!=="1")return null;const raw=headers["x-forwarded-for"];if(typeof raw!=="string"||raw.length>100)return null;const ip=raw.split(",")[0].trim();return isIP(ip)?ip:null;}
export async function consumeRateLimit(db:PrismaClient,scope:string,subject:string,limit:number,seconds:number){
 if(!Number.isInteger(limit)||limit<1||!Number.isInteger(seconds)||seconds<1||seconds>86400)throw new Error("LIMIT_CONFIG");
 const key=bucketKey(scope,subject);
 const rows=await db.$queryRaw<{attempts:number}[]>`INSERT INTO "LoginBucket" ("key","attempts","expiresAt") VALUES (${key},1,NOW()+${seconds}*INTERVAL '1 second')
 ON CONFLICT ("key") DO UPDATE SET "attempts"=CASE WHEN "LoginBucket"."expiresAt"<=NOW() THEN 1 ELSE LEAST("LoginBucket"."attempts"+1,1000000) END,
 "expiresAt"=CASE WHEN "LoginBucket"."expiresAt"<=NOW() THEN NOW()+${seconds}*INTERVAL '1 second' ELSE "LoginBucket"."expiresAt" END RETURNING "attempts"`;
 if(Date.now()-lastPrune>60000){lastPrune=Date.now();await db.$executeRaw`DELETE FROM "LoginBucket" WHERE "key" IN (SELECT "key" FROM "LoginBucket" WHERE "expiresAt" < NOW() LIMIT 1000)`;}
 return rows[0].attempts<=limit;
}
export async function clearRateLimit(db:PrismaClient,scope:string,subject:string){await db.loginBucket.deleteMany({where:{key:bucketKey(scope,subject)}});}
export function limitedResponse(){return new Response("Demasiadas solicitudes. Espera unos minutos y vuelve a intentarlo.",{status:429,headers:{"Retry-After":"300","Cache-Control":"private, no-store"}});}
