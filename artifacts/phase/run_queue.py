"""Sequential GPU runner for the source-recovery exploration (validation only).

Usage: env -u LD_LIBRARY_PATH uv run --env-file .env python artifacts/phase/run_queue.py artifacts/phase/queue.json

The queue file is re-read before every item. Item kinds:
    {"run_id", "variant", "seed", "cfg": {...}, "src": {...} or null, "hypothesis"}     a spectrum-model run
    {"kind": "pool", "name", "run_ids": [...]}                                         average teacher probabilities
    {"kind": "srccnn", "run_id", "seed", "cfg": {...}, "hypothesis"}                   a classifier on recovered sources
Finished items are skipped; a failed item is recorded in <queue>.failed.
"""

import json
import sys
import time
import traceback
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import src_lib as S  # noqa: E402


def done(item: dict) -> bool:
    if item.get("kind") == "pool":
        return (S.PHASE_MODELS / f"pool_{item['name']}_probs.npz").exists()
    return (S.RUNS_DIR / f"{item['run_id']}.npz").exists()


def main(queue_path: str) -> None:
    qp = Path(queue_path)
    failed_path = qp.with_suffix(".failed")
    failed = set(json.loads(failed_path.read_text())) if failed_path.exists() else set()
    src = S.load_sources()
    t0 = time.perf_counter()
    while True:
        queue = json.loads(qp.read_text())
        todo = [it for it in queue if not done(it) and (it.get("run_id") or it.get("name")) not in failed]
        if not todo:
            break
        item = todo[0]
        key = item.get("run_id") or item.get("name")
        try:
            if item.get("kind") == "pool":
                path = S.build_pool(item["name"], item["run_ids"])
                print(f"[pool] {item['name']} <- {len(item['run_ids'])} -> {path.name}", flush=True)
            elif item.get("kind") == "srccnn":
                import srccnn  # noqa: PLC0415

                srccnn.run_and_log(item["run_id"], int(item["seed"]), item.get("cfg", {}), item.get("hypothesis", ""), src)
            else:
                S.run_and_log(item["run_id"], item["variant"], int(item["seed"]), item.get("cfg", {}), item.get("src"),
                              item.get("hypothesis", ""), src)
        except Exception:
            traceback.print_exc()
            failed.add(key)
            failed_path.write_text(json.dumps(sorted(failed)))
            print(f"[FAILED] {key}", flush=True)
    print(f"[runner] queue empty after {(time.perf_counter() - t0) / 60:.1f} min", flush=True)


if __name__ == "__main__":
    main(sys.argv[1])
