#!/usr/bin/env bash
# Wait until run $1 is logged, stop the GPU runner between runs, run the interleaved CPU timing session on a
# quiet machine, then restart the runner on the same queue. Usage: hr_pause_and_time.sh <run_id> <runner log> <next log>
set -u
cd "$(dirname "$0")/../.."
RID="$1"; LOG="$2"; NEXT="$3"
until grep -q "^\[$RID\]" "$LOG"; do sleep 2; done
pkill -f "hr_run.py artifacts/headroom/queue.json"
sleep 5
echo "runner stopped at $(date); load $(cut -d' ' -f1-3 /proc/loadavg)"
sleep 30
M=models
CUDA_VISIBLE_DEVICES=-1 uv run python artifacts/headroom/hr_timing.py artifacts/headroom/timing.json \
  base=$M/headroom_hr_base_s0.keras half=$M/headroom_hr_half_s0.keras w20=$M/headroom_hr_w20_s0.keras \
  half_w20=$M/headroom_hr_half_w20_s0.keras l1221=$M/headroom_hr_l1221_s0.keras s1half=$M/headroom_hr_s1half_s0.keras \
  w28=$M/headroom_hr_w28_s0.keras w34=$M/headroom_hr_w34_s0.keras signedlog=$M/headroom_hr_signedlog_s0.keras \
  multik=$M/headroom_hr_multik_s0.keras silu=$M/headroom_hr_silu_s0.keras ens10_w34=$M/headroom_ens10_w34.keras 2>&1 \
  | grep -v -i "onednn\|absl\|cuda\|cpu_feature\|To enable\|Memory patch"
echo "timing done at $(date)"
nohup env -u LD_LIBRARY_PATH uv run --env-file .env python artifacts/headroom/hr_run.py artifacts/headroom/queue.json > "$NEXT" 2>&1 &
echo "runner restarted"
