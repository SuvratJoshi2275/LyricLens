import csv
import hashlib
import json
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
DOWNLOADS = ROOT / "data/external/listenbrainz"
OUTPUT = ROOT / "data/training_v3/real_interactions"

BASE = (
    "https://data.metabrainz.org/pub/"
    "musicbrainz/listenbrainz/incremental/"
)

MIN_FREE_GIB = 7

archives = [
    (2794, "20261118", "000002", 223.91),
    (2796, "20261119", "000002", 342.70),
    (2798, "20261120", "000002", 562.24),
    (2800, "20261121", "000003", 673.18),
    (2802, "20261122", "000002", 650.53),
    (2804, "20261123", "000003", 760.62),
    (2806, "20261124", "000002", 1006.73),
    (2808, "20261125", "000003", 948.39),
    (2810, "20261126", "000002", 487.71),
    (2812, "20261127", "000002", 607.84),
    (2814, "20261128", "000003", 546.56),
    (2816, "20261129", "000003", 417.07),
    (2818, "20261130", "000002", 540.96),
    (2820, "20261201", "000003", 681.61),
]

DOWNLOADS.mkdir(parents=True, exist_ok=True)

assert (OUTPUT / ".user_salt").exists(), \
    "Existing user salt is missing."

extractor = ROOT / "scripts/extract_listenbrainz.py"
source = extractor.read_text()

original_name = (
    "listenbrainz-listens-dump-2824-"
    "20261202-000003-incremental.tar.zst"
)

assert original_name in source
assert "listens_2824.csv" in source
assert "report_2824.json" in source

worker = ROOT / "scripts/_listenbrainz_batch_worker.py"


def free_storage():
    return shutil.disk_usage(ROOT).free / 1024**3


def checksum(path):
    sha = hashlib.sha256()

    with path.open("rb") as f:
        for block in iter(lambda: f.read(8 * 1024**2), b""):
            sha.update(block)

    return sha.hexdigest()


def validate_output(target, report):
    if not target.exists() or not report.exists():
        return False

    metadata = json.loads(report.read_text())

    with target.open(newline="") as f:
        reader = csv.reader(f)
        header = next(reader, [])

        expected = [
            "user_id", "song_id", "listened_at",
            "genre", "match_method"
        ]

        if header != expected:
            return False

        count = 0

        for row in reader:
            if len(row) != len(expected):
                return False
            count += 1

    return count == metadata["screening"]["matched"]


started = time.perf_counter()

completed = []
failed = []

for number, date, stamp, size in archives:
    print("\n" + "=" * 60)
    print(f"Archive {number} | {size:.2f} MiB")
    print("=" * 60)

    suffix = f"{number}-{date}-{stamp}-incremental"

    name = f"listenbrainz-listens-dump-{suffix}.tar.zst"
    url = BASE + f"listenbrainz-dump-{suffix}/" + name

    archive = DOWNLOADS / name
    target = OUTPUT / f"listens_{number}.csv"
    report = OUTPUT / f"report_{number}.json"

    if validate_output(target, report):
        print("Already processed and verified.")
        completed.append(number)
        continue

    if target.exists() or report.exists():
        print("Incomplete existing output. Stopping for inspection.")
        failed.append(number)
        break

    existing_size = archive.stat().st_size if archive.exists() else 0

    remaining_gib = max(
        0, size / 1024 - existing_size / 1024**3
    )

    if free_storage() < MIN_FREE_GIB + remaining_gib + 0.5:
        print("Storage safety limit reached.")
        break

    existed_before = archive.exists()

    try:
        print("Downloading archive...")

        subprocess.run([
            "curl", "-fL", "--retry", "3",
            "-C", "-", url, "-o", str(archive)
        ], check=True)

        with urlopen(url + ".sha256", timeout=30) as response:
            expected = response.read().decode().strip().lower()

        assert re.fullmatch(r"[0-9a-f]{64}", expected), \
            "Unexpected checksum format"

        assert checksum(archive) == expected, \
            "Checksum mismatch"

        print("Checksum verified.")

        code = source.replace(original_name, name)
        code = code.replace(
            "listens_2824.csv", f"listens_{number}.csv"
        )
        code = code.replace(
            "report_2824.json", f"report_{number}.json"
        )

        compile(code, str(worker), "exec")
        worker.write_text(code)

        subprocess.run([
            sys.executable, "-u", str(worker)
        ], check=True)

        assert validate_output(target, report), \
            "Processed output validation failed"

        print("Processed dataset verified.")

        if not existed_before:
            archive.unlink()
            print("Compressed archive removed to recover storage.")

        completed.append(number)

        print("Free storage:", round(free_storage(), 2), "GiB")

    except Exception as exc:
        print("Failed:", exc)
        failed.append(number)
        print("Archive retained for inspection.")
        break

    finally:
        worker.unlink(missing_ok=True)


reports = sorted(OUTPUT.glob("report_*.json"))

total_events = 0
total_scanned = 0

for path in reports:
    report = json.loads(path.read_text())
    total_events += report["screening"]["matched"]
    total_scanned += report["screening"]["total_records"]

print("\n" + "=" * 60)
print("BATCH ACQUISITION SUMMARY")
print("=" * 60)

print("Processed archives:", len(reports))
print("Completed in this batch:", completed)
print("Failed archives:", failed)
print("Total scanned events:", f"{total_scanned:,}")
print("Total matched events:", f"{total_events:,}")
print("Free storage:", round(free_storage(), 2), "GiB")
print("Runtime:", round(
    (time.perf_counter() - started) / 60, 2
), "minutes")
