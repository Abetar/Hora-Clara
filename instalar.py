#!/usr/bin/env python3
"""Ejecutar desde la raíz de la copia del repositorio Hora-Clara."""
from pathlib import Path
import sys
p=Path('index.html')
if not p.is_file() or not Path('app.js').is_file() or not Path('tax.js').is_file():
    sys.exit('Ejecuta este script en la raíz de Hora-Clara, junto a index.html, app.js y tax.js.')
s=p.read_text(encoding='utf-8')
if 'id="simulador"' not in s or 'app.js' not in s: sys.exit('No se reconoce el index.html original. No se modificó.')
if 'hora-clara-addon.js' in s: sys.exit('La actualización ya está instalada.')
if '</head>' not in s: sys.exit('No se encontró </head>. No se modificó.')
for f in ('cobros.html','cobros.css','cobros.js','cobros-pdf.js','hora-clara-addon.js','hora-clara-addon.css'):
    if not Path(f).exists(): sys.exit('Falta '+f)
p.write_text(s.replace('</head>','<link rel="stylesheet" href="hora-clara-addon.css"><script defer src="hora-clara-addon.js"></script></head>',1),encoding='utf-8')
print('Instalado. Se modificó únicamente index.html; app.js, tax.js y styles.css permanecen intactos.')
