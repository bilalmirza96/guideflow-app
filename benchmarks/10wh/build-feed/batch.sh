cd @WORK@/build-feed; K=../timing.lock
until [ -z "$(pgrep -f 'build-feed/(first|heap).js')" ]; do sleep 2; done
r(){ flock $K timeout 100 node "$@" || echo "FAILED $*"; }
for i in 0 1 2 3 4; do o=$((i%2))
 for n in 100 300 700 1000; do r session.js fast 1 $n 1000 $o >> session.out 2>&1; done
 for m in login idle cold; do r first.js fast 1 700 $m $o >> first.out 2>&1; done
 for m in login idle; do r first.js 4g 4 700 $m $o 12000 >> first.out 2>&1; done
 r first.js 4g 4 100 login $o 8000 >> first.out 2>&1
done
for i in 0 1 2; do o=$((i%2)); r session.js 4g 4 700 1500 $o >> session.out 2>&1; r session.js 4g 4 100 1500 $o >> session.out 2>&1; r first.js slow3g 4 700 login $o 30000 >> first.out 2>&1; done
r heap.js 700 > heap.out 2>&1
echo done >> session.out
