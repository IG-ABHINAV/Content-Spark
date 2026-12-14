#!/bin/sh
set -eu
ROOT=${1:-/tmp/spark-bake}
node tools/bake/prepare.mjs "$ROOT"
g++ -O3 -ffast-math -march=native -fopenmp -std=c++17 tools/bake/sunless.cpp -o "$ROOT.bake"
OMP_NUM_THREADS=${OMP_NUM_THREADS:-3} "$ROOT.bake" "$ROOT" "${2:-20}"
node tools/bake/pack.mjs "$ROOT"
