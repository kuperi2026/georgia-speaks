"""Run with the original and revised export directories; the revised Mtskheta English MP3 must differ in duration."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from os import getenv
from pathlib import Path
from sys import argv
from time import monotonic, sleep
from threading import Thread
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright

old, new = (Path(p).resolve() for p in argv[1:3])
root = old

class Site(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(root), **kwargs)
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()
    def log_message(self, format, *args):
        pass

with ThreadingHTTPServer(("127.0.0.1", 0), Site) as server, sync_playwright() as pw:
    Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=getenv("CHROME_BIN") or None)
    ctx = browser.new_context()
    url = f"http://127.0.0.1:{server.server_port}"
    page = ctx.new_page()
    audio = []
    page.on("request", lambda req: audio.append(urlparse(req.url)) if urlparse(req.url).path.endswith(".mp3") else None)
    page.goto(url)
    page.get_by_role("button", name="English").click()
    page.wait_for_function("!!navigator.serviceWorker.controller")

    def duration():
        page.get_by_role("button", name="Open tour").click()
        page.get_by_role("button", name="Start tour").click()
        simulate = page.get_by_role("button", name="Simulate next stop")
        simulate.click()
        page.wait_for_function("document.querySelector('audio').src.startsWith('blob:')")
        first = page.locator("audio").get_attribute("src")
        page.evaluate("document.querySelector('audio').dispatchEvent(new Event('ended'))")
        simulate.click()
        expect(page.get_by_text("Where Two Rivers Meet").first).to_be_visible()
        page.wait_for_function("""first => {
            const audio = document.querySelector('audio')
            return audio.currentSrc.startsWith('blob:') && audio.currentSrc !== first && audio.readyState >= 2
        }""", arg=first)
        return page.evaluate("document.querySelector('audio').duration")

    before = duration()
    assert len(audio) == 3, audio
    old_mtskheta = next(r for r in audio if r.path == "/demo/mtskheta/en.mp3")
    audio.clear()
    ctx.set_offline(True)
    page.reload()
    assert abs(duration() - before) < .1 and not audio, audio
    ctx.set_offline(False)

    root = new
    page.reload()
    updated = duration()
    assert abs(updated - before) > 1, (before, updated)
    assert len(audio) == 1 and audio[0].path == old_mtskheta.path and audio[0].query != old_mtskheta.query, audio
    page.evaluate("navigator.serviceWorker.ready.then(r => r.update())")
    deadline = monotonic() + 15
    shell_is_current = """async () => {
        const script = await (await fetch('/sw.js', {cache:'reload'})).text()
        const name = /const shell='([^']+)'/.exec(script)[1]
        const active = navigator.serviceWorker.controller
        if (!active) return false
        const message = new MessageChannel()
        return await new Promise(resolve => {
            const done = match => { message.port1.close(); resolve(match) }
            message.port1.onmessage = event => done(event.data === name)
            active.postMessage('gs-shell-version', [message.port2])
            setTimeout(() => done(false), 500)
        })
    }"""
    while not page.evaluate(shell_is_current):
        assert monotonic() < deadline, "Updated offline worker did not take control"
        sleep(.2)
    audio.clear()
    ctx.set_offline(True)
    page.reload()
    after_offline = duration()
    assert abs(after_offline - updated) < .1 and not audio, (before, updated, after_offline, audio)
    print(f"PASS: {before:.1f}s before, {updated:.1f}s after; only revised MP3 requested, offline playback in both builds")
