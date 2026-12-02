"""Drag ingredients and stir by mouse and touch in a real kitchen scene."""

import math
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for touch,width,height in [(False,1440,900),(True,390,844)]:
        page=browser.new_page(viewport={'width':width,'height':height},has_touch=touch)
        errors=[]
        page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.goto('http://localhost:4205/bakery.html?practice=1',wait_until='networkidle')
        page.wait_for_selector('body[data-ready=true]')
        cdp=page.context.new_cdp_session(page)
        def pointer(kind,x=0,y=0):
            if touch:
                cdp.send('Input.dispatchTouchEvent',{'type':{'down':'touchStart','move':'touchMove','up':'touchEnd'}[kind],'touchPoints':[] if kind=='up' else [{'x':x,'y':y}]})
            elif kind=='down':
                page.mouse.move(x,y);page.mouse.down()
            elif kind=='move':
                page.mouse.move(x,y)
            else:
                page.mouse.up()
        def box(id):
            r=page.locator('#'+id).bounding_box()
            return r['x'],r['y'],r['width'],r['height']
        def go(id,end):
            x,y,w,h=box(id)
            sx,sy=x+w/2,y+h/2
            pointer('down',sx,sy)
            for step in range(1,6):
                pointer('move',sx+(end[0]-sx)*step/5,sy+(end[1]-sy)*step/5)
            assert page.locator('#kitchen').evaluate("(el)=>el.hasAttribute('data-dragging')")
            pointer('up')
        for _ in range(3):
            page.locator('#basket').click()
        x,y,w,h=box('bowl')
        go('egg',(width*.9,height*.35))
        assert page.locator('#egg').is_enabled()
        for id,effect in [('egg','shell-left'),('flour','flour-fall'),('milk','milk-stream')]:
            go(id,(x+w*.5,y+h*.51))
            assert page.locator('#'+id).is_disabled()
            assert page.locator('#'+effect).evaluate('el=>el.getAnimations().length')==1
            page.locator('#'+effect).wait_for(state='hidden',timeout=3000)
        assert page.locator('#bowl-yolk').is_visible()
        assert page.locator('#bowl-flour').is_visible()
        pointer('down',x+w*.77,y+h*.36)
        for step in range(1,76):
            angle=-.65+step*math.tau/24
            pointer('move',x+w*(.5+.31*math.cos(angle)),y+h*(.56+.16*math.sin(angle)))
        pointer('up')
        assert page.locator('body').get_attribute('data-stage')=='mixed',page.locator('#instruction').inner_text()
        assert page.locator('#oven').is_enabled()
        assert page.locator('#bowl-yolk').is_hidden()
        assert page.evaluate("localStorage.getItem('popaProgressV1')") is None
        assert not errors,errors
        print('PASS ingredient drops, pour effects and three whisk turns with', 'touch' if touch else 'mouse', flush=True)
        page.close()
