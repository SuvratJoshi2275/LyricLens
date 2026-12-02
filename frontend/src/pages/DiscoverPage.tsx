import { NavLink, Outlet } from 'react-router-dom';

const DISCOVER_TABS = [
  { to: '/discover/lyrics', label: 'Lyrics & Meaning' },
  { to: '/discover/moods', label: 'Moods' },
  { to: '/discover/themes', label: 'Themes' },
  { to: '/discover/genres', label: 'Genres' },
  { to: '/discover/artists', label: 'Artists' },
  { to: '/discover/personalized', label: 'Your Seeds' },
];

export function DiscoverPage() {
  return (
    <div className="px-4 sm:px-6 lg:px-8 pt-6 pb-10 max-w-[1360px] mx-auto space-y-6">
      <nav
        aria-label="Discovery modes"
        className="relative z-20 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-3 border-b border-white/[0.08]"
      >
        {DISCOVER_TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              `px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[#F5F5F5] text-[#080808]'
                  : 'text-[#A7A7A7] hover:text-[#F5F5F5] hover:bg-white/[0.06]'
              }`
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>

      <Outlet />
    </div>
  );
}
