"""Build an installable static site from Penroom's normal browser entry point."""
import hashlib
from pathlib import Path
import re
import sys

root = Path(__file__).resolve().parent
output = Path(sys.argv[1]) if len(sys.argv) > 1 else root / 'dist'
output.mkdir(parents=True, exist_ok=True)
html = (root / 'index.html').read_text(encoding='utf-8')
assets = set(re.findall(r'(?:src|href)="([\w.-]+)"', html))
assets.update(['index.html', 'penroom-512.png', 'PDFJS-LICENSE.txt'])
version = hashlib.sha256()
for name in sorted(assets):
    data = (root / name).read_bytes()
    version.update(data)
    (output / name).write_bytes(data)
worker = (root / 'service-worker.js').read_text(encoding='utf-8')
version.update(worker.encode())
worker = worker.replace('penroom-shell-v1', 'penroom-shell-' + version.hexdigest()[:16])
(output / 'service-worker.js').write_text(worker, encoding='utf-8')
