cd @WORK@/hunt-repeat
r(){ GUARD=85 flock ../timing.lock timeout -k 5 95 node cases.js "$@"; }
q=fresh_fast,fresh_slow3g,exp_fast,exp_4g,exp_slow3g,newver_slow3g
h=fresh_hang,exp_hang,exp_offline,stall_newver
for a in "main 0 -" "merged 0 -" "merged 1 -" "merged 1 sw-swr.js" "merged 1 sw-net.js" "merged 0 sw-swr.js"; do r $a $q; r $a $h; done
