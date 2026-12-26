"""Local profile with the intro disabled. Exercise simulated autoplay denial and custom LRC."""
import os
import json
from shutil import which
from playwright.sync_api import sync_playwright, expect

origin = os.getenv('RIP_ORIGIN','http://127.0.0.1:8091').rstrip('/')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'),args=['--autoplay-policy=user-gesture-required'])
    page = browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce')
    page.set_default_timeout(16000)
    data=page.request.get(origin+'/api/profiles/rez?preview=1').json()
    data['profile'].update(
        ownerId='example', handle='example', enterScreenEnabled=False, audioEnabled=True, audioTitle='One',
        audioUrl='/assets/midnight_rain.mp3',discordPresence=dict(enabled=False),
        story=json.dumps(dict(enabled=True,skin='rose',sections='audio',caption=True,
          audioList='Two | Rip | | /assets/kyoto_rhodes.mp3',
          lyrics='[offset:+250]\n[00:00.30][00:08.50]A\n[00:03.00]B\n[track:2]\n[offset:-250]\n[00:00.00]C\n[00:05.00]D')))
    def route(r):
        if not r.request.url.startswith(origin+'/'):return r.abort()
        if r.request.url==origin+'/api/profiles/example':return r.fulfill(json=data)
        return r.continue_()
    page.route('**/*',route)
    # Hold only the first play request, independent of the test browser's
    # device-specific autoplay settings. The retry uses the real media element.
    page.add_init_script("""const nativePlay=HTMLMediaElement.prototype.play;
        window.firstAttempt=true;
        HTMLMediaElement.prototype.play=function(){
          if(this.tagName==='AUDIO' && window.firstAttempt){
            window.firstAttempt=false;
            return Promise.reject(new DOMException('Needs a gesture','NotAllowedError'));
          }
          return nativePlay.call(this);
        }""")
    page.goto(origin+'/example')
    audio=page.locator('audio')
    mini=page.locator('.rp-mini-player')
    expect(mini.locator('.rp-track b')).to_have_text('One')
    expect(page.locator('.rp-enter')).to_have_count(0)
    expect(audio).to_have_attribute('src','/assets/midnight_rain.mp3')
    assert audio.evaluate('el=>el.paused')
    page.locator('.rp-name h1').tap()
    mini.locator('[aria-label=Pause]').tap()
    for seconds,line in [('2.74','A'),('2.75','B'),('8.25','A')]:
        mini.locator('[aria-label=Seek]').fill(seconds)
        expect(mini.locator('.rp-caption')).to_have_text(line)
        expect(page.locator('.rp-active')).to_have_text(line)
    mini.locator('[aria-label="Next track"]').tap()
    mini.locator('[aria-label=Pause]').tap()
    for seconds,line in [('5.24','C'),('5.25','D')]:
        mini.locator('[aria-label=Seek]').fill(seconds)
        expect(mini.locator('.rp-caption')).to_have_text(line)
        expect(page.locator('.rp-active')).to_have_text(line)
    page.locator('.rp-name h1').tap()
    assert audio.evaluate('el=>el.paused')
    print('Autoplay fallback, manual pause, duplicate cues, signed offsets and multi-track LRC passed')
    browser.close()
