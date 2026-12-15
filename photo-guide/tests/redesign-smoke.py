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
        page.context.set_offline(True)
        page.locator("#mapHelp").click()
        expect(page.locator(".map-credits")).to_contain_text("https://www.openstreetmap.org/copyright")
        expect(page.locator(".map-credits")).to_contain_text("https://opendatacommons.org/licenses/odbl/1-0/")
        assert page.locator(".map-credits code").count() == 5
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth && watches === 0")
        page.locator("#language").select_option("en")
        expect(page.locator("#mapDataTitle")).to_have_text("Map data and license")
        page.locator("#mapHelp").click()
        page.context.set_offline(False)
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
        page.locator("#regionPicker").select_option("kakheti")
        assert page.locator("#country-kakheti").evaluate("(d)=>d.open")
        expect(page.locator("#country-tbilisi")).to_be_hidden()
        page.locator("#regionPicker").select_option("")
        expect(page.locator("#country-tbilisi")).to_be_visible()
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
    page=open_guide(browser)
    page.locator("#language").select_option("en")
    page.evaluate("""window.replayFix=(offset,t,accuracy=10)=>{
      const [x,y]=atRoad(marks[5]-2000+offset);
      window.nativeState(-1,true,false,false,'tracking',x,y,true,accuracy,t);
    }""")
    page.evaluate("replayFix(0,1000);replayFix(25,2000);replayFix(50,3000);replayFix(75,4000);replayFix(100,5000)")
    expect(page.locator("#roadLive")).to_contain_text("To Gergeti")
    page.evaluate("replayFix(75,6000);replayFix(50,7000);replayFix(25,7000)")
    expect(page.locator("#roadLive")).to_contain_text("To Gergeti")
    page.evaluate("replayFix(25,8000)")
    expect(page.locator("#roadLive")).to_have_text("Traveling opposite the selected route")
    assert page.evaluate("loc!==null && displayM!==null")
    page.locator("#goList").click()
    expect(page.locator("#stopPane")).to_be_visible()
    page.locator("#goMap").click()
    expect(page.locator("#roadLive")).not_to_contain_text("min")
    page.locator("#language").select_option("ka")
    expect(page.locator("#roadLive")).to_contain_text("საპირისპირო")
    page.locator("#language").select_option("en")
    page.evaluate("replayFix(50,9000);replayFix(75,10000);replayFix(100,11000)")
    expect(page.locator("#roadLive")).to_contain_text("To Gergeti")
    page.close()
    page=open_guide(browser,320)
    page.locator("#language").select_option("en")
    expect(page.locator("#roadStory")).to_be_hidden()
    page.locator("#gps").click()
    page.evaluate("sendFix(atRoad(marks[1]-2500),10)")
    expect(page.locator("#roadStoryTitle")).to_contain_text("Mtskheta")
    expect(page.locator("#roadStoryState")).to_contain_text("Ahead")
    page.evaluate("travelAt=0; sendFix(atRoad(marks[1]-300),10)")
    expect(page.locator("#roadStoryState")).to_have_text("Approaching")
    page.evaluate("travelAt=0; sendFix(atRoad(marks[1]),10)")
    expect(page.locator("#roadStoryState")).to_have_text("At this landmark")
    expect(page.locator("#roadStoryIntro")).not_to_be_empty()
    assert page.evaluate("document.documentElement.scrollWidth===innerWidth")
    page.locator("#roadStoryOpen").click()
    expect(page.locator("#stopPane")).to_be_visible()
    expect(page.locator("#place")).to_contain_text("Mtskheta")
    assert page.locator("#full").evaluate("(d)=>d.open")
    assert page.evaluate("watches===1 && clears===0")
    page.locator("#goMap").click()
    page.evaluate("sendFix([41.761,44.99],10)")
    expect(page.locator("#roadStory")).to_be_hidden()
    page.close()
    print("PASS: optional GPS shows the right silent preview on approach and arrival, opens its full text, and safely clears off-route.")
    print("PASS: Android bridge replay suppresses ETA after a U-turn, preserves the map and browsing, recovers on northbound travel.")
    print("PASS: 320/390/1280 layouts, tabs, search and Jvari map pin, no automatic GPS, browsing without stopping GPS, distance and off-route state.")
