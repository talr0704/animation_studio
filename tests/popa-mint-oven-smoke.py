from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(1440,900),(390,844)]:
  page=b.new_page(viewport={'width':w,'height':h})
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto('http://localhost:4205/bakery.html?practice=1&animationEdit=1',wait_until='networkidle')
  page.wait_for_selector('body[data-ready=true]')
  page.locator('[data-sme-action]').select_option('bakery:bake')
  page.locator('[data-sme-trigger]').click()
  page.wait_for_timeout(250)
  options=page.locator('[data-sme-motion] option').evaluate_all('(options)=>options.map(o=>o.value)')
  door=next(x for x in options if '#oven-door:' in x)
  page.locator('[data-sme-motion]').select_option(door)
  page.locator('[data-sme-time]').fill('0.53')
  assert page.locator('#mint-oven-door').evaluate("el=>new DOMMatrix(getComputedStyle(el).transform).m22")<0
  assert page.locator('#oven-tray').evaluate("el=>el.getAnimations().some(a=>a.currentTime>400)")
  page.locator('[data-sme-close]').click()
  assert page.locator('#mint-oven-door').evaluate("el=>new DOMMatrix(getComputedStyle(el).transform).m22")==1
  assert not errors,errors
  page.close()
print('PASS mint assembly, hinge and tray scrubbing, and restoration at desktop and portrait sizes')
