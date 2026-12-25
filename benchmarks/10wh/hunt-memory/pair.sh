cd @WORK@/hunt-memory
for a in cur memo; do echo "items $1 $a $(node sess.js $a 20 700 $1 4 2>/dev/null | grep -E 'TOTAL|fetches' | tr '\n' ' ')"; done
