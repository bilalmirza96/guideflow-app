R='nav (caselogs|home|admin)|submit|closeEpa|export|view|theme on c|adminUpload'
for r in base cap css; do for n in 5 850 5000; do echo "=== $r n=$n cpu4"; flock @WORK@/timing.lock timeout 100 node ops.js $r 4 5 $n 'nav (caselogs|home|admin)|submitCase$|adminUpload|view'; done; done
for r in base cap; do echo "=== $r rest"; flock @WORK@/timing.lock timeout 100 node ops.js $r 4 5 850 'submitCaseW|closeEpa|submitBed|export|theme on c'; done
for r in base cap css; do echo "=== after $r"; flock @WORK@/timing.lock timeout 100 node after.js $r 4 3 5,850,5000; done
echo "=== 20000 base cpu1"; flock @WORK@/timing.lock timeout 100 node ops.js base 1 3 20000 'nav (caselogs|admin)|submitCase$|export'
echo "=== fixed-size ops cpu4"; flock @WORK@/timing.lock timeout 100 node ops.js base 4 5 5 'rotation|fellow|heatmap|ACGME|onb|nav home'
echo ALLDONE
