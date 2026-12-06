#!/bin/sh
# cap.sh name 'enter js' 'snap opts json'
curl -s -X POST --data-binary "$(cat /tmp/iw/snap.js)
TOD(12*60);$2;STEP(12);return 1" http://127.0.0.1:9301/eval; echo
curl -s -X POST --data-binary "return IWSNAP($3)" "http://127.0.0.1:9301/cap?path=/tmp/iw/p_$1.png"; echo " $1"
