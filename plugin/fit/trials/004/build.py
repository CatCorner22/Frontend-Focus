import base64, re
s = open('vision/mockup.html').read()
FONTS = '/home/user/frontend-focus/node_modules/@fontsource-variable/'
def face(family, pkg, f):
    data = base64.b64encode(open(FONTS + pkg + '/files/' + f, 'rb').read()).decode()
    return f'@font-face {{ font-family: "{family}"; font-style: normal; font-weight: 100 900; font-display: swap; src: url("data:font/woff2;base64,{data}") format("woff2"); }}\n'
fonts = face('Literata Variable', 'literata', 'literata-latin-wght-normal.woff2') + face('Instrument Sans Variable', 'instrument-sans', 'instrument-sans-latin-wght-normal.woff2')
style = s[s.index('<style>') + 7:s.index('</style>')]
head = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; font-src data:; object-src 'none'; base-uri 'none'; form-action 'self'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="color-scheme" content="light">
<meta name="description" content="Juniper Street Bakery in Ashford bakes sourdough, seeded rye and morning buns in a wood-fired oven each morning. Order by 6 p.m. and pick up warm the next morning.">
<title>Juniper Street Bakery: wood-fired bread in Ashford</title>
<style>
{fonts}{style}
/* Build additions: a visually hidden text, and a required field's mark that is a word as well as color (Floor A16). */
.visually-hidden {{ position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }}
.field .req {{ color: var(--text-muted); font-weight: 400; }}
</style>
</head>
'''
body = '''<body data-nav="top-inline" data-hero="text-left" data-sections="ledger" data-emphasis="headline" data-elevation="borders" data-signature="big-numerals" data-strategy="single-accent" data-numerals="tabular" data-theme="light" data-atmosphere="grain" data-button="flat" data-display="solid" data-motion="subtle">
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap nav">
    <a class="brand" href="/">Juniper Street Bakery</a>
    <nav aria-label="Main"><ul><li><a href="#services">Bread</a></li><li><a href="#prices">Prices</a></li><li><a href="#about">About</a></li><li><a href="#contact">Order</a></li></ul></nav>
    <div class="nav-actions"><a class="phone" href="tel:+15550142290">(555) 014-2290</a><a class="btn btn-primary" href="#contact">Order for tomorrow</a></div>
  </div>
</header>
<main id="main">
  <section class="hero">
    <div class="wrap hero-grid">
      <div class="hero-copy">
        <p class="tag">Neighborhood bakery since 2009</p>
        <h1>Bread baked <mark>before you wake up</mark></h1>
        <div class="hero-sub">
          <p class="lede">Sourdough, rye and morning buns from a wood-fired oven on Juniper Street. Order by 6 p.m. and pick up warm the next morning.</p>
          <div class="actions">
            <a class="btn btn-primary" href="#contact">Order for tomorrow</a>
            <a class="phone phone-big" href="tel:+15550142290">Call (555) 014-2290</a>
            <a class="link" href="#services">See today’s bread</a>
          </div>
        </div>
        <dl class="fact-list hero-facts"><div><dt>6 days</dt><dd>open each week</dd></div><div><dt>30 hours</dt><dd>of rising for the sourdough</dd></div><div><dt>6 p.m.</dt><dd>last order for the next morning</dd></div></dl>
      </div>
      <div class="hero-media media" aria-hidden="true"><span>Your photo</span></div>
    </div>
  </section>
  <section class="facts" aria-label="At a glance"><div class="wrap"><dl class="fact-list"><div><dt>6 days</dt><dd>open each week</dd></div><div><dt>30 hours</dt><dd>of rising for the sourdough</dd></div><div><dt>6 p.m.</dt><dd>last order for the next morning</dd></div></dl></div></section>
  <section class="block services" id="services">
    <div class="wrap">
      <div class="section-head"><h2>What comes out of the oven</h2><p>Everything is baked the same morning and sold the same day.</p></div>
      <ol class="service-list"><li class="service">
        <div class="service-media media" aria-hidden="true"><span>Your photo</span></div>
        <span class="num" aria-hidden="true">01</span>
        <div class="service-body"><h3>Country sourdough</h3><p>A dark crust and an open crumb, fermented for 30 hours.</p></div>
      </li><li class="service">
        <div class="service-media media" aria-hidden="true"><span>Your photo</span></div>
        <span class="num" aria-hidden="true">02</span>
        <div class="service-body"><h3>Seeded rye</h3><p>Dense, sour and full of sunflower and flax seeds.</p></div>
      </li><li class="service">
        <div class="service-media media" aria-hidden="true"><span>Your photo</span></div>
        <span class="num" aria-hidden="true">03</span>
        <div class="service-body"><h3>Morning buns</h3><p>Laminated dough rolled with orange sugar and cinnamon.</p></div>
      </li></ol>
      <div class="fees" id="prices"><h3>Prices</h3><table><caption class="visually-hidden">Prices of the bread</caption><tbody><tr><th scope="row">Country sourdough, 900 g</th><td>$9.50</td></tr><tr><th scope="row">Seeded rye, 750 g</th><td>$8.00</td></tr><tr><th scope="row">Morning bun</th><td>$4.25</td></tr></tbody></table></div>
    </div>
  </section>
  <section class="block about" id="about">
    <div class="wrap about-grid">
      <div><h2>Two bakers and one old oven</h2><p>Mara and Theo started with a borrowed oven and a sourdough starter from Mara’s grandmother. Fifteen years later the oven is theirs, the starter is the same, and the line on Saturday reaches the corner.</p></div>
      <figure class="promise card"><p>If a loaf is not right, bring it back the same day for a new one.</p><span>Juniper Street Bakery</span></figure>
    </div>
  </section>
  <section class="block contact" id="contact">
    <div class="wrap contact-grid">
      <div>
        <h2>Visit or order</h2>
        <p>Leave your order and the morning you want it. We call back within the hour during opening times.</p>
        <address><strong>Juniper Street Bakery</strong><span>412 Juniper Street, Ashford</span><span>Tue–Sun 7 a.m. to 2 p.m.</span><a class="phone" href="tel:+15550142290">(555) 014-2290</a></address>
      </div>
      <form class="form card" method="post" action="/order">
        <div class="field"><label for="o-name">Your name <span class="req">(required)</span></label><input id="o-name" name="name" type="text" autocomplete="name" maxlength="80" required></div>
        <div class="field"><label for="o-phone">Phone number <span class="req">(required)</span></label><input id="o-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="20" pattern="[0-9 ()+.\\-]{7,20}" required aria-describedby="o-phone-hint"><span class="hint" id="o-phone-hint">We call on working days between 8 and 5.</span></div>
        <div class="field"><label for="o-note">What do you need? <span class="req">(required)</span></label><textarea id="o-note" name="note" maxlength="600" rows="4" required aria-describedby="o-note-hint"></textarea><span class="hint" id="o-note-hint">Name the bread, how many, and the morning you want to pick it up.</span></div>
        <button class="btn btn-primary" type="submit">Send my request</button>
      </form>
    </div>
  </section>
</main>
<footer class="site-footer"><div class="wrap"><span>Juniper Street Bakery · 412 Juniper Street, Ashford</span><span>Juniper Street Bakery. Flour, water, salt, time.</span></div></footer>
</body>
</html>
'''
open('index.html', 'w').write(head + body)
print(len(head + body))
