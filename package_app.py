"""Bundle the offline app into a single shareable HTML file."""
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
html = (ROOT / "index.html").read_text(encoding="utf-8")
# The portable file runs directly from disk without hosted install metadata.
html = re.sub(r'<link rel="(?:manifest|icon|apple-touch-icon)"[^>]*>', '', html)
html = html.replace(
    '<link rel="stylesheet" href="studio.css">',
    "<style>" + (ROOT / "studio.css").read_text(encoding="utf-8") + "</style>",
)


def inline_script(match):
    source = (ROOT / match.group(1)).read_text(encoding="utf-8")
    return "<script>" + source.replace("</script", r"<\/script") + "</script>"


html = re.sub(r'<script src="([\w.-]+)"></script>', inline_script, html)
license_text = (ROOT / "PDFJS-LICENSE.txt").read_text(encoding="utf-8")
html = html.replace("</body>", '<script type="text/plain" id="pdfjs-license">' + license_text + "</script></body>")
(ROOT / "Penroom.html").write_text(html, encoding="utf-8")
