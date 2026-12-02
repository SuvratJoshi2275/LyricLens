import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { useAppContext } from '../../hooks/useAppContext';
import { NATURAL_LANGUAGE_EXAMPLES } from '../../themes/moodsAndThemes';
import type { RecommendationItem } from '../../types/api';
import { RecommendationList } from '../../components/music/RecommendationList';

export function LyricsDiscoveryView() {
  const { api, recordSearch } = useAppContext();
  const [input, setInput] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [results, setResults] = useState<RecommendationItem[]>([]);
  const [isPreviewData, setIsPreviewData] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    const q = submittedQuery.trim();
    if (!q) return;

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    api
      .semanticSearch({ query: q, limit: 24 }, controller.signal)
      .then((res) => {
        setResults(res.results);
        setIsPreviewData(Boolean(res.isPreviewData));
        recordSearch(q, 'lyrics');
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setResults([]);
        setError(
          err instanceof Error ? err.message : 'Semantic lyrical search failed.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [api, submittedQuery, retryToken, recordSearch]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    setSubmittedQuery(input.trim());
  };

  const runExample = (prompt: string) => {
    setInput(prompt);
    setSubmittedQuery(prompt);
  };

  return (
    <div className="space-y-8">
      <div className="space-y-4 max-w-3xl">
        <div className="space-y-1.5">
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#F5F5F5]">
            Search by lyrical meaning
          </h2>
          <p className="text-sm text-[#A7A7A7] leading-relaxed">
            Describe a story, feeling, lyrical image, or emotional turning point in plain language. LyricLens finds songs whose lyrics carry related meaning across all 16 genres—without requiring exact word matches.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="Describe a lyrical passage, mood, or idea… (e.g., “A quiet song about watching time slip away and wishing you had spoken sooner”)"
            aria-label="Lyrical meaning description"
            className="w-full rounded-xl bg-[#1A1A1A] focus:bg-[#202020] border border-white/12 focus:border-[#1DB954] px-4 py-3 text-sm text-[#F5F5F5] placeholder:text-[#7A7A7A] focus:outline-none resize-y"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#8A8A8A]">
              Powered by natural-language semantic lyrical retrieval
            </span>
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1DB954] hover:bg-[#1ed760] disabled:opacity-40 text-sm font-semibold text-[#080808] transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
              Find matching songs
            </button>
          </div>
        </form>

        {/* Curated Starting Prompts */}
        <div className="space-y-2 pt-2">
          <p className="text-xs font-medium text-[#A7A7A7]">Try a lyrical prompt</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {NATURAL_LANGUAGE_EXAMPLES.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => runExample(prompt)}
                className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-[#181818] hover:bg-[#222222] border border-white/[0.06] text-left text-xs sm:text-sm text-[#E5E5E5] transition-colors cursor-pointer"
              >
                <span className="truncate">{prompt}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#1DB954] shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {submittedQuery && (
        <section className="space-y-4">
          <div>
            <h3 className="text-lg font-bold text-[#F5F5F5]">
              Matches for “{submittedQuery}”
            </h3>
            <p className="text-xs text-[#A7A7A7] mt-0.5">
              Ordered by lyrical semantic proximity across the catalogue.
            </p>
          </div>
          <RecommendationList
            items={results}
            loading={loading}
            error={error}
            isPreviewData={isPreviewData}
            onRetry={() => setRetryToken((t) => t + 1)}
            contextLabel={`Lyrics: ${submittedQuery}`}
          />
        </section>
      )}
    </div>
  );
}
