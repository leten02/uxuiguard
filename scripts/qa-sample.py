import subprocess,json,pathlib,os
B=os.environ.get('GSTACK_BROWSE',str(pathlib.Path.home()/'.codex/skills/gstack/browse/dist/browse'))
def run(*args):return subprocess.run([B,*args],check=True,capture_output=True,text=True).stdout.strip()
def check(expr):
 r=json.loads(run('js',expr));assert r,r;return r
results={}
for mode,size in [('desktop','1440x1000'),('mobile','390x844')]:
 run('viewport',size);run('goto','http://127.0.0.1:5173/?before');run('screenshot',f'docs/screenshots/before-{mode}.png')
 run('goto','http://127.0.0.1:5173/');run('screenshot',f'docs/screenshots/after-{mode}.png')
 run('press','Tab');check('document.activeElement.classList.contains("skip-link") && document.activeElement.getBoundingClientRect().top >= 0');run('press','Enter');check('document.activeElement.id === "main"');run('press','Tab');check('document.activeElement === document.querySelector("header button")')
 results[mode]={'skipLinkKeyboard':True,'noOverflow':check('document.documentElement.scrollWidth <= innerWidth'),'selectRightPaddingOk':check('(() => { const s = document.querySelector("select"); if (!s) return true; const cs = getComputedStyle(s); return parseFloat(cs.paddingRight) >= 36 && cs.appearance === "none"; })()'),'viewport':size}
 run('fill','#search','없는 평가');check('document.body.textContent.includes("조건에 맞는 평가가 없습니다.")');run('screenshot',f'docs/screenshots/empty-{mode}.png')
 run('click','text=필터 초기화');check('document.body.textContent.includes("프로덕트 디자이너")')
 run('click','header button');check('document.activeElement.id === "name"');run('press','Escape');check('!document.querySelector("dialog").open && document.activeElement === document.querySelector("header button")')
 run('click','header button');run('click','dialog button.primary');check('document.querySelector("[role=alert]").textContent.includes("입력")');run('fill','#name','브라우저 평가');run('click','dialog button.primary');run('wait','text=브라우저 평가');check('!document.querySelector("dialog").open');check('document.activeElement === document.querySelector("header button")')
 results[mode].update({'emptyReset':True,'dialogInitialFocus':True,'escapeAndRestore':True,'validation':True,'createAndRestore':True})
 run('click','header button');run('fill','#name','오류');run('click','dialog button.primary');run('wait','[role=alert]');check('document.querySelector("[role=alert]").textContent.includes("저장하지")');run('screenshot',f'docs/screenshots/error-{mode}.png');run('press','Escape')
 results[mode]['saveError']=True
 run('press','Tab');results[mode]['keyboardFocusVisible']=check('document.activeElement.matches(":focus-visible")')
 print(mode,'PASS',flush=True)
pathlib.Path('docs/sample-browser-results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
