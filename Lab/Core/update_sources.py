"""Aggiorna le anteprime locali dei .bat; non esegue nessuno script.

Uso: python Lab/Core/update_sources.py
Con un server web il sito legge direttamente i file originali.
sources.js serve solo per l'anteprima aprendo index.html come file locale.
"""

import json
from pathlib import Path

root = Path(__file__).resolve().parents[2]
repositories = root / "Lab" / "Repositories"

for repository in sorted(repositories.iterdir()):
    if not repository.is_dir():
        continue
    files = {}
    for source in sorted(repository.glob("*.bat")):
        raw = source.read_bytes()
        try:
            text = raw.decode("utf-8-sig")
        except UnicodeDecodeError:
            text = raw.decode("cp1252")
        files[source.relative_to(root).as_posix()] = text.replace("\r\n", "\n").replace("\r", "\n")
    if files:
        payload = "// Anteprima generata dai file originali: python Lab/Core/update_sources.py\n"
        payload += "window.Lab.registerSources(" + json.dumps(files, ensure_ascii=True, indent=2) + ");\n"
        (repository / "sources.js").write_text(payload, encoding="utf-8")
        print(f"{repository.name}: {len(files)} source files")
