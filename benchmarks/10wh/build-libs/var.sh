cd @WORK@/build-libs
L="flock ../timing.lock timeout 150 node time.js"
for net in 4g slow3g; do $L $net 4 5 ok now base,idle,dcl,dcl-low; $L $net 4 5 ok now idle,head-low,body-low,dcl-feedafter,inline; done; echo DONE
