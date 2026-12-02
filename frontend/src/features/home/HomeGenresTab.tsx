import { Link } from 'react-router-dom';
import { GENRE_CATALOGUE } from '../../themes/genreCatalogue';
import { GenreArtwork } from '../../components/artwork/GenreArtwork';

export function HomeGenresTab() {
  return (
    <section aria-label="Catalogue genres" className="space-y-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-bold text-[#F5F5F5]">All 16 genres</h2>
        <span className="text-xs text-[#A7A7A7] hidden sm:inline">
          Select a genre to enter its visual environment
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-3.5">
        {GENRE_CATALOGUE.map((genre) => (
          <Link
            key={genre.slug}
            to={`/discover/genres/${genre.slug}`}
            className="group relative aspect-[16/10] rounded-lg overflow-hidden bg-[#181818] border border-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1DB954]"
          >
            <GenreArtwork genre={genre.name} />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent transition-opacity duration-300 group-hover:from-black/75"
            />
            <div className="absolute inset-x-0 bottom-0 p-3 sm:p-3.5 flex flex-col justify-end">
              <h3 className="font-editorial text-lg sm:text-xl font-semibold text-[#F5F5F5] leading-tight tracking-tight drop-shadow-sm">
                {genre.name}
              </h3>
              <p className="text-[11px] text-[#D4D4D4]/85 line-clamp-1 mt-0.5">
                {genre.tagline}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
