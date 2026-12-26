"""Exercise a Jekyll build under /preview using local files only."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import mimetypes, sys, shutil
root = Path(sys.argv[1]).resolve()

def serve(route):
    path = route.request.url.split('/preview/')[-1].split('#')[0]
    target = root / path
    if target.is_dir():
        target = target / 'index.html'
    if not target.exists():
        target = target.with_suffix('.html')
    assert target.is_file(), path
    route.fulfill(path=target, content_type=mimetypes.guess_type(target.name)[0] or 'text/plain')
with sync_playwright() as w:
    b = w.chromium.launch(executable_path=shutil.which('chromium'), args=['--no-sandbox'])
    p = b.new_page(timezone_id='Asia/Tokyo', has_touch=True, reduced_motion='reduce')
    p.route('**/*', serve)
    p.set_default_timeout(2500)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    for width, height in [(1280, 820), (390, 844), (320, 710), (768, 1024)]:
        p.set_viewport_size(dict(width=width, height=height))
        for hour in ['07:00', '12:30', '18:20', '22:00']:
            p.clock.set_fixed_time('2026-03-21T' + hour + ':00-07:00')
            p.goto('http://localhost/preview/')
            assert p.locator('canvas[tabindex]').count() == 1, errors
            assert p.locator('body.dim').count() == int(hour in ['18:20', '22:00']), hour
            if len(sys.argv) > 2:
                p.screenshot(path=f'{sys.argv[2]}/{width}-{hour[:2]}.png', full_page=True)

        def pixels():
            return p.locator('canvas').evaluate('c=>c.toDataURL()')
        original = pixels()
        p.wait_for_timeout(100)
        assert original == pixels(), 'Reduced motion should have no idle animation'
        tap = p.touchscreen.tap if width < 500 else p.mouse.click
        tap(width * 0.82, height * 0.56)
        p.wait_for_timeout(100)
        assert pixels() != original, (width, 'bird')
        p.reload()
        tap(width * 0.75, height * 0.84)
        p.wait_for_timeout(100)
        assert pixels() != original, (width, 'ring')
        p.reload()
        p.mouse.move(width * 0.8, height * 0.78)
        p.mouse.down()
        p.mouse.move(width * 0.55, height * 0.74, steps=4)
        p.mouse.up()
        p.wait_for_timeout(80)
        assert pixels() != original, (width, 'wind')
        p.reload()
        p.locator('canvas').press('Enter')
        p.wait_for_timeout(100)
        assert pixels() != original, 'keyboard'
        p.clock.set_fixed_time('2026-03-21T12:30:00-07:00')
        p.emulate_media(reduced_motion='no-preference')
        p.reload()
        before = pixels()
        p.wait_for_timeout(150)
        assert before != pixels(), 'daylight reflection'
        p.locator('canvas').press('p')
        before = pixels()
        p.wait_for_timeout(150)
        assert before == pixels(), 'pause'
        p.emulate_media(reduced_motion='reduce')
        for selector, view in [
            (None, 'home'),
            ('.identity a', 'about'),
            ('header a[href$="publications/"]', 'research'),
            ('.pub h2 a', 'project'),
            ('header a[href$="publications/"]', 'research'),
            ('.pub:last-of-type h2 a', 'project'),
            ('header a[href$="notes/"]', 'notes'),
            ('a[href$="/ripples/"]', 'lesson'),
            ('header a[href$="/cv/"]', 'cv')]:
            if selector:
                p.locator(selector).first.click()
            p.locator(f'body[data-view="{view}"]').wait_for()
            if view != 'home':
                assert not p.locator('canvas').count()
            if p.evaluate('document.body.scrollWidth') > width:
                errors.append((width, view, 'overflow'))
            assert p.evaluate('Array.from(document.images).every(i=>i.naturalWidth>0||i.loading==="lazy")')
        assert p.locator('[data-cv-index] a').count() == 8
        p.locator('[data-cv-index] a').nth(2).click()
        assert p.url.endswith('#research-experience')
        print(width, 'verified')
    static = b.new_page(java_script_enabled=False)
    static.route('**/*', serve)
    static.goto('http://localhost/preview/')
    assert static.locator('.intro a').count() == 5
    static.goto('http://localhost/preview/cv/')
    assert static.locator('article h2').count() == 8
    assert not errors, errors
