"""Sequential GPU runner for the headroom exploration.

Usage (repository root):
    env -u LD_LIBRARY_PATH uv run --env-file .env python artifacts/headroom/hr_run.py artifacts/headroom/queue.json

The queue file is re-read before every item, so items can be appended while the runner works.
Item kinds:
    {"run_id", "stage", "variant", "seed", "cfg": {...overrides}, "hypothesis", "notes"}   a training run
    {"kind": "pool", "name": ..., "run_ids": [...]}                                          average teacher probabilities
Items whose output already exists are skipped; a failed item is recorded in <queue>.failed and skipped.
"""

import json
import sys
import time
import traceback
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import hr_lib as H  # noqa: E402


def _done(item: dict) -> bool:
    if item.get("kind") == "pool":
        return (H.MODELS_DIR / f"headroom_pool_{item['name']}_probs.npz").exists()
    return (H.RUNS_DIR / f"{item['run_id']}.npz").exists()


def main(queue_path: str) -> None:
    qp = Path(queue_path)
    failed_path = qp.with_suffix(".failed")
    failed = set(json.loads(failed_path.read_text())) if failed_path.exists() else set()
    t_start = time.perf_counter()
    while True:
        queue = json.loads(qp.read_text())
        todo = [it for it in queue if not _done(it) and (it.get("run_id") or it.get("name")) not in failed]
        if not todo:
            break
        item = todo[0]
        key = item.get("run_id") or item.get("name")
        try:
            if item.get("kind") == "pool":
                path = H.build_pool(item["name"], item["run_ids"])
                print(f"[pool] {item['name']} <- {len(item['run_ids'])} teachers -> {path.name}", flush=True)
            else:
                H.run_and_log(item["run_id"], item["stage"], item["variant"], int(item["seed"]), item.get("cfg", {}),
                              hypothesis=item.get("hypothesis", ""), notes=item.get("notes", ""))
        except Exception:
            traceback.print_exc()
            failed.add(key)
            failed_path.write_text(json.dumps(sorted(failed)))
            print(f"[FAILED] {key}", flush=True)
    print(f"[runner] queue empty after {(time.perf_counter() - t_start) / 60:.2f} min", flush=True)


if __name__ == "__main__":
    main(sys.argv[1])
