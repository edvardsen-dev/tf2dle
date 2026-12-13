# /// script
# requires-python = ">=3.10"
# dependencies = ["Markdown==3.7", "Pygments==2.19.1"]
# ///
"""Render the refactor plan as an offline HTML document, or check for drift."""

import argparse
import html
from pathlib import Path
import subprocess

import markdown
from pygments.formatters import HtmlFormatter


HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
SOURCE = HERE / "use-case-refactor.md"
OUTPUT = HERE / "use-case-refactor.html"

STYLES = """
:root {
  color-scheme: light;
  --paper: #ffffff;
  --background: #f5f5f1;
  --text: #222b32;
  --muted: #56636c;
  --border: #dce2df;
  --accent: #17614e;
}
* { box-sizing: border-box; }
html { scroll-padding-top: 2rem; }
body {
  margin: 0;
  background: var(--background);
  color: var(--text);
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  font-size: 17px;
  line-height: 1.75;
}
a { color: var(--accent); text-underline-offset: .2em; }
a:hover { text-decoration-thickness: 2px; }
:focus-visible { outline: 3px solid #237cbb; outline-offset: 4px; }
.skip-link { position: fixed; top: .5rem; left: .5rem; transform: translateY(-180%); }
.skip-link:focus { transform: none; z-index: 2; background: white; padding: .5rem 1rem; }
.masthead {
  border-bottom: 1px solid var(--border);
  padding: 1.1rem max(1.5rem, calc((100vw - 1440px) / 2));
  display: flex;
  flex-wrap: wrap;
  gap: .75rem 2rem;
  justify-content: space-between;
  background: var(--paper);
  font-size: .85rem;
}
.brand { font-weight: 750; letter-spacing: .04em; }
.layout { max-width: 1440px; margin: auto; display: grid; grid-template-columns: 260px minmax(0, 1fr); }
aside { padding: 2.5rem 1.25rem 2rem 1.5rem; }
nav { position: sticky; top: 1.5rem; max-height: calc(100vh - 3rem); overflow-y: auto; }
.nav-title { color: var(--muted); font-size: .75rem; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; }
nav ul { list-style: none; padding: 0; margin: .75rem 0 0; }
nav li { margin: .2rem 0; }
nav a { display: block; padding: .4rem .5rem; border-radius: 5px; font-size: .8rem; line-height: 1.5; text-decoration: none; }
nav a:hover { background: #e5ede8; }
main { min-width: 0; background: var(--paper); border-inline: 1px solid var(--border); }
article { max-width: 1000px; margin: auto; padding: 3rem clamp(1.25rem, 4vw, 4rem) 5rem; }
h1, h2, h3, h4 { line-height: 1.25; letter-spacing: -.025em; }
h1 { font-size: clamp(2rem, 4vw, 3rem); max-width: 22ch; margin: 0 0 1.5rem; }
h2 { font-size: 1.7rem; margin: 3.5rem 0 1.2rem; padding-top: 1.5rem; border-top: 1px solid var(--border); }
h3 { font-size: 1.2rem; margin-top: 2.5rem; }
p, li { overflow-wrap: anywhere; }
p { margin: 1rem 0; }
li { margin: .4rem 0; }
li::marker { color: var(--muted); }
strong { font-weight: 700; }
code, pre { font-family: ui-monospace, SFMono-Regular, Consolas, "Liberation Mono", monospace; font-size: .85em; }
:not(pre) > code { padding: .1em .3em; border-radius: 4px; background: #edf1ef; }
pre {
  margin: 0;
  padding: 1.25rem;
  overflow-x: auto;
  tab-size: 2;
  line-height: 1.65;
  font-size: .84rem;
}
pre code { font-size: inherit; }
.codehilite { border: 1px solid var(--border); border-radius: 8px; margin: 1.25rem 0; overflow: auto; }
.codehilite :is(.c, .ch, .cm, .cpf, .c1, .cs) { color: #406873; }
.codehilite :is(.m, .mb, .mf, .mh, .mi, .mo, .il) { color: #287248; }
.codehilite :is(.nc, .no) { color: #226d91; }
.file-path { font-size: .8rem; color: var(--muted); margin-top: 2rem; margin-bottom: -.6rem; }
.file-path code { background: none; padding: 0; font-size: inherit; }
.table-wrap { overflow-x: auto; margin: 1.5rem 0; border: 1px solid var(--border); border-radius: 8px; }
table { border-collapse: collapse; width: 100%; font-size: .83rem; line-height: 1.6; }
th, td { text-align: left; vertical-align: top; padding: .8rem 1rem; min-width: 140px; }
th { background: #edf1ef; font-weight: 650; }
td { border-top: 1px solid var(--border); }
tr:nth-child(even) td { background: #fafbf9; }
footer { border-top: 1px solid var(--border); padding: 1.5rem; text-align: center; font-size: .8rem; color: var(--muted); }
@media (min-width: 1000px) {
  #contents, #contents + ul { display: none; }
}
@media (max-width: 999px) {
  .layout { display: block; }
  aside { display: none; }
  main { border: 0; }
  article { padding-top: 2rem; }
  body { font-size: 16px; }
  h2 { font-size: 1.5rem; }
}
@media print {
  body { background: white; font-size: 10pt; }
  .masthead, aside, .skip-link, footer { display: none; }
  .layout { display: block; }
  main { border: 0; }
  article { max-width: none; padding: 0; }
  h1 { font-size: 24pt; }
  h2 { font-size: 17pt; break-after: avoid; }
  h3, .file-path { break-after: avoid; }
  pre { white-space: pre-wrap; overflow-wrap: anywhere; font-size: 8pt; }
  .table-wrap, .codehilite { overflow: visible; }
  th, td { min-width: 0; padding: .4rem; }
  table { font-size: 8pt; }
  a { color: inherit; }
}
"""


def render() -> str:
    parser = markdown.Markdown(
        extensions=["fenced_code", "tables", "toc", "sane_lists", "codehilite"],
        extension_configs={
            "toc": {"toc_depth": "2-2"},
            "codehilite": {"guess_lang": False, "pygments_style": "friendly"},
        },
    )
    content = parser.convert(SOURCE.read_text())
    links = "".join(
        f'<li><a href="#{html.escape(item["id"])}">{html.escape(item["name"])}</a></li>'
        for item in parser.toc_tokens
        if item["id"] != "contents"
    )
    content = content.replace('<p>File: <code>', '<p class="file-path">File: <code>')
    content = content.replace(
        "<table>",
        '<div class="table-wrap" role="region" aria-label="Comparison table" tabindex="0"><table>',
    ).replace("</table>", "</table></div>")
    content = content.replace(
        '<div class="codehilite">',
        '<div class="codehilite" role="region" aria-label="Code example" tabindex="0">',
    )
    syntax_styles = HtmlFormatter(style="friendly").get_style_defs(".codehilite")
    document = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="TF2DLE refactor plan: focused use cases, small injected interfaces, SvelteKit remote functions, and a staged migration.">
  <title>Use-case-centered refactor plan | TF2DLE</title>
  <style>{syntax_styles}\n{STYLES}</style>
</head>
<body>
  <!-- Generated from use-case-refactor.md. Edit the Markdown, then run render-use-case-refactor.py. -->
  <a class="skip-link" href="#plan">Skip to plan</a>
  <header class="masthead">
    <span class="brand">TF2DLE / Architecture</span>
    <a href="use-case-refactor.md">Markdown source</a>
  </header>
  <div class="layout">
    <aside>
      <nav aria-label="Plan sections">
        <div class="nav-title">On this page</div>
        <ul>{links}</ul>
      </nav>
    </aside>
    <main id="plan" tabindex="-1"><article>{content}</article></main>
  </div>
  <footer>Generated from the Markdown source. Works offline. Use your browser's print command for a paper or PDF copy.</footer>
</body>
</html>
"""
    # Use the repository's formatter so generation and pnpm lint agree.
    return subprocess.run(
        ["pnpm", "exec", "prettier", "--parser", "html"],
        input=document,
        text=True,
        capture_output=True,
        check=True,
        cwd=ROOT,
    ).stdout


def main() -> None:
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--check", action="store_true", help="Fail if the HTML needs regeneration")
    options = args.parse_args()
    rendered = render()
    if options.check:
        if not OUTPUT.exists() or OUTPUT.read_text() != rendered:
            raise SystemExit("HTML is out of date. Run: uv run --script docs/plans/render-use-case-refactor.py")
        print("HTML matches the Markdown source.")
    else:
        OUTPUT.write_text(rendered)
        print(f"Rendered {OUTPUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
