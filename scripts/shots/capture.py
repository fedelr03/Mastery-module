"""Takes the landing-page screenshots from the real app, signed in as the example account in fixtures.js.

    npx vite --config scripts/shots/vite.config.js      # in one terminal
    python3 scripts/shots/capture.py                     # in another (needs: pip install playwright pillow)

Writes public/screens/<name>-<light|dark>.webp (Spanish) and <name>-<light|dark>-en.webp (English)
"""
import asyncio
import io
import os
import sys

from PIL import Image
from playwright.async_api import async_playwright

BASE = os.environ.get('SHOTS_URL', 'http://localhost:5199/')
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'screens')
CHROME = os.environ.get('CHROME_PATH')  # optional: use an installed Chrome
W, H = 1190, 850
# UI labels and example text per language (userAnswer = REVIEW_QA_*.userAnswer in fixtures.js)
TEXT = {
    'es': {'topic': 'Elasticidad precio de la demanda', 'derivs': 'Derivadas', 'tangent': 'La pendiente de la recta tangente',
           'review': 'Repasar', 'reveal': 'Ver respuesta', 'map': 'Mapa',
           'answer': 'Si el banco me paga 30% y los precios suben 25%, en realidad gano bastante menos que 30%, como un 5%.'},
    'en': {'topic': 'Price elasticity of demand', 'derivs': 'Derivatives', 'tangent': 'The slope of the tangent line',
           'review': 'Review', 'reveal': 'Show answer', 'map': 'Map',
           'answer': 'If the bank pays me 30% and prices go up 25%, I actually earn a lot less than 30%, something like 5%.'},
}


def save(png, name, theme, lang, width=1400):
    img = Image.open(io.BytesIO(png)).convert('RGB')
    if img.width > width:
        img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, f'{name}-{theme}' + ('-en' if lang == 'en' else '') + '.webp')
    img.save(path, 'WEBP', quality=82, method=6)
    print('saved', os.path.relpath(path), img.size)


async def shoot(browser, theme, lang):
    """Every picture is 1400x1000 so the steps of the landing line up."""
    tx = TEXT[lang]
    page = await browser.new_page(viewport={'width': W, 'height': H}, device_scale_factor=2)
    page.on('pageerror', lambda e: print('pageerror:', e, file=sys.stderr))
    await page.goto(BASE + '?theme=' + theme + '&lang=' + lang, wait_until='networkidle')

    async def snap(name, sel=None, gap=84):
        """Scrolls sel to just below the sticky bars, waits for the drawings to finish and takes the picture."""
        y = await page.locator(sel).first.evaluate('(el) => el.getBoundingClientRect().top + scrollY') - gap if sel else 0
        await page.evaluate('(y) => scrollTo({ top: y, behavior: "instant" })', y)
        await page.wait_for_timeout(2600)
        save(await page.screenshot(), name, theme, lang)

    # 1. Study home, with a topic typed in
    await page.locator('.ask-topic input').fill(tx['topic'])
    await page.evaluate('document.activeElement.blur()')
    await snap('home')

    # 2. A finished explanation (opened from the index), two steps into the worked example
    await page.locator('.recent-item', has_text=tx['derivs']).first.click()
    await page.wait_for_selector('.mm-results')
    await page.locator('.steps-foot .btn').click()
    await snap('explain', '.xb-analogy', 150)

    # 3. Quiz, answered and corrected
    await page.get_by_role('tab', name='Quiz').click()
    qs = page.locator('.q')
    await qs.nth(0).get_by_role('radio', name=tx['tangent']).click()
    await qs.nth(1).get_by_role('radio', name='6', exact=False).first.click()
    await qs.nth(2).get_by_role('radio').nth(1).click()
    await page.locator('.sec-actions .btn-sub').click()
    await snap('quiz', '.sec-head', 150)

    # 4. Review card with the model answer
    await page.locator('.nav').get_by_role('button', name=tx['review']).click()
    await page.wait_for_selector('.rv textarea')
    await page.locator('.rv textarea').fill(tx['answer'])
    await page.get_by_role('button', name=tx['reveal']).click()
    await snap('review')

    # 5. Knowledge map, with a topic highlighted
    await page.locator('.nav').get_by_role('button', name=tx['map']).click()
    await page.wait_for_selector('.cm-topic')
    await page.wait_for_timeout(400)
    y = await page.locator('.cm-wrap').evaluate('(el) => el.getBoundingClientRect().top + scrollY') - 90
    await page.evaluate('(y) => scrollTo({ top: y, behavior: "instant" })', y)
    await page.locator('.cm-topic', has_text=tx['derivs']).last.hover()
    await page.wait_for_timeout(1500)
    save(await page.screenshot(), 'map', theme, lang)

    await page.close()


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=CHROME) if CHROME else await p.chromium.launch()
        for lang in (sys.argv[1:] or ['es', 'en']):
            for theme in ('light', 'dark'):
                await shoot(browser, theme, lang)
        await browser.close()


asyncio.run(main())
