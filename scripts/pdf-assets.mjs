import {mkdir,copyFile,cp} from "node:fs/promises";
import {join} from "node:path";
const base=process.cwd(),source=join(base,"node_modules/pdfjs-dist"),target=join(base,"public/pdfjs");
await mkdir(target,{recursive:true});
await copyFile(join(source,"build/pdf.worker.min.mjs"),join(target,"pdf.worker.min.mjs"));
await cp(join(source,"standard_fonts"),join(target,"standard_fonts"),{recursive:true});
await cp(join(source,"wasm"),join(target,"wasm"),{recursive:true});
