#!/usr/bin/env bash
# Runs after final_fit.py E: label-free source retrieval of the test images, then the single test read of E.
set -u
cd "$(dirname "$0")/../.."
while pgrep -f "artifacts/phase/final_fit.py E" > /dev/null; do sleep 20; done
n_teachers=$(ls models/phase/final_E_teacher_s*.keras 2>/dev/null | wc -l)
n_sources=$(ls models/phase/final_E_source_s*.keras 2>/dev/null | wc -l)
echo "teachers ${n_teachers}, source classifiers ${n_sources}"
if [ "${n_teachers}" -ne 10 ] || [ "${n_sources}" -ne 5 ]; then
  echo "retrain incomplete; stopping before the test split" ; exit 1
fi
if [ ! -f models/phase/sources_test.npz ]; then
  env -u LD_LIBRARY_PATH TF_CPP_MIN_LOG_LEVEL=3 uv run --env-file .env python artifacts/phase/retrieve_all.py test 2>&1 | grep -E 'retrieved|wrote|rms_'
fi
env -u LD_LIBRARY_PATH TF_CPP_MIN_LOG_LEVEL=3 uv run --env-file .env python artifacts/phase/eval_test_once.py E --kind ensemble 2>&1 \
  | grep -v -E 'WARNING|I0000|E0000|oneDNN|AVX|^$'
echo "chain done"
