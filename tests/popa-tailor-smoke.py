from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    base='http://localhost:4205/'
    page=browser.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    page.goto(base+'world.html?scene=shops',wait_until='networkidle')
    page.locator('#objects [data-store=tailor-front]').wait_for(state='attached')
    page.keyboard.down('ArrowRight')
    page.wait_for_function("parseFloat(document.getElementById('stage').style.getPropertyValue('--street-x')) < -160")
    page.keyboard.up('ArrowRight')
    page.locator('#objects [data-store=tailor-front]').click()
    page.wait_for_url('**/tailor.html')
    page.wait_for_selector('body[data-ready=true]')
    assert page.locator('#tailor-shop').bounding_box()=={'x':0,'y':0,'width':1440,'height':900}
    assert page.locator('#sewing-machine').is_disabled()
    page.screenshot(path='/tmp/popa-tailor-desktop.jpg')
    assert 'ורוד משובץ' in page.locator('#tailor-order').inner_text()
    page.locator('[data-fabric="coral"]').click()
    assert page.locator('#machine-fabric').is_visible()
    for turn in range(1,3):
        page.locator(f'#tailor-pieces [data-piece="{turn-1}"]').click()
        page.locator('#sewing-machine').click()
        if turn<2:
            page.wait_for_function("n=>document.getElementById('tailor-instruction').textContent.includes(n+' מתוך 2')",arg=turn)
            assert page.locator('#machine-seam').is_visible()
    page.locator('#try-bow').click()
    assert page.locator('#fitted-bow').is_visible()
    assert page.locator('#fitted-bow').get_attribute('data-fabric-tone')=='coral'
    assert 'נמסרו 1' in page.locator('#tailor-order').inner_text()
    assert 'ירוק מנוקד' in page.locator('#tailor-order').inner_text()
    page.screenshot(path='/tmp/popa-tailor-bow.jpg')
    page.locator('#restart-tailor').click()
    assert page.locator('#fitted-bow').is_hidden()
    assert page.locator('#sewing-machine').is_disabled()
    page.locator('[data-cut="peach"]').click()
    page.locator('[data-fabric="mint"]').click()
    assert page.locator('#machine-fabric').evaluate("(el) => +getComputedStyle(el).zIndex > +getComputedStyle(document.querySelector('#machine-body')).zIndex")
    for turn in range(1,3):
        page.locator(f'#tailor-pieces [data-piece="{turn-1}"]').click()
        page.locator('#sewing-machine').click()
        if turn<2:
            page.wait_for_function("n=>document.getElementById('tailor-instruction').textContent.includes(n+' מתוך 2')",arg=turn)
    page.locator('#try-bow').click()
    page.wait_for_selector('[data-outfit="peach"] [data-worn-part="dress_body"] + span')
    assert 'part-17.png' in page.locator('[data-worn-part="dress_body"] + span').evaluate('(el)=>el.style.backgroundImage')
    page.locator('[data-cut="sakura"]').click()
    assert page.locator('#sewing-machine').is_disabled()
    page.goto(base+'tailor.html?animationEdit=1',wait_until='networkidle')
    page.wait_for_selector('body[data-ready=true]')
    page.locator('.scene-motion-panel').wait_for()
    page.locator('[data-sme-action]').select_option('tailor:sew')
    page.locator('[data-sme-trigger]').click()
    page.wait_for_function("document.querySelector('[data-sme-motion]').value !== ''")
    editor_motions=page.locator('[data-sme-motion] option').evaluate_all('(opts)=>opts.map(o=>o.value)')
    assert any('#machine-needle' in value for value in editor_motions)
    assert any('#machine-spool' in value for value in editor_motions)
    assert any('#machine-body' in value for value in editor_motions)
    with page.expect_download() as download:
        page.locator('[data-sme-export]').click()
    assert download.value.suggested_filename=='in-scene.json'
    assert not errors,errors
    phone=browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce')
    phone.goto(base+'tailor.html',wait_until='networkidle')
    phone.wait_for_selector('body[data-ready=true]')
    phone.screenshot(path='/tmp/popa-tailor-phone.jpg')
    cdp=phone.context.new_cdp_session(phone)
    fabric=phone.locator('[data-fabric="mint"]').bounding_box()
    machine=phone.locator('#sewing-machine').bounding_box()
    def center(box):
        return box['x']+box['width']/2,box['y']+box['height']/2
    def drag_touch(source,destination):
        x1,y1=center(source)
        x2,y2=center(destination)
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x1,'y':y1}]})
        for step in range(1,8):
            cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x1+(x2-x1)*step/7,'y':y1+(y2-y1)*step/7}]})
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    drag_touch(fabric,machine)
    assert phone.locator('[data-fabric="mint"]').get_attribute('aria-pressed')=='true'
    for piece in range(2):
        phone.locator(f'#tailor-pieces [data-piece="{piece}"]').tap()
        phone.locator('#sewing-machine').tap()
    phone.locator('#try-bow').wait_for()
    bow=phone.locator('#try-bow').bounding_box()
    drag_touch(bow,{'x':30,'y':250,'width':2,'height':2})
    assert phone.locator('#try-bow').is_visible()
    drag_touch(bow,phone.locator('#fitting-popa').bounding_box())
    assert phone.locator('#fitted-bow').is_visible()
    assert phone.locator('#fitted-bow').get_attribute('data-fabric-tone')=='mint'
    assert 'ורוד משובץ' in phone.locator('#tailor-order').inner_text()
    assert 'נמסרו' not in phone.locator('#tailor-order').inner_text()
    assert phone.evaluate('document.documentElement.scrollWidth')==390
    phone.get_by_role('link',name='לרחוב').click()
    phone.wait_for_url('**/world.html?scene=shops')
    print('PASS street entrance, fabric selection and touch drag, three stitches, fitting, restart, editor export and return to street')
