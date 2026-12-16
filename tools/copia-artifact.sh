#!/bin/sh
# Copia o site para o artifact do Claude, tirando o que só vale no GitHub Pages (CSP e bloqueio de iframe)
set -e
cd "$(dirname "$0")/.."
python3 -c "import re,sys;s=open('index.html').read();s=re.sub(r'<!--gh-only-->.*?<!--/gh-only-->\n','',s,flags=re.S);open(sys.argv[1],'w').write(s)" "${1:-/home/claude/aconcursos/index.html}"
