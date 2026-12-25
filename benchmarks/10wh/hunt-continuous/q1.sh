cd @WORK@/hunt-continuous
L="flock ../timing.lock timeout 100"
$L node cause.js merged 1 phone 5 asis,nograin,size200,png
$L node cause.js merged 1 desk-h 5 asis,nograin,size200,png
$L node cause.js merged 1 desk-w 5 asis,nograin
$L node cause.js merged 1 desk-both2x 5 asis,nograin,size200
$L node cause.js base 1 phone 5 asis,nograin
for f in 'login|onboarding' 'rotation' 'home|admin' 'caselogs/[a-sA-S]' 'caselogs/[t-z]|fellowship|heatmap'; do
 $L node run.js merged 1 desk 5 "$f"; $L node run.js merged 6 desk 5 "$f"; done
for f in 'login|onboarding|rotation' 'home|caselogs|admin' 'fellowship|heatmap'; do
 for c in 1 4 6; do $L node run.js merged $c phone 5 "$f"; done; done
for f in 'login|onboarding' 'rotation' 'home|admin' 'caselogs/[a-sA-S]' 'caselogs/[t-z]|fellowship|heatmap'; do $L node run.js merged 4 desk 5 "$f"; for c in 1 6; do $L node run.js base $c desk 3 "$f"; done; done
for f in 'login|onboarding|rotation' 'home|caselogs|admin' 'fellowship|heatmap'; do for c in 1 6; do $L node run.js base $c phone 3 "$f"; done; done
echo ALLDONE
