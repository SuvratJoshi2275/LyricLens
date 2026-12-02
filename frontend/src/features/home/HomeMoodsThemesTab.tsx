import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, Filter, X } from 'lucide-react';
import { MOOD_DEFINITIONS, THEME_DEFINITIONS } from '../../themes/moodsAndThemes';
import { MoodThemeArtwork } from '../../components/artwork/MoodThemeArtwork';
import { unitSeed } from '../../utilities/hash';

type CategoryFilter = 'both' | 'moods' | 'themes';

export function HomeMoodsThemesTab() {
  const [category, setCategory] = useState<CategoryFilter>('both');
  const [filterText, setFilterText] = useState('');
  const [showAllMoods, setShowAllMoods] = useState(false);
  const [showAllThemes, setShowAllThemes] = useState(false);

  const normalizedQuery = filterText.trim().toLowerCase();

  const matchedMoods = useMemo(() => {
    if (!normalizedQuery) return MOOD_DEFINITIONS;
    return MOOD_DEFINITIONS.filter(
      (m) =>
        m.label.toLowerCase().includes(normalizedQuery) ||
        m.subtitle.toLowerCase().includes(normalizedQuery),
    );
  }, [normalizedQuery]);

  const matchedThemes = useMemo(() => {
    if (!normalizedQuery) return THEME_DEFINITIONS;
    return THEME_DEFINITIONS.filter(
      (t) =>
        t.label.toLowerCase().includes(normalizedQuery) ||
        t.subtitle.toLowerCase().includes(normalizedQuery),
    );
  }, [normalizedQuery]);

  const moodsExpanded = category === 'moods' || showAllMoods || Boolean(normalizedQuery);
  const themesExpanded = category === 'themes' || showAllThemes || Boolean(normalizedQuery);

  const visibleMoods = moodsExpanded ? matchedMoods : matchedMoods.slice(0, 4);
  const visibleThemes = themesExpanded ? matchedThemes : matchedThemes.slice(0, 8);

  const showMoodsSection = category === 'both' || category === 'moods';
  const showThemesSection = category === 'both' || category === 'themes';
  const nothingMatched =
    (!showMoodsSection || matchedMoods.length === 0) &&
    (!showThemesSection || matchedThemes.length === 0);

  return (
    <div className="space-y-6">
      {/* Compact Internal Filter & Category Control Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          className="inline-flex items-center p-1 rounded-lg bg-[#1A1A1A] border border-white/[0.07] self-start"
          role="group"
          aria-label="Filter moods and themes"
        >
          {(
            [
              { id: 'both', label: 'All' },
              { id: 'moods', label: `Moods (${MOOD_DEFINITIONS.length})` },
              { id: 'themes', label: `Themes (${THEME_DEFINITIONS.length})` },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setCategory(opt.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                category === opt.id
                  ? 'bg-[#F5F5F5] text-[#080808]'
                  : 'text-[#A7A7A7] hover:text-[#F5F5F5]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Filter className="w-3.5 h-3.5 text-[#8A8A8A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter moods or themes…"
            aria-label="Filter moods or themes"
            className="w-full rounded-lg bg-[#181818] border border-white/10 focus:border-[#1DB954] pl-8 pr-8 py-1.5 text-xs text-[#F5F5F5] placeholder:text-[#7A7A7A] focus:outline-none"
          />
          {filterText && (
            <button
              type="button"
              onClick={() => setFilterText('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[#A7A7A7] hover:text-[#F5F5F5] cursor-pointer"
              aria-label="Clear filter"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {nothingMatched ? (
        <div className="rounded-lg bg-[#161616] border border-white/[0.06] p-8 text-center space-y-2">
          <p className="text-sm font-medium text-[#F5F5F5]">
            No moods or themes matched “{filterText.trim()}”
          </p>
          <button
            type="button"
            onClick={() => {
              setFilterText('');
              setCategory('both');
            }}
            className="text-xs text-[#1DB954] hover:underline cursor-pointer"
          >
            Reset filter
          </button>
        </div>
      ) : (
        <>
          {/* Dedicated Moods Section */}
          {showMoodsSection && matchedMoods.length > 0 && (
            <section aria-label="Mood discovery" className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-baseline gap-2">
                  <h2 className="text-lg font-bold text-[#F5F5F5]">Moods</h2>
                  <span className="text-xs text-[#8A8A8A] font-mono tabular-nums">
                    {visibleMoods.length}/{matchedMoods.length}
                  </span>
                </div>
                {category === 'both' && !normalizedQuery && matchedMoods.length > 4 && (
                  <button
                    type="button"
                    onClick={() => setShowAllMoods((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#A7A7A7] hover:text-[#F5F5F5] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {showAllMoods ? (
                      <>
                        Show fewer <ChevronUp className="w-3.5 h-3.5" />
                      </>
                    ) : (
                      <>
                        Show all {matchedMoods.length} <ChevronDown className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {visibleMoods.map((mood) => (
                  <Link
                    key={mood.id}
                    to={`/discover/moods/${mood.id}`}
                    className="group relative aspect-[16/9] rounded-lg overflow-hidden bg-[#161616] border border-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1DB954]"
                  >
                    <MoodThemeArtwork
                      motif={mood.motif}
                      palette={mood.palette}
                      seed={unitSeed(mood.id)}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-3">
                      <h3 className="font-editorial text-base sm:text-lg font-medium text-[#F5F5F5] leading-tight">
                        {mood.label}
                      </h3>
                      <p className="text-[11px] text-[#D0D0D0]/85 line-clamp-1 mt-0.5">
                        {mood.subtitle}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Dedicated Lyrical Themes Section */}
          {showThemesSection && matchedThemes.length > 0 && (
            <section aria-label="Lyrical theme discovery" className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-baseline gap-2">
                  <h2 className="text-lg font-bold text-[#F5F5F5]">Lyrical Themes</h2>
                  <span className="text-xs text-[#8A8A8A] font-mono tabular-nums">
                    {visibleThemes.length}/{matchedThemes.length}
                  </span>
                </div>
                {category === 'both' && !normalizedQuery && matchedThemes.length > 8 && (
                  <button
                    type="button"
                    onClick={() => setShowAllThemes((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#A7A7A7] hover:text-[#F5F5F5] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {showAllThemes ? (
                      <>
                        Show fewer <ChevronUp className="w-3.5 h-3.5" />
                      </>
                    ) : (
                      <>
                        Show all {matchedThemes.length} <ChevronDown className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {visibleThemes.map((theme) => (
                  <Link
                    key={theme.id}
                    to={`/discover/themes/${theme.id}`}
                    className="group relative aspect-[16/9] rounded-lg overflow-hidden bg-[#161616] border border-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1DB954]"
                  >
                    <MoodThemeArtwork
                      motif={theme.motif}
                      palette={theme.palette}
                      seed={unitSeed(theme.id)}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/32 to-transparent"
                    />
                    <div className="absolute inset-x-0 bottom-0 p-3">
                      <h3 className="font-editorial text-base sm:text-lg font-medium text-[#F5F5F5] leading-tight">
                        {theme.label}
                      </h3>
                      <p className="text-[11px] text-[#D0D0D0]/85 line-clamp-1 mt-0.5">
                        {theme.subtitle}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
