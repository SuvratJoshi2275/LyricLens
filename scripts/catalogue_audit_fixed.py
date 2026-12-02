import csv, sys, ast, json, shutil, hashlib, sqlite3, tempfile, unicodedata
from pathlib import Path
from collections import Counter
from datetime import datetime
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'src/evaluation'))
from preprocess import clean_lyrics
csv.field_size_limit(sys.maxsize)
CATALOG = ROOT / 'data/final_songs_FIXED.csv'
SOURCES = [('primary', Path.home() / 'Downloads/archive-3/songs.csv'), ('secondary', ROOT / 'data/B/spotify_songs.csv')]
GENRES = 'Rock,Pop,Electronic,Folk,Country,Hip-Hop,R&B,Jazz,Blues,Classical,Metal,Punk,Reggae,Soul,Funk,Latin'.split(',')
ALIASES = {g.casefold():g for g in GENRES}
ALIASES.update({'rap':'Hip-Hop','hip hop':'Hip-Hop','edm':'Electronic','rnb':'R&B'})
RULES = {
'Metal': ('Rock', 'metal,heavy metal,death metal,black metal,progressive metal,power metal,thrash metal,metalcore,doom metal,nu metal,deathcore,symphonic metal,groove metal,alternative metal,gothic metal,industrial metal,glam metal,speed metal,sludge metal'),
'Punk': ('Rock,Pop','punk,punk rock,hardcore punk,skate punk,pop punk,proto-punk'),
'Reggae': ('Folk,Pop,Rock,R&B','reggae,roots reggae,dancehall,ragga,rocksteady,dub,lovers rock'),
'Soul': ('R&B,Blues,Pop','soul,classic soul,neo soul,northern soul,retro soul,philly soul'),
'Funk': ('R&B,Pop','funk,p-funk,classic funk'),
'Latin': ('Pop,Folk,Electronic,Hip-Hop','latin,latin pop,salsa,bachata,merengue,reggaeton,cumbia')}
RULES = {g:(set(p.split(',')),set(t.split(','))) for g,(p,t) in RULES.items()}
def safe(v):
    return str(v or '').encode('utf-8',errors='replace').decode('utf-8')
def normalize(v):
    return ' '.join(unicodedata.normalize('NFKC',safe(v)).casefold().split())
def parse_list(v):
    t=safe(v).strip()
    if not t:return []
    try:
        p=ast.literal_eval(t)
        if isinstance(p,(list,tuple)):return [safe(x) for x in p]
    except (ValueError,SyntaxError):pass
    return [t]
def digest(v):return hashlib.sha256(safe(v).encode('utf-8')).hexdigest()
def usable(v):return normalize(v) not in {'','none','nan','null','[]','unknown'}
def extract(r):
    sid=safe(r.get('song_id') or r.get('id') or r.get('track_id')).strip()
    title=r.get('song_name') or r.get('name') or r.get('track_name') or ''
    artist=r.get('artist') or r.get('artists') or r.get('track_artist') or ''
    a=parse_list(artist); name=normalize(a[0]) if a else ''
    lyrics=r.get('lyrics') or r.get('clean_lyrics') or ''
    genre=r.get('genre') or r.get('playlist_genre') or ''
    tags={normalize(x) for x in parse_list(r.get('niche_genres') or r.get('playlist_subgenre')) if usable(x)}
    return sid,title,name,lyrics,genre,tags
def classify(raw,tags):
    base=ALIASES.get(normalize(raw),'Unknown')
    matches=[g for g,(p,t) in RULES.items() if base in p and tags&t]
    return (matches[0] if len(matches)==1 else base),len(matches)>1
def high(r):
    try:return float(r.get('instrumentalness',''))>=.8
    except (ValueError,TypeError):return False
def rows(path):
    with path.open(encoding='utf-8-sig',newline='') as f:yield from csv.DictReader(f)
def pairkey(title,name):return digest(json.dumps([normalize(title),name],ensure_ascii=False)) if usable(title) and usable(name) else ''
def main():
    for p in [CATALOG]+[p for _,p in SOURCES]:
        if not p.is_file():raise FileNotFoundError(p)
    print('Free disk space:',round(shutil.disk_usage(ROOT).free/1024**3,2),'GiB',flush=True)
    report={'catalogue':{},'sources':{}}
    current=Counter(); projected=Counter(); candidates=Counter(); stats=Counter()
    with tempfile.TemporaryDirectory(prefix='lyriclens_audit_') as tmp:
        path=Path(tmp)/'audit.sqlite'; db=sqlite3.connect(path)
        try:
            db.execute('PRAGMA cache_size=-16384'); db.execute('PRAGMA temp_store=FILE')
            for t in ('ids','pairs','lyrics'):db.execute(f'CREATE TABLE {t}(value TEXT PRIMARY KEY, origin TEXT NOT NULL) WITHOUT ROWID')
            db.execute('CREATE TABLE candidate_artists(genre TEXT, artist TEXT, PRIMARY KEY(genre,artist)) WITHOUT ROWID')
            def lookup(t,k):
                if not k:return None
                r=db.execute(f'SELECT origin FROM {t} WHERE value=?',(k,)).fetchone()
                return r[0] if r else None
            def remember(t,k,o):
                if k:db.execute(f'INSERT OR IGNORE INTO {t} VALUES (?,?)',(k,o))
            print('INDEXING EXISTING CATALOGUE',flush=True)
            for r in rows(CATALOG):
                stats['rows']+=1
                sid,title,name,lyrics,raw,tags=extract(r); cleaned=clean_lyrics(lyrics)
                keys={'ids':sid,'pairs':pairkey(title,name),'lyrics':digest(cleaned) if cleaned else ''}
                for t,k in keys.items():
                    if lookup(t,k):stats['duplicate_'+{'ids':'id','pairs':'pair','lyrics':'lyrics'}[t]+'_rows']+=1
                    remember(t,k,'catalogue')
                current[raw]+=1; g,c=classify(raw,tags); projected[g]+=1
                stats['genre_conflicts']+=c; stats['high_instrumentalness']+=high(r)
                stats['rows_with_instrumentalness']+=usable(r.get('instrumentalness'))
                stats['short_cleaned_lyrics']+=len(cleaned.split())<20; stats['rows_with_subgenres']+=bool(tags)
            db.commit(); report['catalogue']={'statistics':dict(stats),'current_genres':dict(current),'provisional_genres':dict(projected)}; print(dict(stats),flush=True)
            for source,p in SOURCES:
                print('SCANNING:',p,flush=True); stats=Counter(); eligible=Counter(); conflicts=Counter(); instrumental=Counter(); languages=Counter()
                for r in rows(p):
                    stats['rows']+=1
                    if stats['rows']%25000==0:
                        db.commit(); print(f"Scanned: {stats['rows']:,} | Eligible: {stats['eligible']:,}",flush=True)
                    sid,title,name,lyrics,raw,tags=extract(r)
                    if not all(usable(x) for x in (sid,title,name,lyrics)):
                        stats['missing_required_fields']+=1; continue
                    g,c=classify(raw,tags)
                    if g=='Unknown':stats['unknown_genre']+=1; continue
                    cleaned=clean_lyrics(lyrics)
                    if len(cleaned.split())<20:stats['short_cleaned_lyrics']+=1; continue
                    keys={'ids':sid,'pairs':pairkey(title,name),'lyrics':digest(cleaned)}
                    matches={t:lookup(t,k) for t,k in keys.items()}
                    for t,o in matches.items():
                        if o:
                            kind={'ids':'id','pairs':'pair','lyrics':'lyrics'}[t]; stats[f'duplicate_{kind}']+=1; stats[f'duplicate_{kind}_vs_{o}']+=1
                    if any(matches.values()):
                        stats['duplicate_any']+=1; stats['duplicate_vs_catalogue' if 'catalogue' in matches.values() else 'duplicate_vs_raw_sources']+=1; continue
                    if c:conflicts[g]+=1; stats['genre_conflicts']+=1
                    if high(r):instrumental[g]+=1; stats['high_instrumentalness']+=1
                    for t,k in keys.items():remember(t,k,source)
                    db.execute('INSERT OR IGNORE INTO candidate_artists VALUES (?,?)',(g,name))
                    eligible[g]+=1; candidates[g]+=1; stats['eligible']+=1; languages[safe(r.get('language') or 'unlabelled')]+=1
                db.commit(); report['sources'][source]={'path':str(p),'statistics':dict(stats),'eligible_by_genre':dict(eligible),'genre_conflicts':dict(conflicts),'high_instrumentalness_by_genre':dict(instrumental),'eligible_languages':dict(languages)}; print('COMPLETED:',source,dict(stats),flush=True)
            report['unique_candidates_by_genre']={g:candidates[g] for g in GENRES}
            report['candidate_artist_diversity']=dict(db.execute('SELECT genre,COUNT(*) FROM candidate_artists GROUP BY genre'))
            report['temporary_index_size_MiB']=round(path.stat().st_size/1024**2,2)
        finally:db.close()
    print(f"{'Genre':<15}{'Current':>10}{'Projected':>12}{'New unique':>14}")
    for g in GENRES:print(f'{g:<15}{current[g]:>10,}{projected[g]:>12,}{candidates[g]:>14,}')
    output=ROOT/('catalogue_audit_'+datetime.now().strftime('%Y%m%d_%H%M%S')+'.json')
    with output.open('x',encoding='utf-8') as f:json.dump(report,f,indent=2,ensure_ascii=True)
    print('Total eligible candidates:',sum(candidates.values())); print('Temporary SQLite index removed.'); print('Report saved:',output); print('AUDIT COMPLETE')
if __name__=='__main__':main()
