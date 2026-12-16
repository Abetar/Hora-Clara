"use client";
import {useEffect,useRef,useState} from "react";
import type {PDFDocumentProxy,RenderTask} from "pdfjs-dist";
export default function PDFPreview({url,title}:{url:string;title:string}){
 const holder=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null),pdf=useRef<PDFDocumentProxy|null>(null),render=useRef<RenderTask|null>(null);
 const [width,setWidth]=useState(420),[page,setPage]=useState(1),[pages,setPages]=useState(0),[version,setVersion]=useState(0),[error,setError]=useState(""),[loading,setLoading]=useState(true);
 useEffect(()=>{const el=holder.current;if(!el)return;const resize=new ResizeObserver(entries=>setWidth(Math.max(200,Math.floor(entries[0].contentRect.width))));resize.observe(el);return()=>resize.disconnect();},[]);
 useEffect(()=>{let cancelled=false;setLoading(true);setError("");setPage(1);let destroy:(()=>Promise<void>)|undefined;
  void(async()=>{try{const engine=await import("pdfjs-dist");engine.GlobalWorkerOptions.workerSrc="/pdfjs/pdf.worker.min.mjs";const task=engine.getDocument({url,withCredentials:true,standardFontDataUrl:"/pdfjs/standard_fonts/",wasmUrl:"/pdfjs/wasm/"});destroy=()=>task.destroy();const loaded=await task.promise;if(cancelled){await task.destroy();return;}pdf.current=loaded;setPages(loaded.numPages);setVersion(v=>v+1);}catch{if(!cancelled){setError("No se pudo cargar la vista previa. Puedes abrir o descargar el PDF.");setLoading(false);}}})();
  return()=>{cancelled=true;render.current?.cancel();pdf.current=null;if(destroy)void destroy();};
 },[url]);
 useEffect(()=>{let cancelled=false;const loaded=pdf.current,node=canvas.current;if(!loaded||!node)return;
  void(async()=>{try{render.current?.cancel();const pdfPage=await loaded.getPage(page);if(cancelled)return;const natural=pdfPage.getViewport({scale:1}),viewport=pdfPage.getViewport({scale:width/natural.width}),ratio=Math.min(window.devicePixelRatio||1,2),context=node.getContext("2d");if(!context)return;node.width=Math.floor(viewport.width*ratio);node.height=Math.floor(viewport.height*ratio);node.style.width=viewport.width+"px";node.style.height=viewport.height+"px";render.current=pdfPage.render({canvas:node,canvasContext:context,viewport,transform:ratio===1?undefined:[ratio,0,0,ratio,0,0]});await render.current.promise;if(!cancelled)setLoading(false);}catch(error){if(!cancelled&&(error as Error).name!=="RenderingCancelledException"){setError("No se pudo dibujar esta página. Abre el PDF para consultarla.");setLoading(false);}}})();
  return()=>{cancelled=true;render.current?.cancel();};
 },[width,page,version]);
 return <div ref={holder} className="hc-pdf-preview" aria-label={title}>{loading&&<p className="hc-muted" role="status">Preparando vista previa…</p>}{error&&<p className="hc-alert" role="status">{error}</p>}<canvas ref={canvas} role="img" aria-label={`${title}, página ${page}`} style={{maxWidth:"100%",height:"auto",display:error?"none":"block",background:"white"}}/>{pages>1&&<div className="hc-actions"><button className="hc-secondary" disabled={page===1} onClick={()=>setPage(page-1)}>Página anterior</button><span>{page} / {pages}</span><button className="hc-secondary" disabled={page===pages} onClick={()=>setPage(page+1)}>Página siguiente</button></div>}<p className="hc-muted hc-small">Mismo archivo PDF · <a href={url} target="_blank" rel="noreferrer">Abrir PDF</a></p></div>;
}
