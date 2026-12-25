L="flock @WORK@/timing.lock timeout 200 node @WORK@/build-libs/time.js"
$L fast 1 5; $L 4g 4 5; $L slow3g 4 5; $L 4g 4 5 hang; $L 4g 4 5 refuse
for m in now idle; do $L fast 1 5 ok $m; $L 4g 4 5 ok $m; $L slow3g 4 5 ok $m; done; echo DONE
