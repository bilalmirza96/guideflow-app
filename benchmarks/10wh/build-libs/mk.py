import os
B='@WORK@/build-libs/v/'
s=open('@WORK@/trees/on-demand-libs/prototype/guideflow-app.html',encoding='utf8',newline='').read()
def r(t,a,b):
    assert t.count(a)==1,(t.count(a),a); return t.replace(a,b)
def w(n,t): os.makedirs(B+n,exist_ok=True); open(B+n+'/guideflow-app.html','w',encoding='utf8',newline='').write(t)
U='https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js'
P=lambda pr:'<link rel="preload" as="fetch" crossorigin href="%s"%s/>\n'%(U,pr)
warm="(window.requestIdleCallback||setTimeout)(warmLibs)"
w('idle',s)
dcl=r(s,warm,'warmLibs()'); w('dcl',dcl)
low=r(dcl,"{signal:abort.signal}","{signal:abort.signal,priority:'low'}"); w('dcl-low',low)
w('head-low',r(s,'<!-- SECTION:styles START -->',P(' fetchpriority="low"')+'<!-- SECTION:styles START -->'))
em='<script data-cfasync="false"'
w('body-low',r(s,em,P(' fetchpriority="low"')+em))
# loader starts Chart as soon as the main script runs / feed on login waits for Chart
kick="setTimeout(function(){loadBTKFeed();buildDeadlineSection();},200);"+warm
w('dcl-feedafter',r(s,kick,"warmLibs().then(function(){loadBTKFeed();buildDeadlineSection()})"))
# inline fetch started once the HTML is in, before the email-decode round trip
w('inline',r(r(s,em,"<script>window.chartFetch=fetch('%s').catch(()=>null)</script>\n"%U+em),"const res=await fetch(","const res=(name==='Chart'&&window.chartFetch&&await window.chartFetch)||await fetch("))
