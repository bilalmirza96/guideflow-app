A='nav (caselogs|home|admin)|submitCase$|adminUpload|view'
run(){ echo "=== $*"; flock @WORK@/timing.lock timeout 100 "$@"; echo "rc=$?"; }
for r in cap css; do run node ops.js $r 4 5 850 "$A"; done
for r in base cap css; do run node ops.js $r 4 3 5000 "$A"; done
for r in base cap; do run node ops.js $r 4 5 850 'submitCaseW|closeEpa|submitBed|export|theme on c'; done
for r in base cap; do run node after.js $r 4 3 5,850; done
run node ops.js base 1 3 20000 'nav admin|submitCase$|export'
run node ops.js base 4 5 5 'rotation|fellow|heatmap|ACGME|onb'
echo ALLDONE
