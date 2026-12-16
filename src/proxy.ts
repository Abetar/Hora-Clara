import {NextRequest,NextResponse} from "next/server";
import {randomBytes} from "node:crypto";
export function proxy(request:NextRequest){
 const nonce=randomBytes(24).toString("base64"),dev=process.env.NODE_ENV==="development";
 const csp=["default-src 'self'",`script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'wasm-unsafe-eval'${dev?" 'unsafe-eval'":""}`,"style-src 'self' 'unsafe-inline'","img-src 'self' data: blob:","font-src 'self'","worker-src 'self' blob:",`connect-src 'self'${dev?" ws: wss:":""}`,"object-src 'none'","base-uri 'none'","form-action 'self'","frame-src 'self' blob:","frame-ancestors 'none'",...(request.nextUrl.protocol==="https:"?["upgrade-insecure-requests"]:[])].join("; ");
 const headers=new Headers(request.headers);headers.set("x-nonce",nonce);headers.set("Content-Security-Policy",csp);
 const response=NextResponse.next({request:{headers}});response.headers.set("Content-Security-Policy",csp);
 if(/^\/(?:app|w|admin|password|login)(?:\/|$)/.test(request.nextUrl.pathname)){response.headers.set("X-Robots-Tag","noindex, nofollow");response.headers.set("Cache-Control","private, no-store");}
 return response;
}
export const config={matcher:["/((?!api(?:/|$)|_next/static|_next/image|pdfjs/|favicon.ico|robots.txt).*)"]};
