from playwright.sync_api import sync_playwright
from farm_pointer import harvest_plot
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':390,'height':844});page.clock.install();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto('http://localhost:4205/game.html',wait_until='networkidle');page.wait_for_selector('#loading',state='hidden')
 page.evaluate('''async()=>{const {progressStore}=await import('./game/progress/store.js?v=3');const {createStrawberryGarden}=await import('./game/farming/strawberries.js');progressStore.commit('practice-invite',{npc:{id:'milli',dialogue:'first-meeting'},quest:{action:'accept-invitation'}});const g=createStrawberryGarden({store:progressStore});for(const p of g.snapshot().plots){g.act(p.id);g.act(p.id);}}''');page.clock.run_for(21000)
 page.evaluate('''async()=>{const {progressStore}=await import('./game/progress/store.js?v=3');const {createStrawberryGarden}=await import('./game/farming/strawberries.js');const g=createStrawberryGarden({store:progressStore});for(const p of g.snapshot().plots)g.act(p.id);}''')
 before=page.evaluate('localStorage.getItem("popaProgressV1")');assert 'bake-with-bonnie' in before
 page.locator('#garden-tab').click();assert page.locator('.harvest-pick').is_hidden();page.locator('.garden-harvest-practice').click();assert page.locator('.harvest-pick').is_visible();assert 'תרגול' in page.locator('#farm-instruction').inner_text()
 for _ in range(4):
  harvest_plot(page,0);assert page.locator('.harvest-pick').is_visible();assert page.evaluate('localStorage.getItem("popaProgressV1")')==before
 page.screenshot(path='/tmp/popa-harvest-practice.png');page.locator('.garden-harvest-practice').click();assert page.locator('.harvest-pick').is_hidden();assert page.locator('.harvest-filled img').count()==3;assert page.evaluate('localStorage.getItem("popaProgressV1")')==before
 page.locator('.garden-harvest-practice').click();page.keyboard.press('Escape');assert page.locator('.strawberry-garden').get_attribute('data-harvest-practice')=='false'
 page.locator('.garden-harvest-practice').click();page.reload(wait_until='networkidle');page.wait_for_selector('#loading',state='hidden');page.locator('#garden-tab').click();assert page.locator('.harvest-pick').is_hidden();assert page.evaluate('localStorage.getItem("popaProgressV1")')==before
 assert not errors,errors;b.close()
print('PASS completed-save harvest practice, four repeated drops, unchanged inventory/quest/receipts, exit restores real basket, Escape and reload cleanup')
