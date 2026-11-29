from playwright.sync_api import sync_playwright
from farm_pointer import focus_plot
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':1850,'height':987});page.clock.install();errors=[];failed=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',lambda r:failed.append(r.url) if r.status>=400 else None)
 page.goto('http://localhost:4205/game.html',wait_until='networkidle');page.wait_for_selector('#loading',state='hidden');page.evaluate('''async()=>{const {progressStore}=await import('./game/progress/store.js?v=3');progressStore.commit('art-invite',{npc:{id:'milli',dialogue:'first-meeting'},quest:{action:'accept-invitation'}});}''');page.locator('#garden-tab').click()
 assert page.locator('.garden-guide').is_visible();assert page.locator('#farm-guide-art').evaluate('(e)=>e.complete&&e.naturalWidth===1983');assert page.locator('#farm-instruction').inner_text()
 assert page.locator('#farm-home .garden-door-sign').inner_text()=='חזרה לבית'
 assert page.locator('#farm-kitchen').evaluate('(e)=>getComputedStyle(e).backgroundColor')=='rgba(0, 0, 0, 0)'
 # Even different saved open-state dimensions must not activate on hover/focus.
 page.locator('#farm-home').evaluate("e=>e.style.setProperty('--door-open-width','130')")
 selectors=['.garden-door-placement','.garden-door-sign','.garden-gate-sign']
 before=[page.locator(selector).evaluate('(e)=>{const s=getComputedStyle(e);return [s.left,s.top,s.width,s.height,s.transform]}') for selector in selectors]
 page.locator('#farm-home').hover();page.clock.run_for(800)
 assert page.locator('.garden-door-leaf').evaluate('(e)=>getComputedStyle(e).animationName')=='none'
 assert float(page.locator('.garden-door-open').evaluate('(e)=>getComputedStyle(e).opacity'))==0
 after=[page.locator(selector).evaluate('(e)=>{const s=getComputedStyle(e);return [s.left,s.top,s.width,s.height,s.transform]}') for selector in selectors]
 assert before==after,(before,after)
 page.locator('#farm-home').focus();page.clock.run_for(800)
 assert before==[page.locator(selector).evaluate('(e)=>{const s=getComputedStyle(e);return [s.left,s.top,s.width,s.height,s.transform]}') for selector in selectors]
 assert page.locator('.garden-door-sign').evaluate('(e)=>e.offsetWidth/e.closest("button").offsetWidth')<.7
 assert page.locator('#farm-home').get_attribute('title') is None
 page.locator('#farm-home').screenshot(path='/tmp/garden-door-hover.png')
 page.locator('.farm-plot').first.click();target=page.locator('#farm-water-target').bounding_box();tool=page.locator('#farm-watering-can').bounding_box();page.mouse.move(tool['x']+65,tool['y']+45);page.mouse.down();page.mouse.move(target['x']+target['width']/2-81,target['y']-112);page.clock.run_for(500)
 assert page.locator('.water-stream').is_visible();assert page.locator('.water-stream').get_attribute('src').endswith('effects/water/images/stream.png');assert page.locator('.water-splash').is_visible();assert page.locator('.wet-soil').get_attribute('src').endswith('puddle.png')
 page.screenshot(path='/tmp/garden-new-art-pour.png');page.mouse.up();assert page.locator('.water-stream').is_hidden()
 for width,height in [(390,844),(844,390)]:
  page.set_viewport_size({'width':width,'height':height});page.evaluate('window.dispatchEvent(new Event("resize"))');r=page.locator('.garden-guide').bounding_box();assert r['x']>=0 and r['x']+r['width']<=width+1
  focus_plot(page,2);assert page.locator('#farm-home').is_visible();sign=page.locator('.garden-door-sign').bounding_box();assert sign['x']>=0 and sign['x']+sign['width']<=width+1;page.screenshot(path=f'/tmp/garden-door-{width}.png')
 page.locator('.garden-door-sign').click();assert page.locator('#farm-home').get_attribute('data-leaving')=='true';page.clock.run_for(400);assert page.locator('#room').is_visible();assert not errors,errors;assert not failed,failed;b.close()
print('PASS uploaded guide/door/sign, stable hover/focus geometry, timed exit, clear kitchen hotspot, new stream/splash/puddle and mobile layout')
