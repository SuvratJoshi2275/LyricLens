import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Heart,
  Home,
  Library,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sparkles,
} from 'lucide-react';
import { useAppContext } from '../hooks/useAppContext';
import { LyricLensLogo } from '../components/brand/LyricLensLogo';
import { ConnectionBanner } from '../components/common/ConnectionBanner';
import { ToastContainer } from '../components/common/ToastContainer';
import { CollectionModal } from '../components/music/CollectionModal';

interface AppShellProps {
  children: ReactNode;
}

const PRIMARY_NAV = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/search', label: 'Search', icon: Search, end: false },
  { to: '/discover', label: 'Discover', icon: Sparkles, end: false },
  { to: '/beyond-genres', label: 'Beyond Genres', icon: Compass, end: false },
  { to: '/library', label: 'Your Library', icon: Library, end: true },
];

const SECONDARY_NAV = [
  { to: '/library/liked', label: 'Liked Songs', icon: Heart },
  { to: '/library/saved', label: 'Saved Discoveries', icon: Bookmark },
  { to: '/library/recent', label: 'Recently Explored', icon: Clock },
  { to: '/settings', label: 'Settings', icon: Settings },
];

/**
 * Classic black-and-green desktop music shell inspired by Spotify's clarity
 * and Apple Music's spatial refinement. Remains visually consistent even as
 * the main content viewport transitions into dynamic artistic environments.
 */
export function AppShell({ children }: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const { snapshot } = useAppContext();

  const likedCount = snapshot.likedSongs.length;
  const savedCount = snapshot.savedDiscoveries.length;

  return (
    <div className="min-h-screen bg-[#080808] text-[#F5F5F5] flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden md:flex flex-col shrink-0 bg-[#080808] border-r border-white/[0.06] transition-[width] duration-200 ease-out sticky top-0 h-screen select-none ${
          collapsed ? 'w-[76px]' : 'w-[248px]'
        }`}
      >
        {/* Brand Row */}
        <div
          className={`flex items-center h-16 px-4 ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <Link
            to="/"
            className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1DB954] rounded-md"
            aria-label="LyricLens Home"
          >
            <LyricLensLogo size={28} showWordmark={!collapsed} />
          </Link>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="p-1.5 rounded-md text-[#8A8A8A] hover:text-[#F5F5F5] hover:bg-white/[0.06] transition-colors cursor-pointer"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center pb-2">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="p-1.5 rounded-md text-[#8A8A8A] hover:text-[#F5F5F5] hover:bg-white/[0.06] transition-colors cursor-pointer"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Primary Navigation */}
        <nav aria-label="Primary" className="px-3 space-y-1">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                    collapsed ? 'justify-center px-0' : ''
                  } ${
                    isActive
                      ? 'bg-[#1A1A1A] text-[#F5F5F5]'
                      : 'text-[#A7A7A7] hover:text-[#F5F5F5] hover:bg-white/[0.04]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`w-[18px] h-[18px] shrink-0 ${
                        isActive ? 'text-[#1DB954]' : ''
                      }`}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="my-4 mx-4 border-t border-white/[0.06]" />

        {/* Secondary Library & Utility Navigation */}
        <nav aria-label="Library and settings" className="px-3 space-y-1 flex-1 overflow-y-auto">
          {!collapsed && (
            <p className="px-3 pb-1 text-xs font-medium text-[#737373]">Collection</p>
          )}
          {SECONDARY_NAV.map((item) => {
            const Icon = item.icon;
            const count =
              item.to === '/library/liked'
                ? likedCount
                : item.to === '/library/saved'
                  ? savedCount
                  : null;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `flex items-center justify-between gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                    collapsed ? 'justify-center px-0' : ''
                  } ${
                    isActive
                      ? 'bg-[#1A1A1A] text-[#F5F5F5]'
                      : 'text-[#A7A7A7] hover:text-[#F5F5F5] hover:bg-white/[0.04]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`w-[17px] h-[17px] shrink-0 ${
                          isActive ? 'text-[#1DB954]' : ''
                        }`}
                      />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </span>
                    {!collapsed && count !== null && count > 0 && (
                      <span className="font-mono text-[11px] text-[#737373] tabular-nums">
                        {count}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}

          {/* User Collections Quick Links */}
          {!collapsed && snapshot.collections.length > 0 && (
            <div className="pt-4 mt-3 border-t border-white/[0.06] space-y-1">
              <p className="px-3 pb-1 text-xs font-medium text-[#737373]">
                Your Collections
              </p>
              {snapshot.collections.slice(0, 6).map((col) => (
                <Link
                  key={col.id}
                  to={`/library?collection=${encodeURIComponent(col.id)}`}
                  className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-md text-xs text-[#A7A7A7] hover:text-[#F5F5F5] hover:bg-white/[0.04] transition-colors"
                >
                  <span className="truncate">{col.name}</span>
                  <span className="font-mono text-[11px] text-[#737373] tabular-nums shrink-0">
                    {col.songs.length}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </nav>
      </aside>

      {/* Main Workspace Frame */}
      <div className="flex-1 min-w-0 flex flex-col md:p-2 md:pl-0">
        <div className="flex-1 flex flex-col bg-[#121212] md:rounded-xl md:border md:border-white/[0.06] overflow-x-clip">
          {/* Compact Top Navigation Header */}
          <header className="sticky top-0 z-30 flex items-center justify-between gap-4 px-4 sm:px-6 h-14 bg-[#121212]/90 backdrop-blur-md border-b border-white/[0.06]">
            <div className="flex items-center gap-2 min-w-0">
              {/* Mobile Brand Mark */}
              <Link to="/" className="md:hidden shrink-0" aria-label="LyricLens Home">
                <LyricLensLogo size={24} showWordmark />
              </Link>

              {/* Desktop History Controls */}
              <div className="hidden md:flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="w-8 h-8 rounded-full bg-[#0A0A0A] hover:bg-[#1E1E1E] border border-white/[0.08] flex items-center justify-center text-[#A7A7A7] hover:text-[#F5F5F5] transition-colors cursor-pointer"
                  aria-label="Go back"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate(1)}
                  className="w-8 h-8 rounded-full bg-[#0A0A0A] hover:bg-[#1E1E1E] border border-white/[0.08] flex items-center justify-center text-[#A7A7A7] hover:text-[#F5F5F5] transition-colors cursor-pointer"
                  aria-label="Go forward"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Quick Global Search Trigger & Primary Action */}
            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                to="/search"
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1C1C1C] hover:bg-[#242424] border border-white/[0.08] text-xs text-[#A7A7A7] hover:text-[#F5F5F5] transition-colors whitespace-nowrap"
              >
                <Search className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Search songs, artists, or lyrics…</span>
                <span className="sm:hidden">Search</span>
              </Link>
              <Link
                to="/beyond-genres"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1DB954] hover:bg-[#1ed760] text-[#080808] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Compass className="w-3.5 h-3.5" />
                Beyond Genres
              </Link>
            </div>
          </header>

          {/* Unobtrusive Backend Connectivity / Preview Mode Notice */}
          <ConnectionBanner />

          {/* Main Routed Viewport */}
          <main className="relative flex-1 pb-24 md:pb-12">{children}</main>
        </div>
      </div>

      {/* Mobile Bottom Navigation (Compact, <= 15% Viewport Height) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0A0A0A]/95 backdrop-blur-md border-t border-white/10 px-1 py-1.5"
      >
        <div className="grid grid-cols-5 gap-0.5">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center py-1.5 rounded-md text-[10px] font-medium transition-colors ${
                    isActive ? 'text-[#1DB954]' : 'text-[#A7A7A7]'
                  }`
                }
              >
                <Icon className="w-4 h-4 mb-0.5" />
                <span className="truncate max-w-full px-0.5">
                  {item.label === 'Beyond Genres'
                    ? 'Beyond'
                    : item.label === 'Your Library'
                      ? 'Library'
                      : item.label}
                </span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      <CollectionModal />
      <ToastContainer />
    </div>
  );
}
