#!/usr/bin/env python3
"""Instala Hora Clara 2.3 en la raíz de la versión original o 2.1."""
from pathlib import Path
import re, sys, shutil
from patch_native import patch_native
root=Path.cwd(); p=root/'index.html'
files=['hc-integracion.js','hc-document-validation.js','cobros-pdf.js','hora-clara-addon.js','hc22-route.js','cobros.js']
styles=['hora-clara-addon.css','cobros.css']
required=['patch_native.py','hc23-app.js','index.html','app.js','tax.js','styles.css','cobros.html','hc22-boot.js','hc22-redirect.js',*files,*styles]
missing=[f for f in required if not (root/f).is_file()]
if missing: sys.exit('Ejecuta en la raíz del repositorio. Faltan: '+', '.join(missing))
old=p.read_text(encoding='utf-8'); s=old; app=(root/'app.js').read_text(encoding='utf-8')
if not all(re.search(r'\bid\s*=\s*[\'\"]'+x+r'[\'\"]',s) for x in ['simulador','registro','gastos','resumen','ajustes','entryRows','expenseRows','summaryMonth','backup','importFile']) or not all(x in app for x in ['hora-clara-v1','function validate(','function refresh(']): sys.exit('Versión original no reconocida; no se modificó index.html.')
# Remove only managed tags, preserving all original scripts/styles.
for name in ['hc22-boot.js',*files]:
 s=re.sub(r'<script\b(?=[^>]*\bsrc\s*=\s*[\'\"](?:\./)?'+re.escape(name)+r'[\'\"])[^>]*>\s*</script>\s*','',s,flags=re.I)
for name in styles:
 s=re.sub(r'<link\b(?=[^>]*\bhref\s*=\s*[\'\"](?:\./)?'+re.escape(name)+r'[\'\"])[^>]*>\s*','',s,flags=re.I)
if not re.search(r'<head\b[^>]*>',s,re.I) or not re.search(r'</head>',s,re.I):sys.exit('No se encontró head; no se modificó index.html.')
s=re.sub(r'(<head\b[^>]*>)\s*',r'\1\n<script src="hc22-boot.js"></script>\n',s,count=1,flags=re.I)
block='\n'+''.join(f'<link rel="stylesheet" href="{n}">\n' for n in styles)+''.join(f'<script defer src="{n}"></script>\n' for n in files)
s=re.sub(r'\s*</head>',lambda m:block+'</head>',s,count=1,flags=re.I)
s=re.sub(r'Hora Clara · v(?:1\.2|2\.0|2\.1|2\.2|2\.3)', 'Hora Clara · v2.3',s)
try: s,native=patch_native(root,s)
except ValueError as exc: sys.exit(str(exc))
(root/'hc23-app.js').write_text(native,encoding='utf-8')
if s!=old:
 backup=root/'index.html.pre-hc23.bak'
 if not backup.exists():shutil.copy2(p,backup)
 p.write_text(s,encoding='utf-8')
print('Hora Clara 2.3 instalada. app.js, tax.js y styles.css intactos. No subas los .bak ni tus JSON personales a GitHub.')
