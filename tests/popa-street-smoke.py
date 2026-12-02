from playwright.sync_api import sync_playwright

with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1440,'height':900})
 errors=[];failed=[]
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.on('response',lambda r:failed.append(r.url) if r.status>=400 else None)
 base='http://localhost:4205/'
 page.goto(base+'game.html',wait_until='networkidle')
 page.wait_for_selector('#loading',state='hidden')
 page.locator('.world-link').click()
 page.wait_for_selector('#stage[data-scene=shops] #objects button')
 assert page.locator('.shelf').is_hidden()
 assert page.locator('#stage').bounding_box()=={'x':0,'y':0,'width':1440,'height':900}
 page.screenshot(path='/tmp/popa-street-desktop.jpg')
 def camera():return page.locator('#stage').evaluate("el=>parseFloat(el.style.getPropertyValue('--street-x'))")
 page.keyboard.down('ArrowRight')
 page.wait_for_function("document.querySelector('#popa [data-action=walk]')")
 page.wait_for_function("parseFloat(document.getElementById('stage').style.getPropertyValue('--street-x')) < -160")
 page.keyboard.up('ArrowRight')
 right=camera()
 assert right < -160,right
 page.keyboard.down('ArrowLeft')
 page.wait_for_timeout(330)
 page.keyboard.up('ArrowLeft')
 assert camera()>right
 assert page.locator('#popa').get_attribute('data-facing')=='left'
 page.wait_for_function("document.querySelector('#popa [data-action=idle]')")
 page.locator('#objects [data-store=bakery-front]').evaluate("""el=>new MutationObserver(()=>{if(el.dataset.doorOpen==='true')sessionStorage.setItem('bakery-door-open','true')}).observe(el,{attributes:true})""")
 page.locator('#objects [data-store=bakery-front]').click()
 page.wait_for_url('**/bakery.html')
 assert page.evaluate("sessionStorage.getItem('bakery-door-open')")=='true'
 page.wait_for_selector('body[data-ready=true]')
 assert not errors,errors
 assert not failed,failed
 phone=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 phone.goto(base+'world.html',wait_until='networkidle')
 phone.wait_for_selector('#objects [data-store=bakery-front]')
 phone.screenshot(path='/tmp/popa-street-mobile.jpg')
 camera_before=phone.locator('#stage').evaluate("el=>parseFloat(el.style.getPropertyValue('--street-x'))")
 button=phone.locator('[data-direction="1"]').bounding_box()
 cdp=phone.context.new_cdp_session(phone)
 cdp.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[{'x':button['x']+button['width']/2,'y':button['y']+button['height']/2}]})
 phone.wait_for_timeout(500)
 cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd','touchPoints':[]})
 assert phone.locator('#stage').evaluate("el=>parseFloat(el.style.getPropertyValue('--street-x'))")<camera_before-80
 assert phone.evaluate('document.documentElement.scrollWidth')==390
 phone.locator('#arrange').click()
 assert phone.locator('.shelf').is_visible()
 print('PASS home-to-street, keyboard both directions, walking and camera, animated bakery entry, touch and asset shelf')
