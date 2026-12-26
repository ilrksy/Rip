"""Exercise a local build with the Firestore emulator. No calls to outside services."""
from pathlib import Path
import json
import os
from shutil import which
from playwright.sync_api import sync_playwright, expect

origin = os.environ.get("RIP_ORIGIN", "http://127.0.0.1:8091").rstrip("/")


def verify(browser):
    page = browser.new_page(viewport={"width": 390, "height": 844})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(12000)
    page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(origin+"/") else r.abort())
    page.goto(origin + "/rez")
    gate = page.locator(".rp-enter")
    expect(gate).to_be_visible()
    assert page.locator("audio").evaluate("e=>e.paused")
    page.keyboard.press("Tab")
    assert not page.evaluate("document.activeElement.closest('.rp-ui') !== null")
    gate.click()
    page.wait_for_function("document.querySelector('audio').currentTime>0")
    page.locator("[aria-label='Audio controls']").click()
    page.locator(".rp-first [aria-label=Pause]").click()
    assert page.locator("audio").evaluate("e=>e.paused")
    page.locator(".rp-first [aria-label=Seek]").fill('9')
    expect(page.locator('.rp-active')).to_contain_text("train")
    page.locator(".rp-first [aria-label='Next track']").click()
    expect(page.locator(".rp-active")).to_have_count(0)
    page.locator(".rp-dots [aria-label=Anime]").click()
    page.locator("[aria-label=Anime] [aria-label='Next page']").click()
    expect(page.locator("[aria-label=Anime] .rp-posters")).to_contain_text("Tidal Moon")
    page.locator(".rp-comment").click()
    expect(page.locator("dialog[open]")).to_be_visible()
    page.keyboard.press("Escape")
    expect(page.locator("dialog[open]")).to_have_count(0)
    for handle in ["rez","kev","kuro","777","fe4r"]:
        if handle != "rez":
            page.goto(origin+"/"+handle)
            gate.click()
        for w,h in [(320,720),(390,844),(800,1000),(1280,850)]:
            page.set_viewport_size({"width":w,"height":h})
            assert page.evaluate("document.documentElement.scrollWidth") <= w
            box=page.locator(".rp-scroll")
            assert box.evaluate("e=>e.scrollWidth===e.clientWidth"), (handle,w)
    page.emulate_media(reduced_motion="reduce")
    expect(page.locator(".rp-story canvas")).to_have_count(0)
    page.set_viewport_size({"width":390,"height":844})
    page.goto(origin+"/studio")
    tabs=page.locator('.studio-tab')
    tabs.nth(1).click()
    page.locator(".builder-toggle input").first.check()
    page.locator("[aria-label='Show Anime']").click()
    page.locator("[aria-label='Move up Anime']").click()
    expect(page.locator('.builder-row.on b').nth(3)).to_have_text('Anime')
    tabs.nth(2).click()
    page.locator('.builder-grid button').nth(1).click()
    page.locator('[aria-label="Frame 1"]').click()
    expect(page.locator('.rp-story')).to_have_attribute('data-skin','rose')
    tabs.nth(3).click()
    fav=page.get_by_label("Manual favorites")
    fav.fill("One | Two")
    page.get_by_label('Spotify · Apple Music · YouTube · SoundCloud').fill('https://open.spotify.com/playlist/example')
    expect(fav).to_have_value("One | Two")
    page.get_by_label('TMDB list ID').fill('54321')
    tabs.last.click()
    with page.expect_download() as download:
        page.get_by_role("button",name="Eksport tema JSON").or_(page.get_by_role("button",name="Export theme JSON")).click()
    raw=Path(download.value.path()).read_text()
    assert not set(json.loads(raw)).intersection({'ownerId','story','handle','links','audioUrl','tmdbToken'})
    assert '54321' not in raw
    assert page.request.post(origin+'/api/profiles/rez/comments',data={'message':'example'}).status == 401
    assert page.request.post(origin+'/api/trial').status == 401
    assert page.request.get(origin+'/api/media/movies?q=bad-id').status == 400
    assert not errors,errors
    page.close()

if __name__ == "__main__":
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which("chromium"))
        verify(browser)
        browser.close()
        print("Profile and Studio checks passed")
