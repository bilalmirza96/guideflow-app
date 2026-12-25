cd @WORK@/build-feed
for o in 0 1 0 1 0; do timeout 100 node session.js fast 1 700 800 $o; done
for o in 0 1 0; do timeout 100 node session.js fast 1 100 800 $o; done
