from pathlib import Path
import time
import duckdb

root = Path(__file__).resolve().parents[1]
source = root / "data/training_v3/real_interactions"
output = root / "data/training_v3/consolidated"

output.mkdir(parents=True, exist_ok=True)

files = sorted(source.glob("listens_*.csv"))
assert len(files) == 15, f"Expected 15 CSVs, found {len(files)}"

start = time.perf_counter()

db = duckdb.connect(str(output / "listening_history.duckdb"))
db.execute("SET memory_limit = '2GB'")
db.execute("SET threads = 4")
db.execute("SET preserve_insertion_order = false")
db.execute("SET TimeZone = 'UTC'")

print("Input files:", len(files))
print("Reading listening histories...")

db.execute("""
    CREATE OR REPLACE TABLE raw_events AS
    SELECT
        user_id,
        song_id,
        listened_at,
        genre,
        match_method
    FROM read_csv_auto(?, all_varchar=true)
""", [[str(f) for f in files]])

raw_count = db.execute("""
    SELECT COUNT(*) FROM raw_events
""").fetchone()[0]

assert raw_count == 9495397, raw_count

print("Raw events:", f"{raw_count:,}")

# Support both Unix timestamps and datetime strings.
db.execute("""
    CREATE OR REPLACE TABLE parsed_events AS
    SELECT
        user_id,
        song_id,
        CASE
            WHEN TRY_CAST(listened_at AS BIGINT)
                 BETWEEN 0 AND 4102444800
            THEN to_timestamp(
                TRY_CAST(listened_at AS BIGINT)
            )
            ELSE TRY_CAST(listened_at AS TIMESTAMPTZ)
        END AS listened_at,
        genre,
        match_method
    FROM raw_events
""")

invalid = db.execute("""
    SELECT COUNT(*)
    FROM parsed_events
    WHERE user_id IS NULL
       OR song_id IS NULL
       OR listened_at IS NULL
       OR genre IS NULL
       OR trim(user_id) = ''
       OR trim(song_id) = ''
""").fetchone()[0]

print("Invalid records:", invalid)

assert invalid == 0, "Inspect invalid records before proceeding."

print("Removing duplicate listening events...")

db.execute("""
    CREATE OR REPLACE TABLE listens AS
    SELECT
        user_id,
        song_id,
        listened_at,
        MIN(genre) AS genre,
        CASE
            WHEN bool_or(match_method = 'spotify_id')
            THEN 'spotify_id'
            ELSE 'artist_title'
        END AS match_method
    FROM parsed_events
    GROUP BY user_id, song_id, listened_at
""")

clean_count = db.execute("""
    SELECT COUNT(*) FROM listens
""").fetchone()[0]

print("Clean events:", f"{clean_count:,}")
print("Duplicates removed:", f"{raw_count - clean_count:,}")

# Keep the full event history for temporal splitting.
db.execute("""
    CREATE OR REPLACE TABLE user_song_pairs AS
    SELECT
        user_id,
        song_id,
        COUNT(*) AS play_count,
        MIN(listened_at) AS first_listen,
        MAX(listened_at) AS last_listen
    FROM listens
    GROUP BY user_id, song_id
""")

db.execute("""
    CREATE OR REPLACE TABLE listener_stats AS
    SELECT
        user_id,
        COUNT(*) AS unique_songs,
        SUM(play_count) AS total_listens,
        MIN(first_listen) AS first_listen,
        MAX(last_listen) AS last_listen
    FROM user_song_pairs
    GROUP BY user_id
""")

users, songs, pairs = db.execute("""
    SELECT
        COUNT(DISTINCT user_id),
        COUNT(DISTINCT song_id),
        COUNT(*)
    FROM user_song_pairs
""").fetchone()

print("\nDATASET SUMMARY")
print("Unique listeners:", f"{users:,}")
print("Unique songs:", f"{songs:,}")
print("Unique user-song pairs:", f"{pairs:,}")
print("Catalogue coverage:", round(songs / 59959 * 100, 2), "%")
print("Average plays per pair:", round(clean_count / pairs, 2))

print("\nLISTENING HISTORY")

print(db.execute("""
    SELECT
        MIN(listened_at) AS earliest,
        MAX(listened_at) AS latest
    FROM listens
""").df().to_string(index=False))

print("\nLISTENER ACTIVITY")

print(db.execute("""
    SELECT
        MIN(unique_songs) AS minimum,
        ROUND(AVG(unique_songs), 2) AS mean,
        MEDIAN(unique_songs) AS median,
        quantile_cont(unique_songs, 0.90) AS p90,
        quantile_cont(unique_songs, 0.95) AS p95,
        quantile_cont(unique_songs, 0.99) AS p99,
        MAX(unique_songs) AS maximum
    FROM listener_stats
""").df().to_string(index=False))

print("\nUSER FILTERING OPTIONS")

for threshold in [5, 10, 20, 30, 50, 100]:
    result = db.execute("""
        SELECT
            COUNT(*),
            SUM(unique_songs),
            SUM(total_listens)
        FROM listener_stats
        WHERE unique_songs >= ?
    """, [threshold]).fetchone()

    print(
        f"Min songs: {threshold:3d} | "
        f"Users: {result[0]:,} | "
        f"Pairs: {result[1]:,} | "
        f"Events: {result[2]:,}"
    )

print("\nLISTENER CONCENTRATION")

for fraction in [0.01, 0.05, 0.10]:
    n = max(1, round(users * fraction))

    events, unique_pairs = db.execute("""
        SELECT SUM(total_listens), SUM(unique_songs)
        FROM (
            SELECT *
            FROM listener_stats
            ORDER BY total_listens DESC
            LIMIT ?
        )
    """, [n]).fetchone()

    print(
        f"Top {fraction:.0%} listeners | "
        f"Event share: {events / clean_count:.2%} | "
        f"Pair share: {unique_pairs / pairs:.2%}"
    )

print("\nMATCHING METHODS")

print(db.execute("""
    SELECT match_method, COUNT(*) AS events
    FROM listens
    GROUP BY match_method
    ORDER BY events DESC
""").df().to_string(index=False))

print("\nGENRE COVERAGE")

print(db.execute("""
    SELECT
        genre,
        COUNT(*) AS events,
        COUNT(DISTINCT user_id) AS listeners,
        COUNT(DISTINCT song_id) AS songs
    FROM listens
    GROUP BY genre
    ORDER BY events DESC
""").df().to_string(index=False))

# Intermediate tables are no longer needed.
db.execute("DROP TABLE raw_events")
db.execute("DROP TABLE parsed_events")
db.execute("CHECKPOINT")
db.close()

print("\nRuntime:", round((time.perf_counter() - start) / 60, 2), "minutes")
print("Output:", output)
print("Dataset consolidation complete.")
