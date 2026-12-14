import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROME_BIN'), args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':390,'height':844})
    faults=[]
    page.on('pageerror',lambda err:faults.append(str(err)))
    page.goto('http://127.0.0.1:8091',wait_until='networkidle')
    assert page.locator('#route .stop').count()==11
    assert page.locator('#title').inner_text()=='Tbilisi to Kazbegi'
    assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
    page.locator('#demo').click()
    assert page.locator('#play').inner_text()=='Pause'
    with page.expect_response(lambda r:r.url.endswith('/audio/mtskheta.mp3') and r.status in (200,206)):
        page.locator('#next').click()
    assert page.locator('#storyName').inner_text()=='Mtskheta'
    page.locator('#play').click()
    assert page.locator('#play').inner_text()=='Resume'
    page.locator('#end').click()
    page.locator('#language').select_option('ka')
    assert page.locator('#storyName').inner_text()=='მცხეთა'
    page.locator('#language').select_option('ru')
    assert page.locator('#storyName').inner_text()=='Мцхета'
    page.locator('#start').click()
    assert 'Android' in page.locator('#status').inner_text()
    assert not faults, faults
    print('Browser smoke passed: 390px, 11 stops, English playback, Mtskheta, pause, 3 UI languages and Android-only GPS.')
