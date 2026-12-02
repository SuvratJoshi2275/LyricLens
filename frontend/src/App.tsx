import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './hooks/useAppContext';
import { AppShell } from './layouts/AppShell';
import { HomePage } from './pages/HomePage';
import { SearchPage } from './pages/SearchPage';
import { BeyondGenresPage } from './pages/BeyondGenresPage';
import { SongDetailPage } from './pages/SongDetailPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { LibraryPage } from './pages/LibraryPage';
import { SettingsPage } from './pages/SettingsPage';
import { LyricsDiscoveryView } from './features/discover/LyricsDiscoveryView';
import { MoodDiscoveryView } from './features/discover/MoodDiscoveryView';
import { ThemeDiscoveryView } from './features/discover/ThemeDiscoveryView';
import { GenreDiscoveryView } from './features/discover/GenreDiscoveryView';
import { ArtistDiscoveryView } from './features/discover/ArtistDiscoveryView';
import { PersonalizedDiscoveryView } from './features/discover/PersonalizedDiscoveryView';

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppShell>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/beyond-genres" element={<BeyondGenresPage />} />
            <Route path="/song/:songId" element={<SongDetailPage />} />

            <Route path="/discover" element={<DiscoverPage />}>
              <Route index element={<Navigate to="lyrics" replace />} />
              <Route path="lyrics" element={<LyricsDiscoveryView />} />
              <Route path="moods" element={<MoodDiscoveryView />} />
              <Route path="moods/:moodId" element={<MoodDiscoveryView />} />
              <Route path="themes" element={<ThemeDiscoveryView />} />
              <Route path="themes/:themeId" element={<ThemeDiscoveryView />} />
              <Route path="genres" element={<GenreDiscoveryView />} />
              <Route path="genres/:genreSlug" element={<GenreDiscoveryView />} />
              <Route path="artists" element={<ArtistDiscoveryView />} />
              <Route path="artists/:artistName" element={<ArtistDiscoveryView />} />
              <Route path="personalized" element={<PersonalizedDiscoveryView />} />
            </Route>

            <Route path="/library" element={<LibraryPage initialSection="collections" />} />
            <Route path="/library/liked" element={<LibraryPage initialSection="liked" />} />
            <Route path="/library/saved" element={<LibraryPage initialSection="saved" />} />
            <Route path="/library/recent" element={<LibraryPage initialSection="recent" />} />

            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </AppProvider>
    </BrowserRouter>
  );
}
