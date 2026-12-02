import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Search } from 'lucide-react';
import { useAppContext } from '../hooks/useAppContext';
import { NATURAL_LANGUAGE_EXAMPLES } from '../themes/moodsAndThemes';
import { previewGetFeaturedSongs } from '../services/previewFixtures';
import type { RecommendationItem } from '../types/api';
import { HomeOverviewTab } from '../features/home/HomeOverviewTab';
import { HomeGenresTab } from '../features/home/HomeGenresTab';
import { HomeMoodsThemesTab } from '../features/home/HomeMoodsThemesTab';

type HomeTabId = 'overview' | 'genres' | 'moods-themes';

const HOME_TABS: Array<{ id: HomeTabId; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'genres', label: 'Genres' },
  { id: 'moods-themes', label: 'Moods & Themes' },
];

function parseHomeTab(value: string | null): HomeTabId {
  if (value === 'genres' || value === 'moods-themes') return value;
  return 'overview';
}

export function HomePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { api, snapshot, connectionState } = useAppContext();

  const activeTab = parseHomeTab(searchParams.get('tab'));
  const scrollMemoryRef = useRef<Record<HomeTabId, number>>({
    overview: 0,
    genres: 0,
    'moods-themes': 0,
  });

  const [searchInput, setSearchInput] = useState('');
  const [seedPicks, setSeedPicks] = useState<RecommendationItem[]>([]);
  const [loadingSeeds, setLoadingSeeds] = useState(false);

  const seedSongs = snapshot.preferences.seedSongs;
  const favoriteGenres = snapshot.preferences.favoriteGenres;

  // Fetch genuine seed-based recommendations ONLY when the user has selected seed songs
  useEffect(() => {
    if (seedSongs.length === 0) {
      setSeedPicks([]);
      return;
    }
    if (connectionState === 'unreachable') {
      return;
    }

    const controller = new AbortController();
    setLoadingSeeds(true);

    api
      .explore(
        { song_ids: seedSongs.map((s) => s.song_id), limit: 10 },
        controller.signal,
      )
      .then((res) => setSeedPicks(res.results))
      .catch(() => {
        if (!controller.signal.aborted) {
          setSeedPicks([]);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoadingSeeds(false);
        }
      });

    return () => controller.abort();
  }, [api, seedSongs, connectionState]);

  const handleTabChange = (nextTab: HomeTabId) => {
    if (nextTab === activeTab) return;

    // Remember outgoing tab scroll offset before transitioning
    scrollMemoryRef.current[activeTab] = window.scrollY;

    const nextParams = new URLSearchParams(searchParams);
    if (nextTab === 'overview') {
      nextParams.delete('tab');
    } else {
      nextParams.set('tab', nextTab);
    }
    setSearchParams(nextParams, { replace: true });

    // Restore incoming tab scroll offset smoothly after frame commit
    const savedY = scrollMemoryRef.current[nextTab] ?? 0;
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: savedY, behavior: 'auto' });
    });
  };

  const handleQuickSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (!q) {
      navigate('/search');
      return;
    }
    const isNaturalPhrase = q.split(/\s+/).length >= 4;
    navigate(
      `/search?q=${encodeURIComponent(q)}&mode=${isNaturalPhrase ? 'lyrics' : 'songs'}`,
    );
  };

  const recentSongs = snapshot.recentlyExplored.slice(0, 10).map((r) => r.song);
  const savedSongs = snapshot.savedDiscoveries.slice(0, 10).map((d) => d.song);
  const previewStarters =
    connectionState === 'preview' ? previewGetFeaturedSongs().slice(0, 5) : [];

  return (
    <div className="px-4 sm:px-6 lg:px-8 pt-5 pb-8 max-w-[1360px] mx-auto space-y-6">
      {/* Persistent Compact Header: Welcome + Global Search + Segmented Tabs */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#F5F5F5] shrink-0">
            Discover music by meaning
          </h1>

          {/* Global Search Bar */}
          <form onSubmit={handleQuickSearch} className="w-full lg:max-w-xl">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-[#8A8A8A] absolute left-3.5 pointer-events-none" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search songs, artists, or lyrical themes…"
                aria-label="Global music search"
                className="w-full rounded-full bg-[#1C1C1C] hover:bg-[#222222] focus:bg-[#242424] border border-white/10 focus:border-[#1DB954] pl-10 pr-24 py-2.5 text-sm text-[#F5F5F5] placeholder:text-[#7E7E7E] focus:outline-none transition-colors"
              />
              <button
                type="submit"
                className="absolute right-1.5 px-3.5 py-1.5 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-xs font-semibold text-[#080808] transition-colors cursor-pointer"
              >
                Search
              </button>
            </div>
          </form>
        </div>

        {/* Segmented Homepage Navigation & Subtle Prompt Shortcuts */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1 pb-3 border-b border-white/[0.08]">
          <div
            role="tablist"
            aria-label="Homepage sections"
            className="inline-flex items-center p-1 rounded-full bg-[#1A1A1A] border border-white/[0.08] self-start max-w-full overflow-x-auto no-scrollbar"
          >
            {HOME_TABS.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`home-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={`home-panel-${tab.id}`}
                  onClick={() => handleTabChange(tab.id)}
                  className={`relative px-4 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1DB954] ${
                    selected
                      ? 'text-[#080808]'
                      : 'text-[#A7A7A7] hover:text-[#F5F5F5]'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="home-segmented-tab"
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-0 rounded-full bg-[#F5F5F5]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="hidden xl:flex items-center gap-2.5 text-xs text-[#8A8A8A] min-w-0">
            <span className="shrink-0">Try:</span>
            {NATURAL_LANGUAGE_EXAMPLES.slice(0, 2).map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() =>
                  navigate(`/search?q=${encodeURIComponent(prompt)}&mode=lyrics`)
                }
                className="text-[#A7A7A7] hover:text-[#F5F5F5] underline decoration-white/20 hover:decoration-[#1DB954] underline-offset-4 transition-colors whitespace-nowrap truncate max-w-[240px] cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Animated Internal Homepage Tab Panel */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          id={`home-panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`home-tab-${activeTab}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        >
          {activeTab === 'overview' && (
            <HomeOverviewTab
              seedSongs={seedSongs}
              favoriteGenres={favoriteGenres}
              seedPicks={seedPicks}
              loadingSeeds={loadingSeeds}
              recentSongs={recentSongs}
              savedSongs={savedSongs}
              previewStarters={previewStarters}
              connectionState={connectionState}
            />
          )}
          {activeTab === 'genres' && <HomeGenresTab />}
          {activeTab === 'moods-themes' && <HomeMoodsThemesTab />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
