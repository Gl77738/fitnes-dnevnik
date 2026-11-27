import { NavLink } from 'react-router-dom';
import { Icon, type IconName } from './Icon';

const TABS: { to: string; label: string; icon: IconName }[] = [
  { to: '/today', label: 'Danes', icon: 'today' },
  { to: '/program', label: 'Program', icon: 'program' },
  { to: '/history', label: 'Zgodovina', icon: 'history' },
  { to: '/progress', label: 'Napredek', icon: 'progress' },
];

export function BottomNav() {
  return (
    <nav
      aria-label="Glavna navigacija"
      className="bottom-bar gutter fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 backdrop-blur"
    >
      <ul className="mx-auto grid h-[var(--nav-h)] max-w-3xl grid-cols-4 gap-2">
        {TABS.map((t) => (
          <li key={t.to}>
            <NavLink
              to={t.to}
              className={({ isActive }) =>
                `flex h-full min-h-tap flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-medium ${
                  isActive ? 'text-accent' : 'text-muted'
                }`
              }
            >
              <Icon name={t.icon} />
              {t.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
