"""Stage new songs only; never modify the active catalogue or model."""
import csv, json, math, sqlite3, tempfile, shutil
from collections import Counter
from datetime import datetime
from pathlib import Path
from catalogue_audit_fixed import (ROOT, CATALOG, SOURCES, rows, extract, classify,
    clean_lyrics, digest, pairkey, usable, safe, high, normalize)

TARGET = dict(zip(['Rock','Metal','Electronic','Pop','Country','Hip-Hop','Folk','Punk','Jazz','Reggae','R&B','Soul','Blues','Classical','Funk','Latin'],
                  [5500,5500,5000,5000,4500,4500,4000,3500,4000,3000,4000,3500,3500,3000,750,750]))
STAGING = ROOT / 'data/catalogue_metadata_staging_20261201_203522.csv'
AUDIO = 'danceability energy key loudness mode speechiness acousticness instrumentalness liveness valence tempo duration_ms'.split()
FIELDS = ['song_id','song_name','artist','lyrics','source_genre','genre','niche_genres','source','language','album_name','year','popularity','artist_ids','total_artist_followers','avg_artist_popularity'] + AUDIO

def main():
    assert sum(TARGET.values()) == 60000
    metadata = {r['song_id']:r['proposed_genre'] for r in rows(STAGING)}
    counts = Counter(metadata.values())
    assert len(metadata)==30000 and set(counts)<=set(TARGET)
    quotas = {g:n-counts[g] for g,n in TARGET.items()}
    assert min(quotas.values())>=0 and sum(quotas.values())==30000
    if shutil.disk_usage(ROOT).free < 1024**3: raise RuntimeError('Need at least 1 GiB free for staging')
    stamp=datetime.now().strftime('%Y%m%d_%H%M%S')
    out=ROOT/'data'/f'new_songs_staging_{stamp}.csv'
    report=ROOT/f'expansion_selection_{stamp}.json'
    stats=Counter(); selected=Counter(); artists=Counter(); albums=Counter()
    with tempfile.TemporaryDirectory(prefix='lyriclens_select_') as tmp:
        db=sqlite3.connect(Path(tmp)/'index.sqlite')
        db.execute('PRAGMA cache_size=-16384')
        db.execute('CREATE TABLE keys (kind INTEGER, value TEXT, PRIMARY KEY(kind,value)) WITHOUT ROWID')
        db.execute('CREATE TABLE pool (source INTEGER, rownum INTEGER, genre TEXT, artist TEXT, album TEXT, bucket TEXT, priority REAL, PRIMARY KEY(source,rownum)) WITHOUT ROWID')
        def keys(sid,title,name,lyrics):
            return [(0,sid),(1,pairkey(title,name)),(2,digest(lyrics) if lyrics else '')]
        def remember(ks):
            db.executemany('INSERT OR IGNORE INTO keys VALUES (?,?)',[(k,v) for k,v in ks if v])
        def duplicate(ks):
            return any(v and db.execute('SELECT 1 FROM keys WHERE kind=? AND value=?',(k,v)).fetchone() for k,v in ks)
        existing=set()
        for r in rows(CATALOG):
            sid,title,name,lyrics,raw,tags=extract(r); existing.add(sid)
            remember(keys(sid,title,name,clean_lyrics(lyrics)))
            artists[metadata[sid],name]+=1
        assert existing==set(metadata)
        db.commit()
        print('Quotas:',quotas,flush=True)
        for si,(source,path) in enumerate(SOURCES):
            for i,r in enumerate(rows(path),1):
                if i%50000==0: db.commit(); print(source,i,dict(stats),flush=True)
                sid,title,name,lyrics,raw,tags=extract(r)
                g,conflict=classify(raw,tags)
                if g not in quotas or not all(usable(x) for x in (sid,title,name,lyrics)): stats['invalid']+=1; continue
                cleaned=clean_lyrics(lyrics)
                if len(cleaned.split())<20: stats['short']+=1; continue
                if high(r): stats['instrumental_review']+=1; continue
                if conflict: stats['genre_conflict']+=1; continue
                lang=normalize(r.get('language'))
                if lang and lang!='en': stats['non_english_deferred']+=1; continue
                ks=keys(sid,title,name,cleaned)
                if duplicate(ks): stats['duplicate']+=1; continue
                remember(ks)
                album=normalize(r.get('album_name') or r.get('track_album_name'))
                year=safe(r.get('year') or r.get('track_album_release_date'))[:4]
                decade=str(int(year)//10*10) if year.isdigit() else 'unknown'
                try: pop=float(r.get('popularity') or r.get('track_popularity') or 0)
                except ValueError: pop=0
                if not math.isfinite(pop): pop=0
                tier='low' if pop<15 else 'mid' if pop<40 else 'high'
                bucket=decade+'|'+tier
                # Deterministic random ordering, modest preference for known popularity.
                u=(int(digest(sid)[:12],16)+1)/(16**12+1)
                priority=-math.log(u)/(1+min(100,max(0,pop))/100)
                db.execute('INSERT INTO pool VALUES (?,?,?,?,?,?,?)',(si,i,g,name,album,bucket,priority))
                stats['pool']+=1
            db.commit()
        db.execute('CREATE INDEX pool_rank ON pool(genre,priority)')
        chosen={}
        for g,q in quotas.items():
            # Round-robin across decade/popularity strata; cap additions per artist and album.
            buckets={b:iter(db.execute('SELECT source,rownum,artist,album FROM pool WHERE genre=? AND bucket=? ORDER BY priority',(g,b))) for (b,) in db.execute('SELECT DISTINCT bucket FROM pool WHERE genre=?',(g,))}
            added=Counter()
            while buckets and selected[g]<q:
                for b in list(buckets):
                    if selected[g]>=q: break
                    for si,i,a,album in buckets[b]:
                        if added[a]>=20 or (album and albums[g,a,album]>=3): continue
                        chosen[si,i]=g; added[a]+=1; albums[g,a,album]+=1; selected[g]+=1; break
                    else: del buckets[b]
            print(g,selected[g],'/',q,flush=True)
        db.close()
        # Re-read sources and write only chosen rows, preserving raw lyrics and metadata.
        with out.open('x',encoding='utf-8',newline='') as f:
            w=csv.DictWriter(f,fieldnames=FIELDS); w.writeheader(); written=Counter()
            for si,(source,path) in enumerate(SOURCES):
                for i,r in enumerate(rows(path),1):
                    g=chosen.get((si,i))
                    if not g: continue
                    sid,title,name,lyrics,raw,tags=extract(r)
                    record={k:safe(r.get(k)) for k in AUDIO+['artist_ids','total_artist_followers','avg_artist_popularity']}
                    record.update(song_id=sid,song_name=safe(title),artist=safe(r.get('artists') or r.get('track_artist')),lyrics=safe(lyrics),source_genre=raw,genre=g,niche_genres=json.dumps(sorted(tags)),source=source,language=safe(r.get('language')) or 'unlabelled',album_name=safe(r.get('album_name') or r.get('track_album_name')),year=safe(r.get('year') or r.get('track_album_release_date'))[:4],popularity=safe(r.get('popularity') or r.get('track_popularity')))
                    w.writerow(record); written[g]+=1
        assert written==selected
    result={'targets':TARGET,'existing':dict(counts),'quotas':quotas,'selected':dict(selected),'shortfalls':{g:q-selected[g] for g,q in quotas.items()},'screening':dict(stats),'staging_file':str(out),'total_selected':sum(selected.values())}
    with report.open('x') as f: json.dump(result,f,indent=2)
    print(json.dumps(result,indent=2)); print('Report:',report)
    if sum(selected.values())!=30000: print('SHORTFALL: review report before proceeding; no automatic quota redistribution.')

if __name__=='__main__': main()
