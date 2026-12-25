cd @WORK@/hunt-journeys
L=../timing.lock;M=../verify/merged/prototype;B=@WORK@/trees/main/prototype
r(){ flock $L timeout 100 node drive.js "$@"; }
flock $L timeout 60 node shot.js
for g in 'nav:(cas|home|rot|adm|fel)' 'nav:(heat|logo|same)|theme' 'case:(sub|epa|bed)' 'case:(oper|dict|exp|fil|exp|inv)' '^home|cmd:open' 'cmd:close|login:(open|inv|back|ver)' 'onb'; do r $M o/m1 5 1 800 "$g"; done
for v in both nodelay nobars chart0; do r v-$v o/$v 5 1 800 'nav:(cas|rot)|theme:cas'; done
r $B o/b1 5 1 800 'nav:(cas|rot)|theme:(cas|home)'
r $M o/m4 4 4 800 'nav:(cas|rot)|theme:cas|case:sub'
r v-both o/both4 4 4 800 'nav:(cas|rot)|theme:cas'
r $M o/m1 3 1 800 'admin|login:sub'
r $M o/tall 3 1 2600 'nav:(cas|rot)'
echo ALLDONE
