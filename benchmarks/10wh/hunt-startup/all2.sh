cd @WORK@/hunt-startup
lk(){ flock @WORK@/timing.lock timeout 100 node plan.js "$@" || echo "FAILED $*"; }
lk base:4g:4:1:chart+rss+papa+df+fonts:0::20000 base:4g:4:2:fonts base:4g:4:2:papa nofonts:4g:4:1:chart+rss+papa+df noscripts:4g:4:2:fonts defer:4g:4:2:chart+rss+papa+df lazy,none:4g:4:5:chart+rss+papa+df+fonts
lk only-chart,only-rss,only-papa,only-df:4g:4:5 defer,defer-afont,afont:4g:4:5
lk base,noscripts,nofonts:slow3g:4:5
lk none,lazy,defer-afont:slow3g:4:5
lk base,none,lazy:fast:1:5::0:repeat base,lazy:4g:4:5::0:repeat
lk base,lazy,nofonts:4g:4:5::450 lazy-min,none-min:4g:4:5
lk no-chart,no-rss,no-papa,no-df:4g:4:5
lk only-chart,only-rss,only-papa,only-df:slow3g:4:3
echo ALLDONE
