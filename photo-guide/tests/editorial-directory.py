"""Check a published-form feed in both the old flat and new directory renderer."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

feed = json.loads(Path(os.environ["NATIVE_FEED_FIXTURE"]).read_text())
old = Path(os.environ["LEGACY_ASSETS"]).resolve()
new = Path(os.environ.get("DIRECTORY_ASSETS", "preview")).resolve()
assert sum(map(len, feed["directory"].values())) == 30
assert len(feed["directory"]) == 11

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROME_BIN") or None)
    for width in (320, 390):
        page = browser.new_page(viewport={"width":width,"height":850}, offline=True)
        page.add_init_script('window.TourAndroid={guideData:()=>'+json.dumps(json.dumps(feed))+'};')
        page.goto((new / "index.html").as_uri())
        page.locator("#tab-country").click()
        for lang in ("ka", "en", "ru"):
            page.locator("#language").select_option(lang)
            for region, directions in feed["directory"].items():
                page.locator("#regionPicker").select_option(region)
                for d in directions:
                    item=page.locator("#dir-"+region+"-"+d["id"])
                    assert item.locator("summary").first.inner_text()==d["name"][lang]
                    item.locator("summary").first.click()
                    for p, route in enumerate(d["routes"]):
                        assert item.locator(".geo-route-note").nth(p).inner_text()==route["note"][lang]
                    assert item.locator(".geo-info").count()==len(d["cards"])
                    item.locator("summary").first.click()
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth && !live")
        page.locator("#regionPicker").select_option("abkhazia")
        assert page.locator("#country-abkhazia .geo-route").count()==0
        page.close()

    # The same feed shows a usable new short Georgian note in older fixed layouts.
    page=browser.new_page(viewport={"width":320,"height":850},offline=True)
    page.add_init_script('window.TourAndroid={guideData:()=>'+json.dumps(json.dumps(feed))+'};')
    page.goto((old / "index.html").as_uri())
    page.locator("#tab-country").click()
    page.locator("#country-imereti > summary").click()
    page.locator("#country-imereti .catalog-list li").first.locator("summary").click()
    d=feed["directory"]["imereti"][0]
    expect(page.locator("#country-imereti")).to_contain_text(d["routes"][0]["note"]["ka"])
    # Confirm credited, existing photo attachments are still in the feed.
    assert page.evaluate("REG.some(x=>x.credit?.includes('Ermakov')) && REG.some(x=>x.credit?.includes('Vacheraindeli'))")
    assert page.evaluate("document.documentElement.scrollWidth===innerWidth && !live")
    page.close()
    print("PASS: 30 directions × 3 languages at both 320/390 px; offline legacy content; no reference-only route or automatic GPS.")
