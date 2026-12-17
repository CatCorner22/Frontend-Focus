"""Bundle trial 005's multi-file build into one file, for the Fit check.
Changes, and only these: (1) tokens.css then styles.css go into one <style>;
(2) the font url and the four <img> sources become data: URLs; (3) the two
preload <link>s are removed (they point to files that are now inline);
(4) the CSP gains the style's sha256 hash in style-src, and data: in img-src
and font-src. Every other byte of index.html stays as delivered."""
import base64, hashlib, re, sys, pathlib
src = pathlib.Path(sys.argv[1]); out = pathlib.Path(sys.argv[2])
html = (src/'index.html').read_text()
def data(p, mime): return f"data:{mime};base64," + base64.b64encode((src/p).read_bytes()).decode()
css = (src/'tokens.css').read_text() + "\n" + (src/'styles.css').read_text()
font = 'fonts/dm-sans-latin-wght-normal.woff2'
assert css.count(f'url("{font}")') == 1
css = css.replace(f'url("{font}")', f'url("{data(font, "font/woff2")}")')
style = f"<style>{css}</style>"
h = base64.b64encode(hashlib.sha256(css.encode()).digest()).decode()
links = '<link rel="stylesheet" href="tokens.css">\n<link rel="stylesheet" href="styles.css">'
assert html.count(links) == 1; html = html.replace(links, style)
for pre in re.findall(r'<link rel="preload"[^>]*>\n', html): html = html.replace(pre, '')
imgs = re.findall(r'src="(images/[^"]+\.svg)"', html); assert len(imgs) == 4
for p in imgs: html = html.replace(f'src="{p}"', f'src="{data(p, "image/svg+xml")}"')
old = "style-src 'self'; img-src 'self'; font-src 'self';"
assert html.count(old) == 1
html = html.replace(old, f"style-src 'self' 'sha256-{h}'; img-src 'self' data:; font-src 'self' data:;")
out.write_text(html); print(out, len(html), 'bytes; style hash', h)
