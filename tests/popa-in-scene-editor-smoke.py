import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':1440,'height':1000},accept_downloads=True,has_touch=True);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto('http://localhost:4205/bakery.html?animationEdit=1',wait_until='networkidle');page.wait_for_selector('body[data-ready=true]');page.wait_for_selector('.scene-motion-panel',state='visible')
 before=page.evaluate('localStorage.getItem("popaProgressV1")')
 page.locator('select[data-sme-action]').select_option('bakery:prep');page.locator('[data-sme-trigger]').click();page.wait_for_timeout(150)
 motion=page.locator('[data-sme-motion] option').evaluate_all('(options)=>options.find(o=>o.value.includes("#whisk")&&o.value.startsWith("native:"))?.value');assert motion
 page.locator('[data-sme-motion]').select_option(motion);page.locator('[data-sme-time]').fill('0.25');page.locator('[data-sme-field=x]').fill('35');page.locator('[data-sme-field=x]').dispatch_event('change')
 page.locator('[data-sme-duration]').fill('0.8');page.locator('[data-sme-duration]').dispatch_event('change');page.locator('[data-sme-save]').click()
 assert page.evaluate('localStorage.getItem("popaProgressV1")')==before
 with page.expect_download() as download:page.locator('[data-sme-export]').click()
 download.value.save_as('/tmp/bakery-in-scene-test.json');data=json.load(open('/tmp/bakery-in-scene-test.json'));assert data['scene']=='bakery';assert any(f['x']==35 for f in data['motions'][motion]['frames'])
 page.locator('[data-sme-reset]').click();assert float(page.locator('[data-sme-duration]').input_value())==.5
 page.locator('[data-sme-undo]').click();assert float(page.locator('[data-sme-duration]').input_value())==.8
 previous=float(page.locator('[data-sme-field=x]').input_value());rect=page.locator('#whisk').bounding_box();page.mouse.move(rect['x']+rect['width']/2,rect['y']+rect['height']/2);page.mouse.down();page.mouse.move(rect['x']+rect['width']/2+12,rect['y']+rect['height']/2+5);page.mouse.up();assert float(page.locator('[data-sme-field=x]').input_value())>previous
 page.locator('[data-sme-undo]').click()
 before_touch=float(page.locator('[data-sme-field=x]').input_value());r=page.locator('#whisk').bounding_box();touch=page.context.new_cdp_session(page);touch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2,'id':1}]});touch.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':r['x']+r['width']/2+10,'y':r['y']+r['height']/2+5,'id':1}]});touch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});assert float(page.locator('[data-sme-field=x]').input_value())>before_touch;page.locator('[data-sme-undo]').click();touch.detach()
 assert page.locator('#stations').is_visible();page.screenshot(path='/tmp/in-scene-bakery.png')
 page.locator('.scene-motion-panel [data-sme-close]').click();assert page.locator('.scene-motion-panel').is_hidden();assert page.evaluate('localStorage.getItem("popaProgressV1")')==before
 page.reload(wait_until='networkidle');page.wait_for_selector('body[data-ready=true]');page.wait_for_selector('.scene-motion-panel',state='visible');page.locator('select[data-sme-action]').select_option('bakery:prep');page.locator('[data-sme-trigger]').click();page.wait_for_timeout(180);page.locator('[data-sme-motion]').select_option(motion);assert float(page.locator('[data-sme-duration]').input_value())==.8
 # Published scene data must work without any local editor draft.
 context=b.new_context();fresh=context.new_page();fresh.route('**/assets/scenes/bakery/animations/in-scene.json',lambda route:route.fulfill(status=200,content_type='application/json',body=json.dumps(data)))
 fresh.goto('http://localhost:4205/bakery.html',wait_until='networkidle');fresh.wait_for_selector('body[data-ready=true]');fresh.wait_for_function('!document.querySelector(".scene-motion-toggle").disabled')
 duration=fresh.evaluate('document.querySelector("#whisk").animate([{rotate:"-15deg"},{rotate:"20deg"},{rotate:"-15deg"}],{duration:500}).effect.getTiming().duration');assert duration==800
 assert fresh.evaluate('localStorage.getItem("popa.scene-motion.bakery.v1")') is None;context.close()
 # Home previews use the real actors and keep all gameplay inventory intact.
 page.goto('http://localhost:4205/game.html?animationEdit=1',wait_until='networkidle');page.wait_for_selector('#loading',state='hidden');page.wait_for_selector('.scene-motion-panel',state='visible');page.locator('select[data-sme-action]').select_option('popa:player:wave');page.locator('[data-sme-trigger]').click();page.wait_for_timeout(200);assert page.locator('#room').is_visible();assert page.locator('[data-sme-motion] option').count()>2;page.screenshot(path='/tmp/in-scene-home.png')
 page.goto('http://localhost:4205/game.html?gardenEditor=1&animationEdit=1',wait_until='networkidle');page.wait_for_selector('#loading',state='hidden');page.wait_for_selector('.scene-motion-panel',state='visible');page.locator('select[data-sme-action]').select_option('garden:harvest');page.locator('[data-sme-trigger]').click();page.wait_for_timeout(200);assert page.locator('.strawberry-garden').is_visible();assert page.locator('[data-sme-motion] option').evaluate_all('(options)=>options.some(o=>o.value.includes("harvest")||o.value.includes("img"))')
 page.set_viewport_size({'width':390,'height':844});page.screenshot(path='/tmp/in-scene-garden.png');r=page.locator('.scene-motion-panel').bounding_box();assert r['x']>=0 and r['x']+r['width']<=390
 assert not errors,errors;b.close()
print('PASS real-scene bakery keyframes/duration/export/reload with no progress, home actor preview, garden harvest preview and mobile panel')
