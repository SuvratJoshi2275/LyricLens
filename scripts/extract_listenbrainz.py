import ast
import csv
import hashlib
import json
import os
import re
import subprocess
import tarfile
import time
import unicodedata

from collections import Counter, defaultdict
from pathlib import Path

import pandas as pd


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data/external/listenbrainz"
OUT = ROOT / "data/training_v3/real_interactions"

archive = SOURCE / (
    "listenbrainz-listens-dump-2824-20261202-000003-incremental.tar.zst"
)

OUT.mkdir(parents=True, exist_ok=True)

target = OUT / "listens_2824.csv"
temporary = target.with_suffix(".tmp")
report_path = OUT / "report_2824.json"

if target.exists() or report_path.exists():
    raise FileExistsError("This archive has already been processed.")

salt_path = OUT / ".user_salt"

if not salt_path.exists():
    fd = os.open(salt_path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "wb") as f:
        f.write(os.urandom(32))

salt = salt_path.read_bytes()


def normalize(value):
    text = unicodedata.normalize("NFKC", str(value)).casefold()
    text = text.replace("’", "'")
    return " ".join(text.split())


def parse_artists(value):
    try:
        parsed = ast.literal_eval(str(value))
        if isinstance(parsed, list):
            return [str(a) for a in parsed if a]
    except (ValueError, SyntaxError):
        pass

    return [str(value)]


def spotify_id(info):
    for key in ("spotify_id", "spotify_track_id", "spotify_track_uri"):
        value = info.get(key)

        if isinstance(value, str):
            match = re.fullmatch(
                r"(?:spotify:track:|https://open\.spotify\.com/track/)?"
                r"([A-Za-z0-9]{22})(?:\?.*)?",
                value.strip()
            )

            if match:
                return match.group(1)

    return None


songs = pd.read_csv(
    ROOT / "data/catalogue_v2/songs.csv",
    usecols=["song_id", "song_name", "artist", "genre"]
)

catalogue_ids = set(songs.song_id)
metadata_index = defaultdict(set)

for row in songs.itertuples(index=False):
    artists = parse_artists(row.artist)
    title = normalize(row.song_name)

    if artists:
        metadata_index[(normalize(artists[0]), title)].add(row.song_id)
        metadata_index[(normalize(", ".join(artists)), title)].add(row.song_id)

genre_lookup = dict(zip(songs.song_id, songs.genre))

print("Catalogue songs:", len(songs))
print("Metadata lookup keys:", len(metadata_index))
print("Processing:", archive.name)

stats = Counter()
user_counts = Counter()
genre_counts = Counter()
matched_songs = set()

started = time.perf_counter()

process = subprocess.Popen(
    ["zstd", "-dc", str(archive)],
    stdout=subprocess.PIPE
)

try:
    with (
        tarfile.open(fileobj=process.stdout, mode="r|") as tar,
        temporary.open("w", newline="", encoding="utf-8") as output
    ):
        writer = csv.writer(output)

        writer.writerow([
            "user_id", "song_id", "listened_at",
            "genre", "match_method"
        ])

        for member in tar:
            if not member.isfile() or not member.name.endswith(".listens"):
                continue

            for line in tar.extractfile(member):
                stats["total_records"] += 1

                try:
                    record = json.loads(line)

                    metadata = record.get("track_metadata") or {}
                    info = metadata.get("additional_info") or {}

                    uid = record.get("user_id")
                    timestamp = int(record["timestamp"])

                    if uid is None or timestamp <= 0:
                        stats["invalid"] += 1
                        continue

                    sid = spotify_id(info)
                    method = None

                    if sid:
                        stats["spotify_id_available"] += 1

                    if sid in catalogue_ids:
                        method = "spotify_id"

                    else:
                        key = (
                            normalize(metadata.get("artist_name", "")),
                            normalize(metadata.get("track_name", ""))
                        )

                        matches = metadata_index.get(key, set())

                        if len(matches) == 1:
                            sid = next(iter(matches))
                            method = "artist_title"

                        elif len(matches) > 1:
                            stats["ambiguous"] += 1

                        else:
                            stats["unmatched"] += 1

                    if method is not None:
                        user = hashlib.blake2b(
                            str(uid).encode(),
                            key=salt,
                            digest_size=16
                        ).hexdigest()

                        genre = genre_lookup[sid]

                        writer.writerow([
                            user, sid, timestamp, genre, method
                        ])

                        stats["matched"] += 1
                        stats[method] += 1

                        user_counts[user] += 1
                        genre_counts[genre] += 1
                        matched_songs.add(sid)

                except (ValueError, TypeError, KeyError, AttributeError):
                    stats["invalid"] += 1

                if stats["total_records"] % 500000 == 0:
                    rate = stats["matched"] / stats["total_records"]

                    print(
                        f"Scanned {stats['total_records']:,} | "
                        f"Matched {stats['matched']:,} | "
                        f"Match rate {rate:.2%}",
                        flush=True
                    )

    process.stdout.close()

    if process.wait() != 0:
        raise RuntimeError("Archive decompression failed.")

except BaseException:
    process.stdout.close()

    if process.poll() is None:
        process.terminate()

    process.wait()
    raise

temporary.replace(target)

report = {
    "source": "ListenBrainz",
    "archive": archive.name,
    "synthetic": False,
    "screening": dict(stats),
    "match_rate": stats["matched"] / max(stats["total_records"], 1),
    "unique_users": len(user_counts),
    "unique_songs": len(matched_songs),
    "catalogue_coverage": len(matched_songs) / len(songs),
    "users_with_10_listens": sum(n >= 10 for n in user_counts.values()),
    "users_with_20_listens": sum(n >= 20 for n in user_counts.values()),
    "users_with_50_listens": sum(n >= 50 for n in user_counts.values()),
    "genre_distribution": dict(genre_counts),
    "runtime_minutes": (time.perf_counter() - started) / 60
}

report_path.write_text(json.dumps(report, indent=2))

print("\nExtraction report")
print(json.dumps(report, indent=2))
print("\nSaved:", target)
print("Storage:", round(target.stat().st_size / 1024**2, 2), "MiB")
