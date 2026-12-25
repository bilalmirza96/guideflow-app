cd @WORK@/fix-idle-pulse
for i in 1 2 3 4 5; do for d in 1 3; do for v in base fix; do flock ../timing.lock timeout 100 node bench.js $v $d >> bench.out 2>>bench.err; done; done; done; echo done
