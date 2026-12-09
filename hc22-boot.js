/* Keep custom routes away from the original router on the first load. */
if(/^#documentos(?:\?|$)/.test(location.hash)){
 window.HC22Initial=location.hash;
 history.replaceState(history.state,'',location.pathname+location.search+'#simulador');
}
