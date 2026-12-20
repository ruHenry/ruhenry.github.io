"""Run with python tests/site.py after installing Playwright and Chromium."""

from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import expect, sync_playwright


class StaticHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_site(browser, url):
    context = browser.new_context(locale="zh-CN", color_scheme="light")
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda response: errors.append(response.url) if response.status >= 400 else None)
    page.goto(url)
    page.set_default_timeout(3000)
    visible = page.locator("article:visible")
    expect(visible).to_have_count(8)
    assert page.locator(".art").evaluate("img => img.naturalWidth > 0")
    expect(page.locator("#gying a").first).to_have_attribute("href", "https://www.星际穿越.com/")
    expect(page.locator("#gying .backup")).to_have_attribute("href", "https://www.教父.com/")
    assert page.locator('a[target="_blank"]').evaluate_all(
        "links => links.every(a => a.protocol === 'https:' && a.relList.contains('noopener'))"
    )

    page.keyboard.press("/")
    search = page.locator("#query")
    expect(search).to_be_focused()
    search.fill("ＧＹＩＮＧ 影视")
    expect(visible).to_have_count(1)
    expect(visible).to_have_id("gying")
    search.fill("不存在的网站")
    expect(page.locator("#empty")).to_be_visible()
    page.keyboard.press("Escape")
    expect(visible).to_have_count(8)
    page.click('[data-filter="movie"]')
    expect(visible).to_have_count(4)
    page.click('[data-filter="novel"]')
    expect(page.locator("#qidian")).to_be_visible()
    page.go_back()
    expect(page.locator("#gying")).to_be_visible()
    page.go_forward()
    expect(page.locator("#gying")).to_be_hidden()
    page.click('[data-filter="all"]')

    # Check both old saved IDs and a live update from another tab.
    page.evaluate("localStorage.setItem('rh.favorites','gying,removed')")
    page.reload()
    page.click('[data-filter="star"]')
    expect(visible).to_have_count(1)
    other = context.new_page()
    other.goto(url)
    other.click("#weread button")
    expect(visible).to_have_count(2)
    other.close()
    page.click("#gying button")
    expect(page.locator("#weread button")).to_be_focused()
    page.click("#weread button")
    expect(page.locator("#reset")).to_be_focused()
    page.click("#reset")
    expect(visible).to_have_count(8)
    page.click("#theme")
    page.click('[data-view="list"]')
    page.reload()
    expect(page.locator("html")).to_have_attribute("data-theme", "dark")
    expect(page.locator("#sites")).to_have_class("grid list")

    for view in ("list", "grid"):
        page.click(f'[data-view="{view}"]')
        for width in (320, 360, 375, 390, 430, 510, 511, 600, 680, 681, 768, 850, 851, 1024, 1091, 1280, 1440):
            page.set_viewport_size({"width": width, "height": 900})
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
            overlaps = page.evaluate("""() => {
                const rect = selector => document.querySelector(selector).getBoundingClientRect();
                const b = rect('.backup');
                const range = document.createRange();
                range.selectNodeContents(document.querySelector('#gying p'));
                return [...range.getClientRects()].some(r =>
                    r.right > b.left && r.bottom > b.top && r.left < b.right && r.top < b.bottom
                ) || rect('.art').bottom > rect('.search').top && rect('.art').left < rect('.search').right;
            }""")
            assert not overlaps, (width, view)
    assert not errors, errors
    context.close()

    fallback = browser.new_page(java_script_enabled=False)
    fallback.goto(url)
    expect(fallback.locator("article:visible")).to_have_count(8)
    expect(fallback.locator(".interactive:visible")).to_have_count(0)
    fallback.close()

    private = browser.new_page(color_scheme="dark")
    private.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw Error()}})")
    private.goto(url + "#movie")
    expect(private.locator("html")).to_have_attribute("data-theme", "dark")
    private.click("#gying button")
    expect(private.locator("#toast")).to_contain_text("当前页")
    private.click('[data-filter="star"]')
    expect(private.locator("article:visible")).to_have_count(1)
    private.close()


if __name__ == "__main__":
    root = Path(__file__).resolve().parents[1]
    handler = partial(StaticHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=which("chromium"))
        try:
            check_site(browser, f"http://127.0.0.1:{server.server_port}/")
            print("All site checks passed")
        finally:
            browser.close()
            server.shutdown()
