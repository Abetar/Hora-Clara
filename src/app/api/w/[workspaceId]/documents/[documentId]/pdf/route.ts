import {consumeRateLimit,limitedResponse} from "@/lib/security/rate-limit";
import {createElement} from "react";
import {renderToBuffer} from "@react-pdf/renderer";
import {requireWorkspace} from "@/lib/access";
import {db} from "@/lib/db";
import {snapshotOf} from "@/lib/operations/service";
import DocumentPDF from "@/components/document-pdf";
export const runtime="nodejs";
export async function GET(request:Request,{params}:{params:Promise<{workspaceId:string;documentId:string}>}){
 const {workspaceId,documentId}=await params;const {user}=await requireWorkspace(workspaceId);if(!await consumeRateLimit(db,"pdf",user.id,90,60))return limitedResponse();
 const doc=await db.financialDocument.findFirst({where:{id:documentId,workspaceId,deletedAt:null}});if(!doc?.snapshot)return new Response("Documento no disponible",{status:404});
 const pdf=await renderToBuffer(DocumentPDF({snapshot:snapshotOf(doc),folio:doc.folio??"BORRADOR",status:doc.status}));
 const download=new URL(request.url).searchParams.has("download");
 return new Response(new Uint8Array(pdf),{headers:{"Content-Type":"application/pdf","Content-Disposition":`${download?"attachment":"inline"}; filename="${(doc.folio??"borrador").replace(/[^A-Za-z0-9_-]/g,"-")}.pdf"`,"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","X-Frame-Options":"SAMEORIGIN","Content-Security-Policy":"frame-ancestors 'self'"}});
}
