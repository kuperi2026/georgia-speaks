"""Dependency: Python Playwright and Chromium. Optional CHROME_BIN or GUIDE_URL."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
url = os.getenv("GUIDE_URL") or (root / "preview" / "index.html").as_uri()

def open_guide(browser, width=390):
    page=browser.new_page(viewport={"width":width,"height":844})
    page.add_init_script("""window.watches=0;window.clears=0;
      navigator.geolocation.watchPosition=(ok)=>{window.watches++;window.fixtureFix=ok;return 42};
      navigator.geolocation.clearWatch=()=>window.clears++;
      window.sendFix=(xy,accuracy)=>window.fixtureFix({coords:{latitude:xy[0],longitude:xy[1],accuracy},timestamp:Date.now()});""")
    page.goto(url)
    return page

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROME_BIN") or None)
    for width in [320,390,1280]:
        page=open_guide(browser,width)
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        expect(page.locator("#mapPane")).to_be_visible()
        expect(page.locator("#canvas")).to_be_in_viewport()
        assert page.evaluate("watches") == 0
        page.locator("#language").select_option("en")
        expect(page.locator("#status")).to_contain_text("GPS off")
        page.locator("#goList").click()
        expect(page.locator("#stopPane")).to_be_visible()
        expect(page.locator("#mapPane")).to_be_hidden()
        page.locator("#query").fill("Jvari Monastery")
        page.locator("#places button").filter(has_text="Jvari Monastery").first.click()
        expect(page.locator("#mapPane")).to_be_visible()
        expect(page.locator("#pin h3")).to_contain_text("Jvari")
        page.locator("#tab-country").click()
        expect(page.locator("#country-catalog")).to_be_visible()
        expect(page.locator("#country-kakheti")).to_be_visible()
        page.locator("#goMap").click()
        page.locator("#gps").click()
        page.evaluate("sendFix(atRoad(5100),10)")
        expect(page.locator("#roadLive")).to_contain_text("To Gergeti")
        page.locator("#goList").click()
        page.locator("#storyOpen").click()
        page.locator("#next").click()
        assert page.evaluate("clears") == 0
        page.locator("#goMap").click()
        page.evaluate("sendFix([41.761,44.99],10)")
        expect(page.locator("#roadLive")).to_contain_text("Off route")
        page.locator("#gps").click()
        assert page.evaluate("clears") == 1
        page.close()
    print("PASS: 320/390/1280 layouts, tabs, search and Jvari map pin, no automatic GPS, browsing without stopping GPS, distance and off-route state.")
