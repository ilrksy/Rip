"""Mobile preview, gallery navigation, lazy downloads and frame geometry."""
import os
from shutil import which
from playwright.sync_api import sync_playwright, expect

origin = os.getenv('RIP_PHONE_ORIGIN', 'http://127.0.0.1:3000').rstrip('/')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    page.set_default_timeout(10000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(origin + '/@rez')
    expect(page.locator('.ph-head')).to_contain_text('@rez')
    page.locator('.rp-enter').tap()
    page.wait_for_load_state('networkidle')
    def card_size():
        return page.locator('.rp-main').evaluate('el=>[el.offsetWidth,el.offsetHeight]')
    def transfers():
        return page.evaluate("""() => performance.getEntriesByType('resource').filter(
          r => r.name.includes('/decor/') && !r.name.includes('/still/')
        ).map(r=>[r.name.split('/').pop(),r.encodedBodySize])""")
    size = card_size()
    assert .94 < size[0]/390 < .96 and .46 < size[1]/size[0] < .5, size
    print('Initial dimensions', size, 'animations',transfers(), 'bytes',
          page.evaluate("performance.getEntriesByType('resource').reduce((s,e)=>s+e.encodedBodySize,0)"))
    nav = page.locator('.ph-controls nav button')
    nav.nth(1).tap()
    page.get_by_label('Search decorations').fill('Lunar Lanterns')
    page.get_by_role('button', name='Lunar Lanterns', exact=True).first.tap()
    expect(page.locator('.rp-main .rp-avatar-art').first).to_be_visible()
    page.wait_for_load_state('networkidle')
    page.wait_for_function("Array.from(document.querySelectorAll('.rp-main .rp-avatar-art')).every(i=>i.naturalWidth)")
    assert len(set(r[0] for r in transfers())) <= 2,transfers()
    assert card_size() == size
    print('After selecting Lunar Lanterns', transfers())
    page.locator('[data-slot="frameArt"]').tap()
    frames = set()
    while True:
        buttons = page.locator('.rp-art-grid button')
        for i in range(buttons.count()):
            button=buttons.nth(i)
            button.evaluate("b=>b.click()")
            expect(button).to_have_attribute('aria-pressed', 'true')
            border=page.locator('.rp-main .rp-art-border')
            frames.add(border.get_attribute('data-art'))
            assert card_size()==size
            assert border.evaluate('el=>Promise.all(Array.from(el.querySelectorAll("img"), i=>i.decode())).then(()=>true)')
        nxt=page.get_by_label('Next decorations')
        if not nxt.is_enabled():
            break
        nxt.evaluate('b=>b.click()')
    print('Frame count', len(frames), 'dimensions',card_size())
    assert len(frames)==71
    page.reload()
    assert page.locator('.rp-main .rp-art-border').get_attribute('data-art') in frames
    nav.first.tap()
    query=page.get_by_label('Cari templat')
    for term in ['@rez','https://halo.rip/rez/', '/rez', 'halo.rip/rez']:
        query.fill(term)
        expect(page.locator('[data-look]')).to_have_count(1)
        expect(page.locator('[data-look]')).to_have_attribute('data-look','rez')
    query.fill('@hs4')
    expect(page.locator('[data-look]')).to_have_count(2)
    query.fill('')
    entries=page.locator('[data-look]').evaluate_all('els=>els.map(el=>el.dataset.look)')
    assert len(set(entries))==52
    page.emulate_media(reduced_motion='reduce')
    for slug in entries:
        page.locator('[data-look="'+slug+'"]').evaluate("b=>b.click()")
        expect(page.locator('.rp-main')).to_be_visible()
        assert page.evaluate('location.pathname.split("/").pop().replace("@","")')==slug
        assert page.locator('.rp-main').evaluate('e=>e.scrollWidth<=e.offsetWidth+10'),slug
        nav.first.evaluate("b=>b.click()")
    print('Template navigation',len(entries))
    assert not errors, errors[:3]
    browser.close()
