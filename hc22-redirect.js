const q=new URLSearchParams(location.search);location.replace('./index.html'+(q.has('ajustes')?'#ajustes':'#documentos'+(q.size?'?'+q.toString():'')));
