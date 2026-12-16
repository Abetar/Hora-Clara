// Shared by browser validation and server schemas. Never fetch a user supplied URL.
export function safeLogo(value:string){
 if(!value)return true;
 const match=/^data:image\/(png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
 if(!match||value.length>670000||match[2].length%4!==0)return false;
 try{
  const raw=atob(match[2]);if(raw.length>500000||raw.length<24)return false;
  const b=Uint8Array.from(raw,c=>c.charCodeAt(0)),view=new DataView(b.buffer);
  const dimensions=(w:number,h:number)=>w>0&&h>0&&w<=4096&&h<=4096&&w*h<=8000000;
  if(match[1]==="png"){
   if([137,80,78,71,13,10,26,10].some((v,i)=>b[i]!==v)||view.getUint32(8)!==13||String.fromCharCode(...b.subarray(12,16))!=="IHDR"||!dimensions(view.getUint32(16),view.getUint32(20)))return false;
   let offset=8;while(offset+12<=b.length){const size=view.getUint32(offset),kind=String.fromCharCode(...b.subarray(offset+4,offset+8));if(size>b.length-offset-12)return false;offset+=size+12;if(kind==="IEND")return size===0&&offset===b.length;}
   return false;
  }
  if(b[0]!==255||b[1]!==216||b[b.length-2]!==255||b[b.length-1]!==217)return false;
  let offset=2;while(offset+4<=b.length){if(b[offset++]!==255)return false;while(b[offset]===255)offset++;const marker=b[offset++];if(marker===218||marker===217)return false;if(marker===1||marker>=208&&marker<=215)continue;const size=view.getUint16(offset);if(size<2||offset+size>b.length)return false;
   if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker))return size>=8&&dimensions(view.getUint16(offset+5),view.getUint16(offset+3));offset+=size;
  }return false;
 }catch{return false;}
}
