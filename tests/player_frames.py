"""Phone controls, frame pairing, animation fallback, and media-clock behaviour."""
import os
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright, expect

origin = os.getenv('RIP_PHONE_ORIGIN', 'http://127.0.0.1:3000').rstrip('/')
standalone = os.getenv('RIP_STANDALONE')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width':390,'height':844}, has_touch=True, is_mobile=True)
    page.set_default_timeout(20000)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)[:160]))
    if standalone:
        page.route(origin+'/Rip-Flow.html', lambda r:r.fulfill(path=Path(standalone),content_type='text/html'))
    page.goto(origin+('/Rip-Flow.html#light-blue' if standalone else '/light-blue'),timeout=65000)
    nav=page.locator('.ph-controls nav button')
    nav.nth(2).tap()
    page.locator('audio').evaluate('el=>el.currentTime>0||new Promise(ok=>el.addEventListener("timeupdate",ok,{once:true}))')
    for label,value in [('Kabur kad', 13), ('Kabur latar', 6), ('Kejelasan garis', 78),
                        ('Jejari sudut', 7), ('Kelegapan kad', 51)]:
        page.get_by_label(label,exact=True).fill(str(value))
    def glass():
        assert page.locator('.rp-main').evaluate("""el=>{
          const style=getComputedStyle(el);
          return style.backdropFilter==='blur(13px)' && style.borderRadius==='7px' &&
            Math.abs(parseFloat(style.getPropertyValue('--rp-opacity'))-.51)<.001 &&
            style.getPropertyValue('--rp-edge-alpha').trim()==='78%' &&
            getComputedStyle(document.querySelector('.rp-wall'),'::after').backdropFilter==='blur(6px)'
        }""")
    glass()
    page.get_by_label('Tutup',exact=True).tap()
    mini=page.locator('.rp-mini-player')
    mini.locator('[aria-label=Pause]').tap()
    assert mini.locator('small').bounding_box()['y']>mini.locator('b').bounding_box()['y']
    captions=[]
    for _ in range(4):
        mini.locator('[aria-label=Seek]').fill('9')
        expect(page.locator('.rp-active')).to_have_count(1)
        expect(page.locator('.rp-caption')).to_have_text(page.locator('.rp-active').inner_text())
        captions.append(page.locator('.rp-active').inner_text())
        mini.locator('[aria-label="Next track"]').tap()
        mini.locator('[aria-label=Pause]').tap()
    assert len(set(captions))==4,captions
    page.locator('.rp-dots [aria-label="Audio player"]').tap()
    page.locator('.rp-lyrics button').nth(2).tap()
    expect(page.locator('.rp-active')).to_contain_text('train')
    assert abs(page.locator('audio').evaluate('el=>el.currentTime')-8)<.1
    page.locator('[data-part=audio] .rp-play').tap()
    page.locator('audio').evaluate('el=>{el.currentTime=el.duration-.2}')
    expect(page.locator('.rp-deck b').first).to_contain_text('Kyoto')
    print('Four tracks, seek, cue tap and next on end passed')
    nav.nth(1).tap()
    page.locator('[data-slot=frameArt]').tap()
    page.get_by_role('button',name='Kawaii Cat',exact=True).tap()
    page.locator('.rp-match').tap()
    border=page.locator('.rp-main .rp-art-border')
    expect(border).to_have_attribute('data-shine','glint')
    assert border.evaluate('e=>e.getAnimations({subtree:true}).length>0')
    avatar=page.locator('.rp-avatar .rp-avatar-art').first
    avatar.evaluate('el=>el.decode()')
    assert avatar.evaluate("e=>e.src.startsWith('data:image/png')||e.src.endsWith('.png')")
    page.locator('.rp-art-info input').uncheck()
    assert border.get_attribute('data-shine') is None
    assert not border.evaluate('e=>e.getAnimations({subtree:true}).length')
    page.reload(timeout=65000)
    page.locator('.rp-enter').tap()
    glass()
    assert border.get_attribute('data-shine') is None
    expect(avatar).to_be_visible()
    page.emulate_media(reduced_motion='reduce')
    expect(page.locator('.rp-avatar .rp-avatar-art:is([src^="data:image/webp"],[src$=".webp"])')).to_have_count(1)
    assert not errors,errors
    print('Glass, avatar, frame toggle, persistence and reduced motion passed')
    browser.close()
