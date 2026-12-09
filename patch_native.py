from pathlib import Path
import re

def patch_native(root, html):
    src=(root/'app.js').read_text(encoding='utf-8')
    def replace(old,new):
        nonlocal src
        if src.count(old)!=1: raise ValueError('Código original distinto: '+old[:65])
        src=src.replace(old,new,1)
    replace('timer:null,theme:', 'timer:null,timerPaused:null,theme:')
    replace('o.timer=typeof raw.timer', 'o.timer=typeof raw.timer')
    replace('?raw.timer:null;return o;', '?raw.timer:null;o.timerPaused=o.timer&&typeof raw.timerPaused===\'number\'&&Number.isFinite(raw.timerPaused)&&raw.timerPaused>=o.timer&&raw.timerPaused<=Date.now()?raw.timerPaused:null;return o;')
    replace('ef.elements.rate.value=state.sim.rate;', '''ef.elements.rate.value=hc23Rate(ef.elements.client.value);''')
    replace('function resetEntry(){', '''function hc23Rate(client){try{const m=JSON.parse(localStorage.getItem('hora-clara-integracion-v21')||'{}');const c=(m.clients||[]).find(x=>x.name.trim().toLowerCase()===String(client||'').trim().toLowerCase());return c&&typeof c.rate==='number'?c.rate:typeof m.commercial?.rate==='number'?m.commercial.rate:350;}catch{return 350;}}
function resetEntry(){''')
    replace('Date.now()-state.timer)/1000','(state.timerPaused||Date.now())-state.timer)/1000')
    replace("$('stopTimer').disabled=!state.timer;}", "$('stopTimer').disabled=!state.timer;const p=$('hc23-pause');if(p){p.disabled=!state.timer;p.textContent=state.timerPaused?'Reanudar':'Pausar';}}")
    replace('state.timer=Date.now();persist();timerTick();','state.timer=Date.now();state.timerPaused=null;persist();timerTick();')
    replace('(Date.now()-state.timer)/3600000','((state.timerPaused||Date.now())-state.timer)/3600000')
    replace('state.timer=null;persist();timerTick();','state.timer=null;state.timerPaused=null;persist();timerTick();')
    replace('setInterval(timerTick,1000);', '''$('hc23-pause').onclick=()=>{if(!state.timer)return;const now=Date.now();if(state.timerPaused){state.timer+=Math.max(0,now-state.timerPaused);state.timerPaused=null;}else state.timerPaused=now;persist();timerTick();};setInterval(timerTick,1000);''')
    # Preserve previous recorded rates while editing. Default only for a new entry.
    replace("$('cancelEntry').onclick=resetEntry;", "$('cancelEntry').onclick=resetEntry;ef.elements.client.addEventListener('change',()=>{if(!editingEntry&&!ef.elements.rate.dataset.hc23Manual)ef.elements.rate.value=hc23Rate(ef.elements.client.value);});ef.elements.rate.addEventListener('input',()=>{ef.elements.rate.dataset.hc23Manual='1';});")
    replace('editingEntry=null;ef.reset();','editingEntry=null;ef.reset();delete ef.elements.rate.dataset.hc23Manual;')
    replace("function clients(){return [...new Set([...state.entries,...state.expenses].map(x=>x.client))].sort();}", "function clients(){let catalog=[];try{catalog=JSON.parse(localStorage.getItem('hora-clara-integracion-v21')||'{}').clients||[];}catch{}return [...new Set([...state.entries,...state.expenses].map(x=>x.client).concat(catalog.map(x=>x.name)))].sort();}")
    html,n=re.subn(r'(<script\b[^>]*\bsrc\s*=\s*[\'\"])(?:\./)?(?:app|hc23-app)\.js([\'\"][^>]*>\s*</script>)',r'\1hc23-app.js\2',html,flags=re.I)
    if n!=1: raise ValueError('No se encontró referencia única a app.js')
    if 'id="hc23-pause"' not in html:
        html,n=re.subn(r'(<button\b(?=[^>]*\bid\s*=\s*[\'\"]stopTimer[\'\"])[^>]*>)',r'<button type="button" id="hc23-pause" class="secondary" disabled>Pausar</button>\1',html,count=1,flags=re.I)
        if n!=1: raise ValueError('No se encontró botón detener')
    html=html.replace('No guardes RFC, e.firma, contraseñas ni información fiscal sensible.','Los RFC y datos fiscales son opcionales y se guardan sin cifrado. No guardes e.firma, contraseñas ni credenciales.')
    return html,src
