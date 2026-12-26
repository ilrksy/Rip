"""Ensure the Studio decoration selector and live profile use the same catalog."""
import json
import os
from pathlib import Path
from shutil import which

from playwright.sync_api import expect, sync_playwright

origin = os.environ.get("RIP_ORIGIN", "http://127.0.0.1:8091").rstrip("/")
root = Path(__file__).resolve().parents[1]
catalog = json.loads((root/'src/story/collectibles.json').read_bytes())
items = catalog['items']
assert len({row[0] for row in items}) == len(items)
for row in items:
    layers = [part[1:13] for part in row[4].split(',')] if row[1]=='border' else [row[0]]
    for layer in layers:
        img = root / 'public/assets/decor/still' / (layer+'.webp')
        assert img.stat().st_size > 0, layer

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width':1334,'height':920})
    page.set_default_timeout(15000)
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.route('**/*', lambda r:r.continue_() if r.request.url.startswith(origin+'/') else r.abort())
    page.goto(origin+'/studio')
    page.locator('.studio-tab').nth(2).click()
    page.locator('.builder-grid button').first.click()
    page.get_by_label('Collection',exact=True).select_option('events')
    page.get_by_label('Search decorations').fill('Lanterns')
    expect(page.locator('.rp-art-grid')).to_contain_text('Lunar Lanterns')
    page.get_by_label('Search decorations').fill('')
    page.get_by_label('Collection',exact=True).select_option('')
    next_page=page.get_by_label('Next decorations')
    next_page.click()
    page.get_by_label('Previous decorations').click()
    for slot,title,selector in [
        ('avatarArt','Cat Ears','.rp-avatar .rp-avatar-art'),
        ('widgetArt','Lunar Lanterns','.rp-mini .rp-avatar-art'),
        ('frameArt','Dark Roses (White)','.rp-main .rp-art-border'),
        ('profileArt','Falling Stars','.rp-main .rp-effect-art'),
        ('nameArt','Glitch','.rp-main .rp-plate-art')]:
        page.locator('[data-slot='+slot+']').click()
        page.locator('.rp-art-grid button[aria-label="'+title+'"]').click()
        expect(page.locator(selector)).to_be_visible()
    page.wait_for_function("Array.from(document.querySelectorAll('.rp-main [data-art] img, .rp-main img[data-art]')).every(i=>i.naturalWidth>0)")
    page.locator('.rp-art-options select').nth(3).select_option('noir')
    expect(page.locator('.rp-story')).to_have_attribute('data-filter','noir')
    page.emulate_media(reduced_motion='reduce')
    expect(page.locator('.rp-story canvas')).to_have_count(0)
    assert page.locator('.rp-main img.rp-art').evaluate_all("imgs=>imgs.length===4&&imgs.every(i=>i.src.endsWith('.webp'))")
    page.locator('.studio-preview-pane button').filter(has_text='Skrin Penuh').or_(page.locator('.studio-preview-pane button').filter(has_text='Fullscreen')).first.click()
    expect(page.locator('dialog[open] .rp-eyes')).to_be_visible()
    page.locator('dialog[open] .rp-enter').click()
    expect(page.locator('dialog[open] .rp-art-border')).to_be_visible()
    page.keyboard.press('Escape')
    for width in (390,360,320):
        page.set_viewport_size({'width':width,'height':810})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width
    assert not errors, errors
    browser.close()
print("Decorations, full-screen entry and reduced motion passed")
