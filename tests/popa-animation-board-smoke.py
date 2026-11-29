import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':1440,'height':1000});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto('http://localhost:4205/animation-board.html',wait_until='networkidle');page.wait_for_selector('.animation-card');assert page.locator('.animation-card').count()>=5
 page.locator('#search').fill('דלת הגינה');assert page.locator('.animation-card:visible').count()==1;assert 'assets/scenes/garden/layout/signs.json' in page.locator('.animation-card:visible').inner_text()
 defaults=json.load(open('assets/scenes/garden/layout/signs.json'));old=json.loads(json.dumps(defaults));old['door']['closed']['x']=99
 page.evaluate('(data)=>localStorage.setItem("popa.garden-signs.v1",JSON.stringify(data))',old)
 page.locator('.animation-card:visible').get_by_text('פתיחת לוח העריכה',exact=True).click();page.wait_for_selector('.garden-sign-editor',state='visible');assert page.locator('#garden-tab').get_attribute('aria-selected')=='true';assert float(page.locator('[data-field=x]').input_value())==-16.6;assert float(page.locator('[data-field=width]').input_value())==120.3
 assert page.evaluate('JSON.parse(localStorage.getItem("popa.garden-signs.v1.previous")).door.closed.x')==99
 page.locator('[data-restore]').click();assert float(page.locator('[data-field=x]').input_value())==99
 page.locator('[data-reset]').click();assert float(page.locator('[data-field=x]').input_value())==-16.6
 page.locator('[data-save]').click();assert page.evaluate('JSON.parse(localStorage.getItem("popa.garden-signs.v1")).layout.door.closed.x')==-16.6
 assert not errors,errors
 page.goto('http://localhost:4205/animation-board.html',wait_until='networkidle');page.set_viewport_size({'width':390,'height':844});page.wait_for_selector('.animation-card');assert page.evaluate('document.documentElement.scrollWidth')<=390
 b.close()
print('PASS animation board discovery, paths/search/mobile, direct editor without quest, published user geometry, old-draft backup and restore')
