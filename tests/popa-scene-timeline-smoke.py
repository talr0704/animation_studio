import json,math
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(viewport={'width':1440,'height':1000});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto('http://localhost:4205/bakery.html?animationEdit=1',wait_until='networkidle');page.wait_for_selector('body[data-ready=true]');page.wait_for_selector('.scene-motion-panel',state='visible')
 before=page.evaluate('localStorage.getItem("popaProgressV1")')
 page.locator('select[data-sme-action]').select_option('bakery:prep');page.locator('[data-sme-trigger]').click();page.wait_for_function('document.querySelector("[data-sme-motion]").value.includes("#whisk")')
 assert page.locator('[data-sme-frame-list] button').count()==3
 page.wait_for_timeout(650);assert page.locator('[data-sme-time]').input_value()=='0';assert page.locator('[data-sme-play]').inner_text()=='▶ ניגון'
 page.locator('[data-sme-play]').click();page.wait_for_timeout(70);first=page.locator('#whisk').evaluate('(e)=>getComputedStyle(e).rotate');page.wait_for_timeout(100);second=page.locator('#whisk').evaluate('(e)=>getComputedStyle(e).rotate');assert first!=second,(first,second)
 page.wait_for_timeout(650);assert float(page.locator('[data-sme-time]').input_value())==.5;assert page.locator('[data-sme-play]').inner_text()=='▶ ניגון';page.wait_for_timeout(350);assert float(page.locator('[data-sme-time]').input_value())==.5
 page.locator('[data-sme-frame-list] [data-frame-time="0.25"]').click();assert page.locator('[data-sme-play]').inner_text()=='▶ ניגון'
 page.locator('[data-sme-play]').click();page.locator('[data-sme-field=x]').focus();paused=page.locator('[data-sme-time]').input_value();page.wait_for_timeout(250);assert page.locator('[data-sme-time]').input_value()==paused
 page.locator('[data-sme-frame-list] [data-frame-time="0.25"]').click();page.locator('[data-sme-field=x]').fill('40');page.locator('[data-sme-field=x]').dispatch_event('change')
 page.locator('[data-sme-time]').fill('0.1');actual=page.locator('#whisk').evaluate('(e)=>new DOMMatrix(getComputedStyle(e).transform).e');assert abs(actual-16)<.1,actual
 page.locator('[data-sme-target]').select_option('#whisk');assert page.locator('[data-sme-motion]').input_value();assert page.locator('[data-sme-frame-list] button').count()==3
 page.locator('[data-sme-frame-list] [data-frame-time="0.25"]').click();page.locator('[data-sme-delete]').click();assert page.locator('[data-sme-frame-list] button').count()==2;page.locator('[data-sme-time]').fill('0.1');assert abs(page.locator('#whisk').evaluate('(e)=>new DOMMatrix(getComputedStyle(e).transform).e'))<.1
 page.locator('[data-sme-undo]').click();assert page.locator('[data-sme-frame-list] button').count()==3;page.locator('[data-sme-frame-list] [data-frame-time="0.25"]').click();assert float(page.locator('[data-sme-field=x]').input_value())==40
 page.wait_for_timeout(300);page.reload(wait_until='networkidle');page.wait_for_selector('body[data-ready=true]');page.locator('select[data-sme-action]').select_option('bakery:prep');page.locator('[data-sme-trigger]').click();page.wait_for_function('document.querySelector("[data-sme-motion]").value.includes("#whisk")');page.locator('[data-sme-frame-list] [data-frame-time="0.25"]').click();assert float(page.locator('[data-sme-field=x]').input_value())==40;assert page.evaluate('localStorage.getItem("popaProgressV1")')==before
 page.screenshot(path='/tmp/scene-timeline-bakery.png')
 # Driven characters show the authored keys, and seeking no longer overwrites the renderer.
 page.goto('http://localhost:4205/game.html?animationEdit=1',wait_until='networkidle');page.wait_for_selector('#loading',state='hidden');page.locator('select[data-sme-action]').select_option('momo:wave');page.locator('[data-sme-trigger]').click();page.wait_for_function('document.querySelector("[data-sme-motion]").value.includes("momo.wave")')
 part=page.locator('[data-sme-target] option').evaluate_all('(options)=>options.find(o=>o.value.includes("data-motion-part=\\\"head\\\""))?.value');assert part
 page.locator('[data-sme-target]').select_option(part);source=json.load(open('assets/characters/momo/animations/approved.json'))['wave'];expected=sorted(set([0,source['duration']]+[k['time'] for k in source['keyframes'] if k['part']=='head']));assert page.locator('[data-sme-frame-list] button').count()==len(expected)
 page.locator('[data-sme-frame-list] button').nth(1).click();page.locator('[data-sme-field=x]').fill('30');page.locator('[data-sme-field=x]').dispatch_event('change');assert abs(page.locator('#milli-npc [data-motion-part=head]').evaluate('(e)=>new DOMMatrix(e.style.transform).e')-30)<.1
 page.screenshot(path='/tmp/scene-timeline-momo.png');assert not errors,errors;b.close()
print('PASS original frame markers, paused action loading, single playback, pause-on-edit, smooth corrections, part-to-motion selection, delete/undo, reload and exact Momo source keys')
