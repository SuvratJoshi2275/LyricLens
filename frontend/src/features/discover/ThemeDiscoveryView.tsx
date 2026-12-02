import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAppContext } from '../../hooks/useAppContext';
import { resolveArtisticEnvironment } from '../../themes/artisticThemeEngine';
import { THEME_DEFINITIONS } from '../../themes/moodsAndThemes';
import type { RecommendationItem } from '../../types/api';
import { MoodThemeArtwork } from '../../components/artwork/MoodThemeArtwork';
import { ArtisticCanvas } from '../../components/environment/ArtisticCanvas';
import { RecommendationList } from '../../components/music/RecommendationList';
import { unitSeed } from '../../utilities/hash';

export function ThemeDiscoveryView() {
  const { themeId } = useParams();
  const { api, snapshot } = useAppContext();

  const activeTheme = useMemo(
    () => THEME_DEFINITIONS.find((t) => t.id === themeId?.toLowerCase()),
    [themeId],
  );

  const [results, setResults] = useState<RecommendationItem[]>([]);
  const [isPreviewData, setIsPreviewData] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);


  useEffect(() => {
    if (!activeTheme) {
      setResults([]);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    api
      .recommendTheme(activeTheme.id, activeTheme.semanticQuery, 24, controller.signal)
      .then((res) => {
        setResults(res.results);
        setIsPreviewData(Boolean(res.isPreviewData));
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setResults([]);
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to retrieve thematically connected songs.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [api, activeTheme, retryToken]);

  if (!activeTheme) {
    return (
      <div className="space-y-6">
        <div className="space-y-1.5">
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F5F5F5]">
            Lyrical Themes
          </h2>
          <p className="text-sm text-[#A7A7A7] max-w-2xl">
            Explore 16 enduring songwriting subjects—connecting tracks by what they explore rather than musical style.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {THEME_DEFINITIONS.map((theme) => (
            <Link
              key={theme.id}
              to={`/discover/themes/${theme.id}`}
              className="group relative aspect-[16/10] rounded-lg overflow-hidden bg-[#161616] border border-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1DB954]"
            >
              <MoodThemeArtwork
                motif={theme.motif}
                palette={theme.palette}
                seed={unitSeed(theme.id)}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/32 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4">
                <h3 className="font-editorial text-lg font-medium text-[#F5F5F5] leading-tight">
                  {theme.label}
                </h3>
                <p className="text-[11px] text-[#D4D4D4]/85 line-clamp-1 mt-0.5">
                  {theme.subtitle}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  const environment = resolveArtisticEnvironment({ themeId: activeTheme.id });

  return (
    <div className="relative -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 pt-6 pb-8 -mt-6">
      <ArtisticCanvas
        environment={environment}
        enabled={snapshot.settings.expressiveEnvironments}
      />

      <div className="relative z-10 space-y-7">
        <div className="space-y-3">
          <Link
            to="/discover/themes"
            className="inline-flex items-center gap-1.5 text-xs text-[#C8C8C8] hover:text-[#F5F5F5] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All 16 lyrical themes
          </Link>

          <div className="space-y-1.5">
            <p className="text-xs font-medium" style={{ color: environment.accent }}>
              Lyrical Theme · Thematic Discovery
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#F5F5F5]">
              {activeTheme.label}
            </h2>
            <p className="text-sm text-[#D4D4D4]/90 max-w-2xl">
              {activeTheme.subtitle}. Discover songs through lyric-derived thematic features.
            </p>
          </div>
        </div>

        <RecommendationList
          items={results}
          loading={loading}
          error={error}
          isPreviewData={isPreviewData}
          onRetry={() => setRetryToken((t) => t + 1)}
          contextLabel={`Theme: ${activeTheme.label}`}
        />


      </div>
    </div>
  );
}
