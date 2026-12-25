cd @WORK@/hunt-journeys
L=../timing.lock;M=../verify/merged/prototype;B=@WORK@/trees/main/prototype
r(){ flock $L timeout 100 node drive.js "$@"; }
flock $L timeout 60 node shot.js
for g in 'nav:(cas|home|rot)' 'nav:(adm|fel|heat|logo)' 'nav:same|theme' 'case:(sub|epa|inv)' 'case:(bed|oper|dict)' 'case:(exp|fil)|home:(fil|grid)' 'home:(sea|serv)|cmd' 'admin' 'login:(open|inv|back|ver)' 'login:sub|onb'; do r $M o/m1 5 1 800 "$g"; done
for g in 'nav:(cas|rot)' 'theme'  'nav:home|case:sub'; do r $B o/b1 5 1 800 "$g"; done
for v in nodelay chart0 nobars both; do r v-$v o/$v 5 1 800 'nav:(cas|rot)|theme:cas'; done
for g in 'nav:(cas|rot)' 'nav:(home|adm)' 'theme:(cas|home)' 'case:sub|onb:done'; do r $M o/m4 4 4 800 "$g"; done
r v-both o/both4 4 4 800 'nav:(cas|rot)|theme:cas'
r $M o/tall 3 1 2600 'nav:(cas|rot|home)|theme:cas'
r v-both o/talls 3 1 2600 'nav:(cas|rot)|theme:cas'
echo ALLDONE
