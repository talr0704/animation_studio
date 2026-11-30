import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':1440,'height':1000});page.clock.install();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 config={'version':1,'scene':'garden','placements':{'#farm-watering-can':{'x':30,'y':0,'rotation':0,'scaleX':1.2,'scaleY':1.2,'opacity':1,'referenceSize':{'width':165,'height':125}}},'motions':{}}
 page.route('**/assets/scenes/garden/animations/in-scene.json',lambda route:route.fulfill(status=200,content_type='application/json',body=json.dumps(config)))
 page.goto('http://localhost:4205/game.html',wait_until='networkidle');page.wait_for_selector('#loading',state='hidden');page.evaluate('''async()=>{const {progressStore}=await import('./game/progress/store.js?v=3');progressStore.commit('geometry-invite',{npc:{id:'milli',dialogue:'first-meeting'},quest:{action:'accept-invitation'}});}''');page.locator('#garden-tab').click();page.clock.run_for(500);page.wait_for_function('window.popaSceneAnimations.hasPlacement(document.querySelector("#farm-watering-can"))');page.locator('.farm-plot').first.click()
 page.evaluate('''async()=>{window.sceneGeometry=await import('./shared/scene-geometry.js');}''')
 r=page.locator('#farm-watering-can').bounding_box();point={'x':r['x']+r['width']/2,'y':r['y']+r['height']/2};page.mouse.move(point['x'],point['y']);page.mouse.down();target=page.locator('#farm-water-target').bounding_box()
 for zone in range(3):
  desired={'x':target['x']+target['width']*(zone+.5)/3,'y':target['y']-70}
  for _ in range(4):
   tip=page.evaluate('sceneGeometry.renderedPoint(document.querySelector(".can-spout"),.8,.187)');point['x']+=desired['x']-tip['x'];point['y']+=desired['y']-tip['y'];page.mouse.move(point['x'],point['y']);page.clock.run_for(130)
  page.clock.run_for(1100)
 page.mouse.up();stage=page.evaluate('JSON.parse(localStorage.getItem("popaProgressV1")).farming.plots["first-cake-1"].stage');assert stage=='growing',stage
 assert not errors,errors;b.close()
print('PASS published shifted/scaled watering can uses the visible nozzle for aiming and saved watering')
