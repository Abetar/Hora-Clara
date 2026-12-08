#!/usr/bin/env python3
"""Instala Hora Clara 2.1 sobre el repositorio original o v2; no modifica app.js."""
from pathlib import Path
import re, sys, shutil
root=Path.cwd(); p=root/'index.html'
required=['index.html','app.js','tax.js','styles.css','cobros.html','cobros.css','cobros.js','cobros-pdf.js','hora-clara-addon.js','hora-clara-addon.css','hc-integracion.js','hc-document-validation.js']
missing=[f for f in required if not (root/f).is_file()]
if missing: sys.exit('Ejecuta en la raíz del repositorio. Faltan: '+', '.join(missing))
s=p.read_text(encoding='utf-8'); app=(root/'app.js').read_text(encoding='utf-8')
if not all(x in s for x in ['id="simulador"','id="entryRows"','id="expenseRows"','id="summaryMonth"','id="backup"','id="importFile"','</head>']) or not all(x in app for x in ['hora-clara-v1','function validate(','function refresh(']): sys.exit('Versión original no reconocida; no se modificó index.html.')
# Remove known prior addon references, regardless of quote/order, not other scripts.
files=['hc-integracion.js','hc-document-validation.js','cobros-pdf.js','hora-clara-addon.js']
for name in files:
    s=re.sub(r'<script\b(?=[^>]*\bsrc\s*=\s*[\'\"](?:\./)?'+re.escape(name)+r'[\'\"])[^>]*>\s*</script>','',s,flags=re.I)
s=re.sub(r'<link\b(?=[^>]*\bhref\s*=\s*[\'\"](?:\./)?hora-clara-addon\.css[\'\"])[^>]*>','',s,flags=re.I)
addon='\n<link rel="stylesheet" href="hora-clara-addon.css">\n'+''.join(f'<script defer src="{n}"></script>\n' for n in files)
s=re.sub(r'\s*</head>',lambda m:addon+'</head>',s,count=1)
s=re.sub(r'Hora Clara · v1\.2(?=</footer>)','Hora Clara · v2.1',s)
old=p.read_text(encoding='utf-8')
# Idempotency: remove extra blank lines preceding the managed block on reruns.
s=re.sub(r'\n{2,}(?=<link rel="stylesheet" href="hora-clara-addon\.css">)','\n',s)
if s!=old:
    # Keep original index outside repo? use a local backup with .bak extension, user told not to commit.
    backup=root/'index.html.pre-hc21.bak'
    if not backup.exists(): shutil.copy2(p,backup)
    p.write_text(s,encoding='utf-8')
print('Hora Clara 2.1 instalada. app.js, tax.js y styles.css intactos. No subas index.html.pre-hc21.bak ni archivos JSON personales a GitHub.')
