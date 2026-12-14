"""Run against the locally served preview directory on port 8092."""
import os
import re
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("CHROME_BIN"),args=["--no-sandbox"])
    page=browser.new_page(viewport={"width":390,"height":844})
    faults=[]
    page.on("pageerror",lambda err:faults.append(str(err)))
    page.goto("http://127.0.0.1:8092",wait_until="networkidle")
    assert page.locator("#route .stop").count()==11
    assert page.locator("#kazbegi-catalog li").count()==59
    assert page.locator("#country-catalog details").count()==12
    assert page.locator("#country-catalog li").count()==46
    assert page.locator("#country-abkhazia li").count()==0
    assert page.evaluate("document.documentElement.scrollWidth===innerWidth")
    for lang, pause, resume, folder, city in [
        ("en","Pause","Resume","","Mtskheta"),
        ("ka","პაუზა","გაგრძელება","ka/","მცხეთა"),
        ("ru","Пауза","Продолжить","ru/","Мцхета"),
    ]:
        page.locator("#language").select_option(lang)
        with page.expect_response(lambda r:r.url.endswith(f"/audio/{folder}tbilisi.mp3") and r.status in (200,206)):
            page.locator("#demo").click()
        with page.expect_response(lambda r:r.url.endswith(f"/audio/{folder}mtskheta.mp3") and r.status in (200,206)):
            page.locator("#next").click()
        expect(page.locator("#storyName")).to_have_text(city)
        expect(page.locator("#play")).to_have_text(pause)
        page.locator("#play").click()
        expect(page.locator("#play")).to_have_text(resume)
        page.locator("#end").click()
        page.locator("#tab-country").click()
        page.locator("#country-kakheti summary").click()
        expect(page.locator("#country-kakheti a").first).to_have_attribute("href",re.compile(r"https://www\.google\.com/maps/search/"))
        page.locator("#tab-kazbegi").click()
    assert not faults, faults
    print("Passed: multilingual MP3 playback requests and pause, 59 Kazbegi entries, 12 regional sections/46 places, map links and 390px layout")
