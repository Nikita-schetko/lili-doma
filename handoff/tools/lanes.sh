#!/bin/bash
# lanes.sh FOLDER PORT LOG TEST...   runs browser tests one after another, a line for each in LOG; a failed one is repeated once.
cd "$1" || exit 1; P=$2; L=$3; shift 3; mkdir -p "$L.d"; : > "$L"
for t in "$@"; do
  [ -f "tests/$t" ] || { echo "NOT THERE $t" >> "$L"; continue; }
  s=$(date +%s); if BASE=http://127.0.0.1:$P/ node "tests/$t" > "$L.d/$t.txt" 2>&1; then echo "ok $t $(( $(date +%s)-s ))s" >> "$L"; continue; fi
  mv "$L.d/$t.txt" "$L.d/$t.first.txt"
  if BASE=http://127.0.0.1:$P/ node "tests/$t" > "$L.d/$t.txt" 2>&1; then w=SECOND; else w=FAIL; fi; echo "$w $t $(( $(date +%s)-s ))s" >> "$L"
done
