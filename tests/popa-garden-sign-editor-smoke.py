import json
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':1600,'height':900},accept_downloads=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 # Accept the garden invitation through the same store action as the game.
 page.goto('http://localhost:4205/game.html',wait_until='networkidle');page.wait_for_selector('#loading',state='hidden');page.evaluate('''async()=>{const {progressStore}=await import('./game/progress/store.js?v=3');progressStore.commit('editor-invite',{npc:{id:'milli',dialogue:'first-meeting'},quest:{action:'accept-invitation'}});}''');page.locator('#garden-tab').click();page.wait_for_function('!document.querySelector(".garden-edit-toggle").disabled')
 progress=page.evaluate('Object.fromEntries(Object.entries(localStorage).filter(([k])=>k!=="popa.garden-signs.v1"))')
 page.locator('.garden-edit-toggle').click();assert page.locator('.garden-sign-editor').is_visible();page.locator('[data-item]').select_option('home')
 page.locator('[data-field=width]').fill('52');page.locator('[data-field=x]').fill('24')
 page.locator('[data-state]').select_option('open');page.locator('[data-field=x]').fill('28');page.locator('[data-field=skew]').fill('-10')
 page.locator('[data-state]').select_option('closed');assert page.locator('[data-field=x]').input_value()=='24'
 sign=page.locator('.garden-door-sign');r=sign.bounding_box();parent=page.locator('#farm-home').bounding_box();page.mouse.move(r['x']+r['width']/2,r['y']+r['height']/2);page.mouse.down();page.mouse.move(r['x']+r['width']/2+10,r['y']+r['height']/2+8);page.mouse.up()
 assert float(page.locator('[data-field=x]').input_value())>24;assert page.locator('#farm-home').get_attribute('data-leaving')!='true'
 page.locator('[data-item]').select_option('kitchen');assert page.locator('#farm-kitchen').is_visible();page.locator('[data-field=width]').fill('35')
 page.locator('[data-item]').select_option('home');page.locator('[data-preview]').click();assert page.locator('.strawberry-garden').get_attribute('data-sign-preview')=='animate';page.locator('[data-preview]').click()
 handle=page.locator('[data-move]');before=page.locator('.garden-sign-editor').bounding_box();handle.focus();page.keyboard.press('ArrowRight');after=page.locator('.garden-sign-editor').bounding_box();assert after['x']>before['x']
 page.locator('[data-item]').select_option('door');page.locator('[data-field=width]').fill('110');page.locator('[data-field=height]').fill('108');page.locator('[data-field=rotation]').fill('2');assert page.locator('.garden-door-placement').evaluate('(e)=>Math.abs(e.offsetWidth/e.closest("button").offsetWidth-1.1)<.02')
 r=page.locator('.garden-door-placement').bounding_box();page.mouse.move(r['x']+r['width']*.4,r['y']+r['height']*.8);page.mouse.down();page.mouse.move(r['x']+r['width']*.4-8,r['y']+r['height']*.8+6);page.mouse.up();assert float(page.locator('[data-field=x]').input_value())<0
 page.locator('[data-state]').select_option('open');page.locator('[data-field=width]').fill('105');page.locator('[data-field=x]').fill('3');assert page.locator('.garden-door-placement').evaluate('(e)=>Math.abs(e.offsetWidth/e.closest("button").offsetWidth-1.05)<.02');page.locator('[data-state]').select_option('closed');assert page.locator('[data-field=width]').input_value()=='110'
 page.locator('[data-item]').select_option('home')
 with page.expect_download() as download:page.locator('[data-export]').click()
 assert download.value.suggested_filename=='signs.json';download.value.save_as('/tmp/popa-garden-signs-test.json');saved=json.load(open('/tmp/popa-garden-signs-test.json'));assert saved['home']['open']['x']==28 and saved['kitchen']['width']==35;assert saved['door']['closed']['height']==108 and saved['door']['open']['width']==105
 page.locator('[data-reset]').click();assert float(page.locator('[data-field=width]').input_value())==json.load(open('assets/scenes/garden/layout/signs.json'))['home']['closed']['width'];page.locator('[data-import]').set_input_files('/tmp/popa-garden-signs-test.json');page.wait_for_function('document.querySelector("[data-field=width]").value==="52"')
 page.locator('[data-save]').click();page.keyboard.press('Escape');assert page.locator('.garden-sign-editor').is_hidden()
 assert page.evaluate('Object.fromEntries(Object.entries(localStorage).filter(([k])=>k!=="popa.garden-signs.v1"))')==progress
 page.reload(wait_until='networkidle');page.wait_for_selector('#loading',state='hidden');page.locator('#garden-tab').click();page.wait_for_function('!document.querySelector(".garden-edit-toggle").disabled');page.locator('.garden-edit-toggle').click();assert page.locator('[data-field=width]').input_value()=='110';page.locator('[data-item]').select_option('home');assert page.locator('[data-field=width]').input_value()=='52'
 # Invalid imports never replace the valid layout.
 page.locator('[data-import]').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'{"scene":"home"}' });page.wait_for_function('document.querySelector("[data-status]").textContent.includes("נדרש קובץ")');assert page.locator('[data-field=width]').input_value()=='52'
 for width,height in [(390,844),(844,390)]:
  page.set_viewport_size({'width':width,'height':height});r=page.locator('.garden-sign-editor').bounding_box();assert r['x']>=0 and r['x']+r['width']<=width+1 and r['y']>=0 and r['y']+r['height']<=height
 page.screenshot(path='/tmp/garden-sign-editor.png');page.locator('[data-done]').click();page.locator('.garden-door-sign').click();page.wait_for_selector('#room',state='visible');assert not errors,errors
 b.close()
print('PASS independent door states, sign dragging, blocked exits during editing, preview, movable panel, export/import validation, local reload persistence, mobile bounds and unchanged game progress')
