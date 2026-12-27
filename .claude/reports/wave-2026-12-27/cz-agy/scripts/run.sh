#!/bin/bash
# usage: run.sh MODEL ENTRY...
B=/tmp/claude-1000/s/368619553563/scratchpad/cz-agy
M=$1; shift
mkdir -p $B/raw/$M; cd $B/cwd
for E in "$@"; do
  [ -s $B/raw/$M/$E.json ] && grep -q '"status":"SUCCESS"' $B/raw/$M/$E.json && continue
  S=$(date +%s)
  agy -p "$(cat $B/prompts/$E.txt)" --model $M --output-format json --print-timeout 1500s > $B/raw/$M/$E.json 2> $B/raw/$M/$E.err
  echo "$M $E rc=$? wall=$(( $(date +%s)-S ))s" >> $B/raw/runlog.txt
done
