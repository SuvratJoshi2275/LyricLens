import type {
  CatalogueInfo,
  HealthStatus,
  RecommendationItem,
  RecommendationResponse,
  Song,
} from '../types/api';

interface PreviewCatalogueEntry extends Song {
  /** Internal preview-only lexical/thematic tags used strictly in opt-in Development Preview Mode. */
  _tags: string[];
  _moods: string[];
  _themes: string[];
}

/**
 * Isolated Development Preview Mode fixture catalogue.
 *
 * IMPORTANT:
 * - Never used when Live Backend Mode is active.
 * - Never silently substituted on network failure.
 * - Exists solely so the complete UI and cross-genre discovery flows
 *   can be inspected in hosted preview environments where 127.0.0.1:8000 is unreachable.
 */
const PREVIEW_CATALOGUE: PreviewCatalogueEntry[] = [
  {
    song_id: '1ARuBQQanRmhqgUcombg3g',
    title: 'Brain Damage',
    artist: 'Pink Floyd',
    genre: 'Rock',
    subgenre: 'Progressive Rock',
    cold_start: false,
    dominant_emotion: 'Melancholic',
    emotions: ['Melancholic', 'Anxious'],
    themes: ['Existentialism', 'Identity', 'Loneliness'],
    _tags: ['existential', 'mind', 'alienation', 'sanity', 'moon', 'loneliness', 'identity', 'pressure', 'progressive'],
    _moods: ['melancholic', 'anxious', 'nostalgic'],
    _themes: ['existentialism', 'identity', 'loneliness', 'self-reflection'],
  },
  {
    song_id: '0s9iofqbQdsmWZQJ1TZh1c',
    title: "The Hero's Return",
    artist: 'Pink Floyd',
    genre: 'Rock',
    subgenre: 'Progressive Rock',
    cold_start: false,
    dominant_emotion: 'Melancholic',
    emotions: ['Melancholic', 'Sad'],
    themes: ['Loss and grief', 'Memories', 'Guilt and regret'],
    _tags: ['memory', 'war', 'regret', 'haunted', 'silence', 'grief', 'return'],
    _moods: ['melancholic', 'sad', 'nostalgic'],
    _themes: ['loss-and-grief', 'guilt-and-regret', 'memories', 'social-commentary'],
  },
  {
    song_id: '3ZFTkvIE7kyPt6Nu3PEa7V',
    title: 'Time',
    artist: 'Pink Floyd',
    genre: 'Rock',
    subgenre: 'Progressive Rock',
    cold_start: false,
    dominant_emotion: 'Anxious',
    emotions: ['Anxious', 'Melancholic'],
    themes: ['Existentialism', 'Guilt and regret', 'Self-reflection'],
    _tags: ['time', 'regret', 'aging', 'existential', 'wasted', 'reflection', 'mortality'],
    _moods: ['anxious', 'melancholic', 'nostalgic'],
    _themes: ['existentialism', 'guilt-and-regret', 'self-reflection', 'memories'],
  },
  {
    song_id: '4fK6E2UywZTJIa5kWnCD6x',
    title: 'River Man',
    artist: 'Nick Drake',
    genre: 'Folk',
    subgenre: 'Chamber Folk',
    cold_start: false,
    dominant_emotion: 'Melancholic',
    emotions: ['Melancholic', 'Calm'],
    themes: ['Existentialism', 'Loneliness', 'Self-reflection'],
    _tags: ['river', 'time', 'existential', 'quiet', 'solitude', 'melancholy', 'reflection', 'autumn'],
    _moods: ['melancholic', 'calm', 'sad', 'nostalgic'],
    _themes: ['existentialism', 'loneliness', 'self-reflection', 'spirituality'],
  },
  {
    song_id: '5ChkMS8OtdzJeqyybCc9R5',
    title: 'The Sound of Silence',
    artist: 'Simon & Garfunkel',
    genre: 'Folk',
    subgenre: 'Folk Rock',
    cold_start: false,
    dominant_emotion: 'Melancholic',
    emotions: ['Melancholic', 'Calm'],
    themes: ['Loneliness', 'Social commentary', 'Existentialism'],
    _tags: ['silence', 'isolation', 'alienation', 'existential', 'crowds', 'loneliness', 'society'],
    _moods: ['melancholic', 'calm', 'sad'],
    _themes: ['loneliness', 'social-commentary', 'existentialism', 'self-reflection'],
  },
  {
    song_id: '2K87XMYnUMqLcX3zvtAF4G',
    title: 'Casimir Pulaski Day',
    artist: 'Sufjan Stevens',
    genre: 'Folk',
    subgenre: 'Indie Folk',
    cold_start: true,
    dominant_emotion: 'Sad',
    emotions: ['Sad', 'Nostalgic'],
    themes: ['Loss and grief', 'Spirituality', 'Memories'],
    _tags: ['grief', 'loss', 'faith', 'memory', 'tenderness', 'growing apart', 'mourning'],
    _moods: ['sad', 'nostalgic', 'melancholic'],
    _themes: ['loss-and-grief', 'spirituality', 'memories', 'love'],
  },
  {
    song_id: '5UWwZ5all5PKB6n7Y6y6Q8',
    title: 'Lateralus',
    artist: 'Tool',
    genre: 'Metal',
    subgenre: 'Progressive Metal',
    cold_start: false,
    dominant_emotion: 'Motivational',
    emotions: ['Motivational', 'Defiant'],
    themes: ['Existentialism', 'Self-reflection', 'Spirituality'],
    _tags: ['spiral', 'consciousness', 'existential', 'overthinking', 'transcendence', 'identity', 'awakening'],
    _moods: ['motivational', 'defiant', 'euphoric'],
    _themes: ['existentialism', 'self-reflection', 'spirituality', 'identity'],
  },
  {
    song_id: '2zYzyRzz6pRmhPzyfMEC8s',
    title: 'Fade to Black',
    artist: 'Metallica',
    genre: 'Metal',
    subgenre: 'Thrash Metal',
    cold_start: false,
    dominant_emotion: 'Sad',
    emotions: ['Sad', 'Melancholic'],
    themes: ['Loneliness', 'Existentialism', 'Loss and grief'],
    _tags: ['emptiness', 'loneliness', 'despair', 'existential', 'goodbye', 'isolation', 'shadow'],
    _moods: ['sad', 'melancholic', 'anxious'],
    _themes: ['loneliness', 'existentialism', 'loss-and-grief', 'struggle'],
  },
  {
    song_id: '1M4q6x8j2t4n5v7w9y1z3a',
    title: 'Windowpane',
    artist: 'Opeth',
    genre: 'Metal',
    subgenre: 'Progressive Metal',
    cold_start: true,
    dominant_emotion: 'Melancholic',
    emotions: ['Melancholic', 'Calm'],
    themes: ['Loneliness', 'Memories', 'Self-reflection'],
    _tags: ['ghost', 'window', 'memory', 'melancholy', 'reflection', 'solitude', 'passing'],
    _moods: ['melancholic', 'calm', 'nostalgic'],
    _themes: ['loneliness', 'memories', 'self-reflection', 'existentialism'],
  },
  {
    song_id: '7KXjTSCq5nL1LoYtL7XAwS',
    title: 'Sing About Me, I’m Dying of Thirst',
    artist: 'Kendrick Lamar',
    genre: 'Hip-Hop',
    subgenre: 'Conscious Hip-Hop',
    cold_start: false,
    dominant_emotion: 'Melancholic',
    emotions: ['Melancholic', 'Sad'],
    themes: ['Existentialism', 'Guilt and regret', 'Social commentary'],
    _tags: ['mortality', 'legacy', 'regret', 'grief', 'storytelling', 'existential', 'redemption', 'struggle'],
    _moods: ['melancholic', 'sad', 'anxious'],
    _themes: ['existentialism', 'guilt-and-regret', 'social-commentary', 'loss-and-grief', 'struggle'],
  },
  {
    song_id: '0eGsygTp906u18L0Oimnem',
    title: 'N.Y. State of Mind',
    artist: 'Nas',
    genre: 'Hip-Hop',
    subgenre: 'East Coast Hip-Hop',
    cold_start: false,
    dominant_emotion: 'Anxious',
    emotions: ['Anxious', 'Defiant'],
    themes: ['Struggle', 'Social commentary', 'Identity'],
    _tags: ['street', 'survival', 'paranoia', 'city', 'ambition', 'struggle', 'rebellion'],
    _moods: ['anxious', 'defiant', 'angry'],
    _themes: ['struggle', 'social-commentary', 'identity', 'ambition'],
  },
  {
    song_id: '3a1lNhkSLSkpJE4MSHpDu9',
    title: 'Accordion',
    artist: 'Madvillain',
    genre: 'Hip-Hop',
    subgenre: 'Abstract Hip-Hop',
    cold_start: true,
    dominant_emotion: 'Calm',
    emotions: ['Calm', 'Defiant'],
    themes: ['Identity', 'Self-reflection', 'Ambition'],
    _tags: ['abstract', 'mask', 'identity', 'craft', 'underground', 'irony'],
    _moods: ['calm', 'defiant', 'nostalgic'],
    _themes: ['identity', 'self-reflection', 'ambition', 'rebellion'],
  },
  {
    song_id: '4v52NDCoat0dqmGHwPL3fm',
    title: 'Strange Fruit',
    artist: 'Billie Holiday',
    genre: 'Jazz',
    subgenre: 'Vocal Jazz',
    cold_start: false,
    dominant_emotion: 'Sad',
    emotions: ['Sad', 'Angry'],
    themes: ['Social commentary', 'Loss and grief'],
    _tags: ['injustice', 'protest', 'sorrow', 'history', 'social', 'mourning'],
    _moods: ['sad', 'angry', 'melancholic'],
    _themes: ['social-commentary', 'loss-and-grief', 'rebellion'],
  },
  {
    song_id: '1Y373MqadDRtclJNdnUXVc',
    title: 'Blue in Green',
    artist: 'Miles Davis',
    genre: 'Jazz',
    subgenre: 'Modal Jazz',
    cold_start: false,
    dominant_emotion: 'Calm',
    emotions: ['Calm', 'Melancholic'],
    themes: ['Loneliness', 'Memories', 'Self-reflection'],
    _tags: ['midnight', 'quiet', 'solitude', 'blue', 'nostalgia', 'contemplation', 'calm'],
    _moods: ['calm', 'melancholic', 'nostalgic'],
    _themes: ['loneliness', 'memories', 'self-reflection', 'love'],
  },
  {
    song_id: '62bOmKYxYg7dhrC6gH9vFn',
    title: 'My Favorite Things',
    artist: 'John Coltrane',
    genre: 'Jazz',
    subgenre: 'Spiritual Jazz',
    cold_start: true,
    dominant_emotion: 'Hopeful',
    emotions: ['Hopeful', 'Euphoric'],
    themes: ['Freedom', 'Spirituality', 'Memories'],
    _tags: ['freedom', 'transcendence', 'improvisation', 'wonder', 'hope', 'spiritual'],
    _moods: ['hopeful', 'euphoric', 'calm'],
    _themes: ['freedom', 'spirituality', 'memories'],
  },
  {
    song_id: '5sICkBXVmaCQk5aISGR3x1',
    title: 'The Thrill Is Gone',
    artist: 'B.B. King',
    genre: 'Blues',
    subgenre: 'Electric Blues',
    cold_start: false,
    dominant_emotion: 'Melancholic',
    emotions: ['Melancholic', 'Sad'],
    themes: ['Heartbreak', 'Freedom', 'Guilt and regret'],
    _tags: ['heartbreak', 'growing apart', 'moving on', 'freedom', 'ache', 'distance', 'goodbye'],
    _moods: ['melancholic', 'sad', 'defiant'],
    _themes: ['heartbreak', 'freedom', 'guilt-and-regret', 'loneliness'],
  },
  {
    song_id: '2tUBqZG2AbRi7Q0BIrVrEj',
    title: 'Cross Road Blues',
    artist: 'Robert Johnson',
    genre: 'Blues',
    subgenre: 'Delta Blues',
    cold_start: true,
    dominant_emotion: 'Anxious',
    emotions: ['Anxious', 'Sad'],
    themes: ['Struggle', 'Existentialism', 'Loneliness'],
    _tags: ['crossroads', 'fate', 'existential', 'darkness', 'wandering', 'struggle', 'loneliness'],
    _moods: ['anxious', 'sad', 'melancholic'],
    _themes: ['struggle', 'existentialism', 'loneliness', 'spirituality'],
  },
  {
    song_id: '6VRghJeP6I0w1t9M4f2h8N',
    title: 'Teardrop',
    artist: 'Massive Attack',
    genre: 'Electronic',
    subgenre: 'Trip-Hop',
    cold_start: false,
    dominant_emotion: 'Calm',
    emotions: ['Calm', 'Melancholic'],
    themes: ['Love', 'Loss and grief', 'Existentialism'],
    _tags: ['heartbeat', 'fragile', 'existential', 'water', 'calm', 'tenderness', 'memory'],
    _moods: ['calm', 'melancholic', 'romantic'],
    _themes: ['love', 'loss-and-grief', 'existentialism', 'self-reflection'],
  },
  {
    song_id: '2cGxRwrMyEAp8dEbuZaVv6',
    title: 'Instant Crush',
    artist: 'Daft Punk, Julian Casablancas',
    genre: 'Electronic',
    subgenre: 'Synth-Pop',
    cold_start: false,
    dominant_emotion: 'Nostalgic',
    emotions: ['Nostalgic', 'Melancholic'],
    themes: ['Heartbreak', 'Love', 'Memories'],
    _tags: ['growing apart', 'distance', 'longing', 'nostalgia', 'heartbreak', 'friendship', 'unspoken'],
    _moods: ['nostalgic', 'melancholic', 'romantic'],
    _themes: ['heartbreak', 'love', 'memories', 'friendship'],
  },
  {
    song_id: '5f8eCNwTlr0RJopE9vQ6mB',
    title: 'Archangel',
    artist: 'Burial',
    genre: 'Electronic',
    subgenre: 'UK Garage',
    cold_start: true,
    dominant_emotion: 'Melancholic',
    emotions: ['Melancholic', 'Nostalgic'],
    themes: ['Loneliness', 'Love', 'Memories'],
    _tags: ['night', 'rain', 'city', 'loneliness', 'devotion', 'memory', 'ghostly'],
    _moods: ['melancholic', 'nostalgic', 'calm'],
    _themes: ['loneliness', 'love', 'memories', 'spirituality'],
  },
  {
    song_id: '0VjIjW4GlUZAMYd2vXMi3b',
    title: 'Running Up That Hill',
    artist: 'Kate Bush',
    genre: 'Pop',
    subgenre: 'Art Pop',
    cold_start: false,
    dominant_emotion: 'Defiant',
    emotions: ['Defiant', 'Hopeful'],
    themes: ['Love', 'Heartbreak', 'Identity'],
    _tags: ['empathy', 'understanding', 'growing apart', 'bargain', 'love', 'longing', 'struggle'],
    _moods: ['defiant', 'hopeful', 'melancholic', 'euphoric'],
    _themes: ['love', 'heartbreak', 'identity', 'struggle'],
  },
  {
    song_id: '3CRDbSIZ4r5MsZ0YwxuEkn',
    title: 'Dancing on My Own',
    artist: 'Robyn',
    genre: 'Pop',
    subgenre: 'Electropop',
    cold_start: false,
    dominant_emotion: 'Sad',
    emotions: ['Sad', 'Euphoric'],
    themes: ['Heartbreak', 'Loneliness'],
    _tags: ['heartbreak', 'alone', 'dancefloor', 'unrequited', 'loneliness', 'catharsis'],
    _moods: ['sad', 'euphoric', 'melancholic'],
    _themes: ['heartbreak', 'loneliness', 'love'],
  },
  {
    song_id: '4cOdK2wGLETKBW3PvgPWqT',
    title: 'Ribs',
    artist: 'Lorde',
    genre: 'Pop',
    subgenre: 'Art Pop',
    cold_start: true,
    dominant_emotion: 'Nostalgic',
    emotions: ['Nostalgic', 'Anxious'],
    themes: ['Memories', 'Friendship', 'Existentialism'],
    _tags: ['growing up', 'aging', 'nostalgia', 'friendship', 'youth', 'time', 'fear'],
    _moods: ['nostalgic', 'anxious', 'euphoric'],
    _themes: ['memories', 'friendship', 'existentialism', 'identity'],
  },
  {
    song_id: '3xKsf9qdS1CyvXSMEid6g8',
    title: 'Pink + White',
    artist: 'Frank Ocean',
    genre: 'R&B',
    subgenre: 'Alternative R&B',
    cold_start: false,
    dominant_emotion: 'Nostalgic',
    emotions: ['Nostalgic', 'Calm'],
    themes: ['Memories', 'Love', 'Spirituality'],
    _tags: ['memory', 'grace', 'mortality', 'summer', 'calm', 'reflection', 'love'],
    _moods: ['nostalgic', 'calm', 'romantic', 'hopeful'],
    _themes: ['memories', 'love', 'spirituality', 'self-reflection'],
  },
  {
    song_id: '1f3yAtsJtY87CTmM8RLnxf',
    title: 'Cranes in the Sky',
    artist: 'Solange',
    genre: 'R&B',
    subgenre: 'Neo-Soul',
    cold_start: false,
    dominant_emotion: 'Melancholic',
    emotions: ['Melancholic', 'Anxious'],
    themes: ['Self-reflection', 'Struggle', 'Loneliness'],
    _tags: ['escape', 'avoidance', 'grief', 'metal clouds', 'healing', 'self-reflection', 'loneliness'],
    _moods: ['melancholic', 'anxious', 'calm'],
    _themes: ['self-reflection', 'struggle', 'loneliness', 'identity'],
  },
  {
    song_id: '7eqoqGkKwgOaWNNHx90uEZ',
    title: 'Untitled (How Does It Feel)',
    artist: "D'Angelo",
    genre: 'R&B',
    subgenre: 'Neo-Soul',
    cold_start: true,
    dominant_emotion: 'Romantic',
    emotions: ['Romantic', 'Calm'],
    themes: ['Love'],
    _tags: ['intimacy', 'devotion', 'desire', 'warmth', 'romantic', 'vulnerability'],
    _moods: ['romantic', 'calm', 'euphoric'],
    _themes: ['love', 'identity'],
  },
  {
    song_id: '3Al2oM5h3jK9pL4qR7sT1v',
    title: 'A Change Is Gonna Come',
    artist: 'Sam Cooke',
    genre: 'Soul',
    subgenre: 'Classic Soul',
    cold_start: false,
    dominant_emotion: 'Hopeful',
    emotions: ['Hopeful', 'Melancholic'],
    themes: ['Freedom', 'Struggle', 'Social commentary'],
    _tags: ['freedom', 'hope', 'perseverance', 'civil rights', 'struggle', 'river', 'dignity'],
    _moods: ['hopeful', 'melancholic', 'motivational'],
    _themes: ['freedom', 'struggle', 'social-commentary', 'spirituality'],
  },
  {
    song_id: '34KTEhpPjq6IAgQg2yzJAL',
    title: "What's Going On",
    artist: 'Marvin Gaye',
    genre: 'Soul',
    subgenre: 'Psychedelic Soul',
    cold_start: false,
    dominant_emotion: 'Hopeful',
    emotions: ['Hopeful', 'Calm'],
    themes: ['Social commentary', 'Love', 'Peace'],
    _tags: ['compassion', 'war', 'protest', 'brotherhood', 'empathy', 'social', 'understanding'],
    _moods: ['hopeful', 'calm', 'melancholic'],
    _themes: ['social-commentary', 'love', 'friendship', 'freedom'],
  },
  {
    song_id: '4kbj5MwxO1bq9wjT5cf9Lp',
    title: 'I’d Rather Go Blind',
    artist: 'Etta James',
    genre: 'Soul',
    subgenre: 'Deep Soul',
    cold_start: true,
    dominant_emotion: 'Sad',
    emotions: ['Sad', 'Melancholic'],
    themes: ['Heartbreak', 'Love'],
    _tags: ['heartbreak', 'betrayal', 'tears', 'devotion', 'vulnerability', 'ache'],
    _moods: ['sad', 'melancholic', 'romantic'],
    _themes: ['heartbreak', 'love', 'loss-and-grief'],
  },
  {
    song_id: '28cnXtME493VX9NOw9cIUh',
    title: 'Hurt',
    artist: 'Johnny Cash',
    genre: 'Country',
    subgenre: 'Americana',
    cold_start: false,
    dominant_emotion: 'Sad',
    emotions: ['Sad', 'Melancholic'],
    themes: ['Guilt and regret', 'Self-reflection', 'Loss and grief'],
    _tags: ['regret', 'guilt', 'mortality', 'reflection', 'pain', 'aging', 'legacy', 'existential'],
    _moods: ['sad', 'melancholic', 'nostalgic'],
    _themes: ['guilt-and-regret', 'self-reflection', 'loss-and-grief', 'existentialism'],
  },
  {
    song_id: '0Q0IVlqMV64kNLlwjPj0Hl',
    title: 'Jolene',
    artist: 'Dolly Parton',
    genre: 'Country',
    subgenre: 'Classic Country',
    cold_start: false,
    dominant_emotion: 'Anxious',
    emotions: ['Anxious', 'Sad'],
    themes: ['Heartbreak', 'Love'],
    _tags: ['plea', 'jealousy', 'vulnerability', 'heartbreak', 'love', 'fragility'],
    _moods: ['anxious', 'sad', 'romantic'],
    _themes: ['heartbreak', 'love', 'struggle'],
  },
  {
    song_id: '5Z01UMMf7V1o0MzF86s6WJ',
    title: 'Pancho and Lefty',
    artist: 'Townes Van Zandt',
    genre: 'Country',
    subgenre: 'Outlaw Country',
    cold_start: true,
    dominant_emotion: 'Melancholic',
    emotions: ['Melancholic', 'Nostalgic'],
    themes: ['Friendship', 'Guilt and regret', 'Freedom'],
    _tags: ['betrayal', 'friendship', 'outlaw', 'dust', 'regret', 'freedom', 'storytelling'],
    _moods: ['melancholic', 'nostalgic', 'calm'],
    _themes: ['friendship', 'guilt-and-regret', 'freedom', 'memories'],
  },
  {
    song_id: '4uLU6hMCjMI75M1A2tKUQC',
    title: 'Clair de Lune',
    artist: 'Claude Debussy',
    genre: 'Classical',
    subgenre: 'Impressionist',
    cold_start: false,
    dominant_emotion: 'Calm',
    emotions: ['Calm', 'Nostalgic'],
    themes: ['Memories', 'Spirituality', 'Self-reflection'],
    _tags: ['moonlight', 'serenity', 'stillness', 'nostalgia', 'contemplation', 'calm', 'reflection'],
    _moods: ['calm', 'nostalgic', 'romantic', 'melancholic'],
    _themes: ['memories', 'spirituality', 'self-reflection', 'love'],
  },
  {
    song_id: '6G1v2B3n4M5p6Q7r8S9t0U',
    title: 'On the Nature of Daylight',
    artist: 'Max Richter',
    genre: 'Classical',
    subgenre: 'Contemporary Classical',
    cold_start: true,
    dominant_emotion: 'Melancholic',
    emotions: ['Melancholic', 'Sad'],
    themes: ['Loss and grief', 'Existentialism', 'Memories'],
    _tags: ['elegy', 'grief', 'time', 'existential', 'memory', 'strings', 'sorrow'],
    _moods: ['melancholic', 'sad', 'calm'],
    _themes: ['loss-and-grief', 'existentialism', 'memories'],
  },
  {
    song_id: '124NFj84ppZ5pAxTuVQYCQ',
    title: 'London Calling',
    artist: 'The Clash',
    genre: 'Punk',
    subgenre: 'Post-Punk',
    cold_start: false,
    dominant_emotion: 'Defiant',
    emotions: ['Defiant', 'Angry'],
    themes: ['Rebellion', 'Social commentary', 'Freedom'],
    _tags: ['rebellion', 'crisis', 'urgency', 'defiance', 'freedom', 'social', 'awakening'],
    _moods: ['defiant', 'angry', 'anxious', 'motivational'],
    _themes: ['rebellion', 'social-commentary', 'freedom', 'struggle'],
  },
  {
    song_id: '5m1B2c3D4e5F6g7H8i9J0k',
    title: 'Waiting Room',
    artist: 'Fugazi',
    genre: 'Punk',
    subgenre: 'Post-Hardcore',
    cold_start: false,
    dominant_emotion: 'Defiant',
    emotions: ['Defiant', 'Motivational'],
    themes: ['Rebellion', 'Ambition', 'Freedom'],
    _tags: ['patience', 'rebellion', 'momentum', 'independence', 'freedom', 'defiant', 'drive'],
    _moods: ['defiant', 'motivational', 'angry'],
    _themes: ['rebellion', 'ambition', 'freedom', 'identity'],
  },
  {
    song_id: '2M9ro2krNb7nr7HSprkEgo',
    title: 'Redemption Song',
    artist: 'Bob Marley & The Wailers',
    genre: 'Reggae',
    subgenre: 'Roots Reggae',
    cold_start: false,
    dominant_emotion: 'Hopeful',
    emotions: ['Hopeful', 'Defiant'],
    themes: ['Freedom', 'Rebellion', 'Spirituality'],
    _tags: ['emancipation', 'freedom', 'mind', 'rebellion', 'hope', 'spiritual', 'liberation'],
    _moods: ['hopeful', 'defiant', 'calm', 'motivational'],
    _themes: ['freedom', 'rebellion', 'spirituality', 'social-commentary'],
  },
  {
    song_id: '3PQLYVskj6f2s7v8w9x0y1',
    title: 'Police and Thieves',
    artist: 'Junior Murvin',
    genre: 'Reggae',
    subgenre: 'Roots Reggae',
    cold_start: true,
    dominant_emotion: 'Defiant',
    emotions: ['Defiant', 'Anxious'],
    themes: ['Social commentary', 'Struggle', 'Rebellion'],
    _tags: ['streets', 'conflict', 'protest', 'rebellion', 'social', 'struggle'],
    _moods: ['defiant', 'anxious', 'angry'],
    _themes: ['social-commentary', 'struggle', 'rebellion'],
  },
  {
    song_id: '561jH07mF1jHuk7KlaeF0s',
    title: 'Superstition',
    artist: 'Stevie Wonder',
    genre: 'Funk',
    subgenre: 'Funk Soul',
    cold_start: false,
    dominant_emotion: 'Defiant',
    emotions: ['Defiant', 'Happy'],
    themes: ['Self-reflection', 'Social commentary', 'Identity'],
    _tags: ['belief', 'illusion', 'groove', 'warning', 'truth', 'confidence', 'energy'],
    _moods: ['defiant', 'happy', 'euphoric', 'motivational'],
    _themes: ['self-reflection', 'social-commentary', 'identity'],
  },
  {
    song_id: '0d28khcov6AiegSCpG5TuT',
    title: 'Maggot Brain',
    artist: 'Funkadelic',
    genre: 'Funk',
    subgenre: 'Psychedelic Funk',
    cold_start: false,
    dominant_emotion: 'Melancholic',
    emotions: ['Melancholic', 'Euphoric'],
    themes: ['Existentialism', 'Loss and grief', 'Spirituality'],
    _tags: ['cosmic', 'grief', 'existential', 'transcendence', 'catharsis', 'freedom', 'universe'],
    _moods: ['melancholic', 'euphoric', 'sad'],
    _themes: ['existentialism', 'loss-and-grief', 'spirituality', 'freedom'],
  },
  {
    song_id: '37BZB0z9T8Xu7U3e35qxCp',
    title: 'Oye Como Va',
    artist: 'Santana',
    genre: 'Latin',
    subgenre: 'Latin Rock',
    cold_start: false,
    dominant_emotion: 'Happy',
    emotions: ['Happy', 'Euphoric'],
    themes: ['Freedom', 'Friendship', 'Love'],
    _tags: ['rhythm', 'celebration', 'joy', 'movement', 'community', 'warmth'],
    _moods: ['happy', 'euphoric', 'motivational'],
    _themes: ['freedom', 'friendship', 'love'],
  },
  {
    song_id: '4Dvkj6JhhA12EX05fT7y2e',
    title: 'Hasta la Raíz',
    artist: 'Natalia Lafourcade',
    genre: 'Latin',
    subgenre: 'Latin Folk',
    cold_start: true,
    dominant_emotion: 'Nostalgic',
    emotions: ['Nostalgic', 'Hopeful'],
    themes: ['Memories', 'Identity', 'Love'],
    _tags: ['roots', 'memory', 'belonging', 'identity', 'love', 'home', 'nostalgia'],
    _moods: ['nostalgic', 'hopeful', 'romantic', 'happy'],
    _themes: ['memories', 'identity', 'love', 'self-reflection'],
  },
];

function toPublicSong(entry: PreviewCatalogueEntry): Song {
  const { _tags: _t, _moods: _m, _themes: _th, ...song } = entry;
  return song;
}

function jaccard(a: string[], b: string[]): number {
  const setA = new Set(a);
  const setB = new Set(b);
  let inter = 0;
  for (const item of setA) {
    if (setB.has(item)) inter += 1;
  }
  const union = setA.size + setB.size - inter;
  return union === 0 ? 0 : inter / union;
}

export const previewCatalogueInfo: CatalogueInfo = {
  songs: 59959,
  genres: [
    'Blues',
    'Classical',
    'Country',
    'Electronic',
    'Folk',
    'Funk',
    'Hip-Hop',
    'Jazz',
    'Latin',
    'Metal',
    'Pop',
    'Punk',
    'R&B',
    'Reggae',
    'Rock',
    'Soul',
  ],
  cold_start_songs: 13983,
  collaborative_users: 7362,
};

export const previewHealthStatus: HealthStatus = {
  status: 'preview',
  version: '3.2.0-preview-fixture',
  songs: 59959,
  collaborative_model: 'ALS-128 (Preview Fixture)',
};

export function previewSearch(query: string, limit = 20): RecommendationResponse {
  const q = query.trim().toLowerCase();
  const matches = PREVIEW_CATALOGUE.filter(
    (s) =>
      s.title.toLowerCase().includes(q) ||
      s.artist.toLowerCase().includes(q) ||
      s.genre.toLowerCase().includes(q),
  )
    .slice(0, limit)
    .map(toPublicSong);

  return {
    method: 'metadata_search',
    count: matches.length,
    results: matches,
    isPreviewData: true,
  };
}

export function previewGetSong(songId: string): Song | null {
  const found = PREVIEW_CATALOGUE.find((s) => s.song_id === songId);
  return found ? toPublicSong(found) : null;
}

export function previewGetFeaturedSongs(): Song[] {
  return PREVIEW_CATALOGUE.slice(0, 12).map(toPublicSong);
}

export function previewGetSongsByGenre(genre: string): Song[] {
  return PREVIEW_CATALOGUE.filter(
    (s) => s.genre.toLowerCase() === genre.toLowerCase(),
  ).map(toPublicSong);
}

export function previewDiscover(
  songId: string,
  limit = 20,
  crossGenre = true,
): RecommendationResponse {
  const anchor =
    PREVIEW_CATALOGUE.find((s) => s.song_id === songId) ?? PREVIEW_CATALOGUE[0];

  const scored: RecommendationItem[] = PREVIEW_CATALOGUE.filter((candidate) => {
    if (candidate.song_id === anchor.song_id) return false;
    if (crossGenre && candidate.genre === anchor.genre) return false;
    return true;
  })
    .map((candidate) => {
      const tagSim = jaccard(anchor._tags, candidate._tags);
      const themeSim = jaccard(anchor._themes, candidate._themes);
      const moodSim = jaccard(anchor._moods, candidate._moods);
      const semantic = Number(Math.min(0.92, 0.24 + tagSim * 0.72 + themeSim * 0.25).toFixed(4));
      const crossgenre = Number(
        Math.min(0.9, 0.22 + themeSim * 0.55 + tagSim * 0.35).toFixed(4),
      );
      const theme = Number(Math.min(0.94, 0.18 + themeSim * 0.78).toFixed(4));
      const emotion = Number(Math.min(0.91, 0.18 + moodSim * 0.74).toFixed(4));
      const collaborative = candidate.cold_start
        ? 0.04
        : Number(Math.min(0.75, 0.12 + tagSim * 0.4 + moodSim * 0.25).toFixed(4));

      const score = Number(
        (
          0.4 * semantic +
          0.3 * crossgenre +
          0.15 * theme +
          0.05 * emotion +
          0.1 * collaborative
        ).toFixed(6),
      );

      return {
        ...toPublicSong(candidate),
        score,
        similarities: {
          semantic,
          crossgenre,
          theme,
          emotion,
          collaborative,
        },
      };
    })
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
    .slice(0, limit);

  return {
    method: 'thematic_hybrid',
    count: scored.length,
    results: scored,
    isPreviewData: true,
  };
}

export function previewExplore(
  songIds: string[],
  limit = 20,
  coldOnly = false,
): RecommendationResponse {
  const seedSet = new Set(songIds);
  const seeds = PREVIEW_CATALOGUE.filter((s) => seedSet.has(s.song_id));
  const activeSeeds = seeds.length > 0 ? seeds : [PREVIEW_CATALOGUE[0]];

  const scored: RecommendationItem[] = PREVIEW_CATALOGUE.filter((candidate) => {
    if (seedSet.has(candidate.song_id)) return false;
    if (coldOnly && !candidate.cold_start) return false;
    return true;
  })
    .map((candidate) => {
      const sims = activeSeeds.map(
        (seed) =>
          0.5 * jaccard(seed._tags, candidate._tags) +
          0.35 * jaccard(seed._themes, candidate._themes) +
          0.15 * jaccard(seed._moods, candidate._moods),
      );
      const mean = sims.reduce((acc, v) => acc + v, 0) / sims.length;
      const max = Math.max(...sims);
      const score = Number((0.3 * mean + 0.7 * max + 0.15).toFixed(6));
      return {
        ...toPublicSong(candidate),
        score,
      };
    })
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
    .slice(0, limit);

  return {
    method: 'content_exploration',
    count: scored.length,
    results: scored,
    isPreviewData: true,
  };
}

export function previewSemantic(query: string, limit = 20): RecommendationResponse {
  const tokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 2);

  const scored: RecommendationItem[] = PREVIEW_CATALOGUE.map((candidate) => {
    const haystack = [
      ...candidate._tags,
      ...candidate._moods,
      ...candidate._themes,
      candidate.title.toLowerCase(),
      candidate.artist.toLowerCase(),
      candidate.genre.toLowerCase(),
    ].join(' ');

    let hits = 0;
    for (const token of tokens) {
      if (haystack.includes(token)) hits += 1;
    }

    const relevance = tokens.length > 0 ? hits / Math.max(2, tokens.length) : 0.2;
    const score = Number(Math.min(0.95, 0.18 + relevance * 0.72).toFixed(6));

    return {
      ...toPublicSong(candidate),
      score,
    };
  })
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
    .slice(0, limit);

  return {
    method: 'semantic_search',
    count: scored.length,
    results: scored,
    isPreviewData: true,
  };
}
