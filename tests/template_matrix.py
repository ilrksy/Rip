"""Check every built-in preview with its normal layout and a rotating sample of border layers."""
import json
import os
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

origin = os.getenv('RIP_PHONE_ORIGIN', 'http://127.0.0.1:3000').rstrip('/')
out = Path(os.getenv('RIP_REPORT', '/tmp/rip-matrix'))
out.mkdir(exist_ok=True, parents=True)
catalog = json.loads((Path(__file__).resolve().parents[1] / 'src/story/collectibles.json').read_text())
frames = [r for r in catalog['items'] if r[1]=='border']
results, issues = [], []
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which('chromium'))
    page=browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion="reduce")
    page.set_default_timeout(14000)
    page.on('pageerror', lambda e:issues.append(str(e)[:140]))
    page.goto(origin+'/rez')
    nav = page.locator('.ph-controls nav button')
    nav.first.click()
    entries=page.locator('[data-look]').evaluate_all('els=>els.map(el=>[el.dataset.look,el.innerText])')
    assert len(entries)==52
    page.keyboard.press('Escape')
    page.evaluate('document.fonts.ready')
    def select(slug,frame):
        page.evaluate("""([slug,frame])=>{
          const k='rip:phone:1:'+slug;
          if(!frame)localStorage.removeItem(k);
          else localStorage.setItem(k,JSON.stringify({frameArt:frame}));
          history.replaceState(null,'','/'+slug);dispatchEvent(new PopStateEvent('popstate'))
        }""",[slug,frame])
        page.wait_for_function("""frame=>{const el=document.querySelector('.rp-main .rp-art-border');
          return document.querySelector('.rp-story[data-open=true]') && (frame?el?.dataset.art===frame:!el)
          }""",arg=frame)
    def measure():
        return page.evaluate("""()=>{
          const $=s=>document.querySelector('.rp-first '+s);
          const main=$('.rp-main'),player=$('.rp-mini-player'),frame=$('.rp-art-border');
          const rect=e=>e.getBoundingClientRect(),box=rect(main);
          const story=document.querySelector('.rp-story');
          const problems=[];
          if(main.scrollWidth>main.offsetWidth+12)problems.push('width');
          if(player && player.scrollWidth>player.offsetWidth+1)problems.push('player width');
          if(frame){
            const f=rect(frame);
            if(getComputedStyle(frame).maskComposite.split(',')[0]!=='exclude')problems.push('mask');
            if(player && rect(player).top<f.bottom-1)problems.push('player overlap');
            if(f.left < -1 || f.right>innerWidth+1)problems.push('frame width');
          }
          if(box.left<0||box.right>innerWidth+1)problems.push('outside screen');
          return {w:main.offsetWidth,h:main.offsetHeight,player:player?.offsetHeight||0,
            layout:story.dataset.composition||story.dataset.skin,problems}
        }""")
    for n,(w,h) in enumerate([(390,844),(320,640),(430,932),(800,1080),(1280,800)]):
        page.set_viewport_size({'width':w,'height':h})
        for i,(slug,title) in enumerate(entries):
            select(slug,None)
            base=measure()
            if n==0 and os.getenv('RIP_SHOTS'):
                page.wait_for_timeout(90)
                page.screenshot(path=out/(slug+'.jpg'),quality=86)
            frame=frames[(n*len(entries)+i)%len(frames)]
            select(slug,frame[0])
            border=measure()
            if n==0 and os.getenv('RIP_SHOTS'):
                page.locator('.rp-art-border img').evaluate_all('es=>Promise.all(es.map(e=>e.decode()))')
                page.screenshot(path=out/(slug+'-frame.jpg'),quality=85)
            problems=base['problems']+border['problems']
            if (base['w'],base['h'],base['player'])!=(border['w'],border['h'],border['player']):problems.append('card resized')
            if problems:issues.append([slug,w,problems])
            results.append(dict(id=slug,title=title,screen=[w,h],base=base,frame=frame[2],after=border))
        (out/'results.json').write_text(json.dumps(results,ensure_ascii=False))
        print(w,len(results),'issues',len(issues),issues[-2:],flush=True)
    browser.close()
assert not issues,issues[:10]
