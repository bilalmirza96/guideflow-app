cd @WORK@/hunt-startup
lk(){ flock @WORK@/timing.lock timeout 100 node run.js "$@" || echo "FAILED $*"; }
lk base,noscripts,nofonts,noemail 4g 4 5
lk no3p,none,lazy,lazy-homeflash 4g 4 5
lk no-chart,no-rss,no-papa,no-df 4g 4 5
lk only-chart,only-rss,only-papa,only-df 4g 4 5
lk defer,defer-afont,afont 4g 4 5
lk base,noscripts,nofonts slow3g 4 5
lk none,lazy slow3g 4 5
lk only-chart,only-rss,only-papa,only-df slow3g 4 3
lk defer-afont,afont slow3g 4 5
lk none,none-min,lazy,lazy-min 4g 4 5
T=20000 lk base 4g 4 3 chart+rss+papa+df+fonts
lk base 4g 4 3 fonts
lk base 4g 4 3 chart
lk base 4g 4 3 papa
lk nofonts 4g 4 3 chart+rss+papa+df
lk noscripts 4g 4 3 fonts
lk defer 4g 4 3 chart+rss+papa+df
lk defer-afont 4g 4 3 chart+rss+papa+df+fonts
lk lazy,none 4g 4 5 chart+rss+papa+df+fonts
lk base,noscripts,nofonts,none,lazy fast 1 5 "" 0 repeat
lk base,none,lazy 4g 4 5 "" 0 repeat
lk base,nofonts,noscripts,lazy 4g 4 5 "" 450
echo ALLDONE
