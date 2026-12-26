"""Run against a local Rip build. Block all requests outside the local origin."""
import os
from shutil import which

from playwright.sync_api import expect, sync_playwright


def check_gallery(browser, origin):
    page = browser.new_page()
    page.set_default_timeout(15000)
    page.route("**/*", lambda request: (
        request.continue_() if request.request.url.startswith(origin + "/") else request.abort()
    ))
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    address = origin + "/dashboard/templates"
    page.goto(address)

    def button(name):
        return page.get_by_role("button", name=name, exact=True)

    def tab(index):
        page.locator(".tg-tabs button").nth(index).click()

    def close():
        page.keyboard.press("Escape")
        expect(page.locator("dialog[open]")).to_have_count(0)

    cards = page.locator(".tg-card")
    expect(cards).to_have_count(51)
    for width, height in [(1440, 1000), (1200, 1704), (768, 1024), (390, 844), (320, 720)]:
        page.set_viewport_size({"width": width, "height": height})
        assert page.evaluate("document.documentElement.scrollWidth") <= width
        if width == 1200:
            first, second = [cards.nth(i).bounding_box() for i in range(2)]
            assert first["y"] == second["y"] and first["x"] < second["x"]

    page.set_viewport_size({"width": 1024, "height": 860})
    button("Favorite Meee 2").click()
    button("Like Meee 2").click()
    page.reload()
    tab(1)
    expect(cards).to_have_count(1)
    expect(button("Like Meee 2")).to_have_attribute("aria-pressed", "true")
    tab(0)
    button("Pro").click()
    assert 0 < cards.count() < 51
    expect(page.locator(".tg-gold")).to_have_count(cards.count())
    button("Free").click()
    expect(page.locator(".tg-gold")).to_have_count(0)
    button("All").click()
    page.locator(".tg-search input").fill("nagi_tatsuki")
    expect(cards).to_have_count(1)
    page.locator(".tg-search input").fill("")
    page.locator(".tg-sort select").select_option("used")
    expect(cards.first.locator("h2")).to_have_text("Cxrse 2")
    page.locator(".tg-sort select").select_option("new")
    button("Audio Meee 2").click()
    expect(button("Audio Meee 2")).to_have_attribute("aria-pressed", "true")
    button("Audio light blue").click()
    expect(button("Audio Meee 2")).to_have_attribute("aria-pressed", "false")
    for name in ["Meee 2", "light blue", "Yen Template", "asad"]:
        button("Preview " + name).click()
        expect(page.locator("dialog[open] .scene-stack")).to_be_visible()
        button("Original").click()
        expect(page.locator(".scene-stack")).to_have_count(0)
        close()

    button("Create Template").click()
    page.locator("dialog input").fill("My look")
    page.locator("dialog form button").click()
    expect(cards).to_have_count(1)
    button("More My look").click()
    button("Share link").click()
    link = page.locator("dialog input").input_value()
    payload = page.evaluate("url => JSON.parse(decodeURIComponent(new URL(url).hash.slice(1)))", link)
    assert set(payload) == {"name", "style"}
    assert not set(payload["style"]).intersection({"handle", "links", "customCss", "avatarUrl", "audioUrl", "ownerId"})
    page.goto(origin)
    page.goto(link)
    expect(page.locator("dialog[open] .profile-stage")).to_be_visible()
    close()
    tab(3)
    button("More My look").click()
    button("Delete").click()
    button("Confirm delete").click()
    expect(cards).to_have_count(0)
    tab(0)
    button("More light blue").click()
    button("Remix").click()
    page.locator("dialog form button").click()
    expect(cards).to_have_count(1)
    button("Use Template").click()
    expect(page.locator(".studio-preview-pane .scene-stack")).to_be_visible()
    page.go_back()
    tab(2)
    expect(cards).to_have_count(1)
    page.set_viewport_size({"width": 390, "height": 844})
    tab(0)
    button("Preview light blue").click()
    assert page.locator("dialog").evaluate("e => e.scrollWidth <= e.clientWidth")
    close()
    button("Dashboard menu").click()
    page.locator("dialog").get_by_text("Bahasa Melayu").click()
    expect(page.locator(".tg-header h1")).to_have_text("Templat")
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=which("chromium"))
        check_gallery(browser, os.getenv("RIP_ORIGIN", "http://127.0.0.1:8080").rstrip("/"))
        browser.close()
        print("Gallery smoke checks passed")
