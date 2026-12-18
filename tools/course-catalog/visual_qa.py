"""Visual acceptance for an approved STAT 501 chapter. Run after Hugo build."""
import argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
from produce import WORK, ROOT, COURSE, json, save, require


class Public(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT/'public'), **kwargs)

    def translate_path(self, path):
        return super().translate_path(path.removeprefix('/my-blog'))

    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except ConnectionError:
            pass  # Browser cancelled a pending download on navigation.

    def log_message(self, *args):
        pass


def inspect(page, url, width, theme, out, snapshot):
    page.add_init_script(f"localStorage.setItem('pref-theme','{theme}')")
    host = urlsplit(url).netloc
    page.route('**/*', lambda route: route.continue_() if urlsplit(route.request.url).netloc == host else route.abort())
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.set_default_timeout(15000)
    require(page.goto(url, wait_until='domcontentloaded').status == 200, url)
    page.locator('.reading-open').wait_for()
    page.evaluate("""async () => {
        await Promise.all([...document.querySelectorAll('.reader-content img')].map(img=>{
          img.loading='eager'; return img.decode();
        }));
        await document.fonts.ready;
    }""")
    prefix = f'{width}-{theme}'
    text = page.locator('.reader-content')
    require(page.locator('html').get_attribute('data-theme')==theme, 'theme')
    require(page.evaluate('document.documentElement.scrollWidth')<=width, '横向溢出')
    require(not text.locator('.katex-error').count(), 'KaTeX error')
    headings = text.locator(':scope > h2')
    require(headings.all_text_contents()==[p['title'] for p in snapshot['parts']], '标题')
    for name, sel in [('formulas','.katex'),('figures','figure img[alt]'),('code','.highlight'),
                      ('tables','table:not(.highlight table)'),('exercises','.reading-exercise details')]:
        count = text.locator(sel).count()
        require(count==snapshot['counts'][name], (name,count))
    require(page.evaluate("""()=>[...document.querySelectorAll('.study-outline nav a')].every(a=>
        document.getElementById(decodeURIComponent(a.hash.slice(1))))"""),'目录锚点')
    page.screenshot(path=out/f'{prefix}-top.png')
    for name, sel in [('math','.katex-display'), ('table','table'), ('code','.highlight'), ('figure','figure')]:
        item = text.locator(sel).first
        if item.count():
            item.evaluate("x=>{const d=x.closest('details'); if(d) d.open=true}")
            expect(item).to_be_visible()
            item.evaluate("x=>x.scrollIntoView({block:'center',behavior:'instant'})")
            page.screenshot(path=out/f'{prefix}-{name}.png')
            item.evaluate("x=>{const d=x.closest('details'); if(d) d.open=false}")
    for answer in text.locator('.reading-exercise details:has(figure)').all():
        answer.locator('summary').click()
        for img in answer.locator('figure img').all():
            expect(img).to_be_visible()
            require(img.evaluate("el=>el.naturalWidth>0 && el.getBoundingClientRect().width<=el.closest('details').clientWidth"), '解答图件')
        answer.locator('summary').click()
    if text.locator('.reading-exercise').count():
        text.locator('.reading-exercise summary').first.click()
        require(text.locator('.reading-exercise details[open]').count()==1,'解答折叠')
    page.keyboard.press('/')
    page.locator('#readerSearchInput').fill(snapshot['parts'][1]['title'].split(' ',1)[-1])
    page.locator('.reader-search-hit').first.wait_for()
    require(any(urlsplit(a.get_attribute('href')).path==urlsplit(url).path
                for a in page.locator('.reader-search-hit').all()),'搜索未命中本课')
    page.keyboard.press('Escape')
    page.locator('.reading-open').click()
    page.locator('#single').click()
    page.locator('.part-links').wait_for()
    expect(text.locator('h2:visible')).to_have_count(1)
    page.emulate_media(media='print')
    expect(text.locator('h2:visible')).to_have_count(len(snapshot['parts']))
    if width==1440 and theme=='light':
        page.pdf(path=out/'print.pdf', format='A4')
    require(not errors, errors)
    page.close()
    print(prefix,'OK',flush=True)


if __name__=='__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('slug')
    parser.add_argument('--live', action='store_true')
    parser.add_argument('--channel', default='msedge')
    args = parser.parse_args()
    snap = json.loads((WORK/'审校'/args.slug/'current.json').read_bytes())
    folder = WORK/'验证'/args.slug/('live' if args.live else 'local')
    folder.mkdir(parents=True,exist_ok=True)
    origin = 'https://skyrim86.github.io'
    if not args.live:
        server = ThreadingHTTPServer(('127.0.0.1',0),Public)
        Thread(target=server.serve_forever,daemon=True).start()
        origin = f'http://127.0.0.1:{server.server_port}'
    target = f'{origin}/my-blog/courses/{COURSE}/{args.slug}/'
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel=args.channel)
        for w in [390,1440]:
            for theme in ['light','dark']:
                inspect(browser.new_page(viewport=dict(width=w,height=844), reduced_motion='reduce'),
                        target,w,theme,folder,snap)
        browser.close()
    save(folder/'result.json',dict(url=target,sha256=snap['manuscript_sha256'],widths=[390,1440],themes=['light','dark']))
