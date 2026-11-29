from playwright.sync_api import sync_playwright
from farm_pointer import harvest_plot
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);errors=[]
 def setup(width=1440,height=1000):
  context=b.new_context(viewport={'width':width,'height':height},has_touch=True);page=context.new_page();page.clock.install();page.on('pageerror',lambda e:errors.append(str(e)));page.goto('http://localhost:4205/game.html',wait_until='networkidle');page.wait_for_selector('#loading',state='hidden')
  page.evaluate('''async()=>{const {progressStore}=await import('./game/progress/store.js?v=3');const {createStrawberryGarden}=await import('./game/farming/strawberries.js');progressStore.commit('harvest-invite',{npc:{id:'milli',dialogue:'first-meeting'},quest:{action:'accept-invitation'}});const g=createStrawberryGarden({store:progressStore});g.act('first-cake-1');g.act('first-cake-1');}''');page.locator('#garden-tab').click();page.clock.run_for(21000);return context,page
 def count(page):return page.evaluate('JSON.parse(localStorage.getItem("popaProgressV1")).inventory.strawberry||0')
 context,page=setup();assert page.locator('.harvest-pick').is_visible();assert 'גררי' in page.locator('#farm-instruction').inner_text()
 # A click or releasing outside never collects a fruit.
 page.locator('.harvest-pick').click();page.clock.run_for(400);assert count(page)==0
 r=page.locator('.harvest-pick').bounding_box();page.mouse.move(r['x']+r['width']/2,r['y']+r['height']/2);page.mouse.down();page.mouse.move(700,700);page.mouse.up();page.clock.run_for(400);assert count(page)==0;assert page.locator('.harvest-pick').is_visible()
 # A valid drop commits exactly once and lands behind the illustrated front.
 harvest_plot(page,0);assert count(page)==1;assert page.locator('.harvest-filled img').count()==1;assert page.locator('.harvest-pick').is_hidden();page.locator('.harvest-basket').click();assert count(page)==1
 page.screenshot(path='/tmp/popa-harvest-basket.png');page.reload(wait_until='networkidle');page.wait_for_selector('#loading',state='hidden');page.locator('#garden-tab').click();assert count(page)==1;assert page.locator('.harvest-filled img').count()==1;context.close()
 # Accessible pickup and basket placement without pointer precision.
 context,page=setup();page.locator('.harvest-pick').focus();page.keyboard.press('Enter');page.locator('.harvest-basket').focus();page.keyboard.press('Enter');page.clock.run_for(400);assert count(page)==1;context.close()
 # Touch dragging in portrait, cancel on resize, and no grant on interrupted drag.
 context,page=setup(390,844);r=page.locator('.harvest-pick').bounding_box();page.mouse.move(r['x']+r['width']/2,r['y']+r['height']/2);page.mouse.down();page.set_viewport_size({'width':400,'height':844});page.mouse.up();page.clock.run_for(400);assert count(page)==0
 r=page.locator('.harvest-pick').bounding_box();basket=page.locator('.harvest-basket').bounding_box();session=context.new_cdp_session(page)
 session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':r['x']+r['width']/2,'y':r['y']+r['height']/2,'id':1}]});session.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':basket['x']+basket['width']/2,'y':basket['y']+basket['height']*.55,'id':1}]});session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});page.clock.run_for(400);assert count(page)==1;page.screenshot(path='/tmp/popa-harvest-mobile.png');context.close()
 assert not errors,errors;b.close()
print('PASS physical first-plot harvest: outside return, drop-only grant, no duplicates, layered basket, saved reload, keyboard, touch and resize cancellation')
