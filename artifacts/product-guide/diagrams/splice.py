"""Put freshly rendered diagrams into the product guide.

Usage:  python -I splice.py <path to index.html> <path to the out/ folder>

gen.html and mm.html write their renders to out/: <key>.svg and <key>_json.svg for
Excalidraw, mm_<key>.svg and mm_<key>_src.svg for Mermaid. This script replaces,
in order, the six Excalidraw figures on the "How it works (Excalidraw)" tab and the
six Mermaid figures on the "How it works (Mermaid)" tab, plus the data the copy
buttons read (<script id="x-<key>"> and <script id="m-<key>">). Each figure keeps
its aria-label. It writes index.html in place and prints what it changed.
"""
import os
import re
import sys

KEYS = ["big", "ask", "live", "keys", "plan", "tidy"]  # the order the figures appear in


def read(path):
    with open(path, encoding="utf-8", newline="") as f:  # keep the file's own line endings
        return f.read()


def excalidraw_svg(raw, label):
    """Excalidraw's export carries its own @font-face (Virgil from a CDN) and a fixed
    size; the page inlines Virgil once and sizes the drawing with CSS."""
    svg = re.sub(r"<!--.*?-->", "", raw, flags=re.S)
    svg = re.sub(r"<defs>\s*<style class=\"style-fonts\">.*?</style>\s*</defs>", "", svg, flags=re.S)
    svg = re.sub(r'(<svg[^>]*?)\s+width="[^"]*"\s+height="[^"]*"', r"\1", svg, count=1)
    return svg.replace("<svg ", f'<svg role="img" aria-label="{label}" ', 1)


def mermaid_svg(raw, label):
    return raw.replace("<svg ", f'<svg role="img" aria-label="{label}" ', 1)


def copyable_mermaid(src):
    """What the copy button hands the reader: the diagram without the page's colour
    definitions. The `class` lines stay; a renderer without the definitions ignores them."""
    lines = [l for l in src.splitlines() if not re.match(r"\s*classDef\s", l)]
    return "\n".join(lines).rstrip()


def main(page_path, out_dir):
    page = read(page_path)
    crlf = "\r\n" in page
    def match_newlines(text):
        text = text.replace("\r\n", "\n")
        return text.replace("\n", "\r\n") if crlf else text
    figures = [m.start() for m in re.finditer(r'<figure class="paper', page)]
    if len(figures) != 12:
        sys.exit(f"Expected 12 diagram figures, found {len(figures)}: the page's layout changed.")
    # Work from the last figure back so earlier offsets stay valid.
    jobs = []
    for i, key in enumerate(KEYS):
        jobs.append((figures[i], os.path.join(out_dir, f"{key}.svg"), excalidraw_svg))
        jobs.append((figures[6 + i], os.path.join(out_dir, f"mm_{key}.svg"), mermaid_svg))
    for start, svg_path, convert in sorted(jobs, key=lambda j: j[0], reverse=True):
        if not os.path.exists(svg_path):
            print(f"skip   {os.path.basename(svg_path)} (not rendered)")
            continue
        a = page.index("<svg", start)
        b = page.index("</svg>", a) + len("</svg>")
        label = re.search(r'aria-label="([^"]*)"', page[a:b]).group(1)
        page = page[:a] + match_newlines(convert(read(svg_path), label)) + page[b:]
        print(f"figure {os.path.basename(svg_path)}")
    for key in KEYS:
        for script_id, data_path, convert in (
            (f"x-{key}", os.path.join(out_dir, f"{key}_json.svg"), lambda s: s),
            (f"m-{key}", os.path.join(out_dir, f"mm_{key}_src.svg"), copyable_mermaid),
        ):
            if not os.path.exists(data_path):
                continue
            body = match_newlines(convert(read(data_path))).replace("</", "<\\/")
            pattern = re.compile(r'(<script type="[^"]+" id="%s">)(.*?)(</script>)' % re.escape(script_id), re.S)
            page, n = pattern.subn(lambda m: m.group(1) + body + m.group(3), page)
            print(f"data   {script_id}" if n else f"miss   {script_id} (no such script on the page)")
    with open(page_path, "w", encoding="utf-8", newline="") as f:
        f.write(page)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
