"""Verify playback continuity, deliberate pause, synced captions, and the silent gallery clip."""
import os
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright, expect

origin = os.getenv('RIP_PHONE_ORIGIN', 'http://127.0.0.1:3000').rstrip('/')
offline = os.getenv('RIP_STANDALONE')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page(viewport={'width':390,'height':844}, is_mobile=True, has_touch=True)
    page.set_default_timeout(30000)
    errors = []
    page.on('pageerror', lambda e:errors.append(str(e)[:140]))
    if offline:
        page.route(origin+'/Rip-Studio.html', lambda r:r.fulfill(path=Path(offline), content_type='text/html'))
    page.goto(origin+('/Rip-Studio.html' if offline else '/meee-2'), timeout=65000)
    assert page.locator('audio').evaluate('el=>el.paused')
    page.locator('.rp-enter').tap()
    def check_audio():
        page.locator('audio').evaluate("""el=>new Promise((ok,no)=>{
          if(el.currentTime>0&&!el.paused)return ok(true);
          el.addEventListener("playing",()=>ok(true),{once:true});
          el.addEventListener("timeupdate",()=>{if(!el.paused)ok(true)},{once:true});
          setTimeout(()=>no(new Error("no playback")),10000)
        })""")
    check_audio()
    page.locator('.rp-volume input').evaluate("""e=>{
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,.19);
      e.dispatchEvent(new Event('input',{bubbles:true}))
    }""")
    for _ in range(2):
        page.locator('.rp-volume button').tap()
    page.locator('.ph-head button').last.tap()
    check_audio()
    assert abs(page.locator('audio').evaluate('e=>e.volume')-.19)<.001
    page.locator('.rp-first [aria-label=Pause]').tap()
    page.locator('.rp-first [aria-label=Seek]').fill('9')
    expect(page.locator('.rp-caption')).to_contain_text('train')
    page.locator('.ph-head button').last.tap()
    assert page.locator('audio').evaluate('e=>e.paused')
    page.locator('.ph-controls nav button').first.tap()
    page.locator('[data-look=fe4r]').tap()
    page.locator('.rp-dots [aria-label="Audio player"]').tap()
    page.locator('[data-part=audio] .rp-play').tap()
    check_audio()
    page.locator('.rp-dots [aria-label=Gallery]').tap()
    video=page.locator('.rp-cat video')
    expect(video).to_be_visible()
    video.evaluate("""el=>el.readyState>=2?true:new Promise((ok,no)=>{
      el.onloadeddata=()=>ok(true);setTimeout(()=>no(new Error('no gallery video')),8000)
    })""")
    assert video.evaluate('e=>e.muted&&e.videoWidth>0')
    assert not errors,errors
    print('Passed media controls, local clip and lyrics', 'standalone' if offline else 'server')
    browser.close()
