"""Serve out/ on port 8094, then run this with Python Playwright + Chromium installed."""
from os import getenv
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=getenv("CHROME_BIN") or None)
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    page = ctx.new_page()
    requests, errors = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda request: requests.append(request.url))
    page.goto("http://127.0.0.1:8094/")

    page.get_by_role("button", name="English").click()
    for offline in (False, True):
        if offline:
            page.wait_for_function("!!navigator.serviceWorker.controller")
            ctx.set_offline(True)
            page.reload(wait_until="load")
        page.get_by_role("button", name="Open tour").click()
        page.get_by_role("button", name="Start tour").click()
        simulate = page.get_by_role("button", name="Simulate next stop")
        simulate.wait_for()
        if not offline:
            assert len([url for url in requests if url.split("?")[0].endswith("/en.mp3")]) == 3
            continue
        for _ in range(3):
            simulate.click()
            page.wait_for_function("document.querySelector('audio').src.startsWith('blob:')")
            # Complete the chapter without waiting minutes; each source must be an offline Blob.
            page.evaluate("document.querySelector('audio').dispatchEvent(new Event('ended'))")
        simulate.click()
        expect(page.get_by_role("dialog")).to_be_visible()
        assert not any("/ananuri/" in url and url.split("?")[0].endswith(".mp3") for url in requests)
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    assert not errors, errors
    print("PASS: preload, offline reload, 3 previews, paid modal without a paid-file request, and mobile layout")
