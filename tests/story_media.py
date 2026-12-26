"""Simulate Lanyard, timed text and an anime collection. Run against a local test server only."""
from playwright.sync_api import sync_playwright,expect
import json,os
from shutil import which
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':800,'height':1024})
 p.on('pageerror',lambda e:print('error',str(e)[:190]))
 p.set_default_timeout(8000)
 origin=os.getenv('RIP_ORIGIN','http://127.0.0.1:8091').rstrip('/')
 data=p.request.get(origin+'/api/profiles/rez?preview=1').json()
 data['profile'].update(ownerId='sample',handle='example',story=json.dumps(dict(enabled=True,anilist='demo',sections='anime,audio,comments')),discordPresence=dict(enabled=True,username='123456789012345678',status='offline'))
 def route(r):
  u=r.request.url
  if not u.startswith(origin): return r.abort()
  if u==origin+'/api/profiles/example':return r.fulfill(json=data)
  if '/api/media/anime' in u:return r.fulfill(json={'items':[dict(title='Title '+str(i),detail='2026',score='9') for i in range(16)]})
  if '/api/media/lyrics' in u:return r.fulfill(json=dict(syncedLyrics='[00:00]Alpha\n[00:35]Beta'))
  return r.continue_()
 p.route('**/*',route)
 p.add_init_script('''const nativeWS=WebSocket; window.WebSocket=class {
 constructor(url){if(!url.includes('lanyard'))return new nativeWS(url);window.testSocket=this;}
 close(){this.onclose?.()} send(){}
 }; window.updateSong=id=>{let now=Date.now(); window.testSocket.onmessage({data:JSON.stringify({op:0,d:{discord_user:{id:"123456789012345678",username:'User'},discord_status:'online',activities:[],spotify:{song:id,track_id:id,artist:'Test',album:'Test',timestamps:{start:now-2000,end:now+50000}}}})})}''')
 p.goto(origin+'/example')
 p.locator('.rp-enter').wait_for()
 assert not p.evaluate('!!window.testSocket')
 p.locator('.rp-enter').click()
 p.wait_for_function('!!window.testSocket')
 for track in ['demo1','demo2']:
  p.evaluate('x=>window.updateSong(x)',track)
  expect(p.locator('.rp-main .rp-active')).to_have_text('Alpha')
 p.evaluate('window.testSocket.close()')
 expect(p.locator('.rp-main .rp-lyrics')).to_have_count(0)
 p.locator('.rp-dots [aria-label=Anime]').click()
 for _ in range(3):p.locator('[aria-label=Anime] [aria-label="Next page"]').click()
 expect(p.locator('.rp-posters')).to_contain_text('Title 15')
 print('PASS • no socket before entry, two same-index tracks, clear on failure, all 16 anime records accessible')
 b.close()
