import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon } from './Icon';

interface Props {
  title: string;
  eyebrow?: string;
  back?: boolean | string;
  actions?: ReactNode;
  children: ReactNode;
  /** Prostor spodaj za navigacijo in/ali glavni gumb. */
  bottom?: 'nav' | 'action' | 'both' | 'none';
  wide?: boolean;
}

const PAD = {
  nav: 'pb-[calc(var(--nav-h)+24px+env(safe-area-inset-bottom,0px))]',
  action: 'pb-[calc(96px+env(safe-area-inset-bottom,0px))]',
  both: 'pb-[calc(var(--nav-h)+96px+env(safe-area-inset-bottom,0px))]',
  none: 'pb-8',
};

export function Screen({ title, eyebrow, back, actions, children, bottom = 'nav', wide }: Props) {
  const nav = useNavigate();
  const scrolled = useScrolled();
  const width = wide ? 'max-w-6xl' : 'max-w-3xl';
  return (
    <>
      {/* Lepljiva glava pod statusno vrstico telefona; ob drsenju dobi rob. */}
      <header
        className={`gutter sticky top-[env(safe-area-inset-top,0px)] z-20 border-b bg-bg/90 backdrop-blur-md transition-colors ${
          scrolled ? 'border-line/70' : 'border-transparent'
        }`}
      >
        <div className={`mx-auto flex min-h-[60px] w-full items-center gap-1 py-1.5 ${width}`}>
          {back && (
            <button
              type="button"
              aria-label="Nazaj"
              className="btn-quiet -ml-3 shrink-0 px-2"
              onClick={() => (typeof back === 'string' ? nav(back) : nav(-1))}
            >
              <Icon name="back" />
            </button>
          )}
          <div className="min-w-0 flex-1">
            {eyebrow && <p className="eyebrow truncate text-[11px] leading-4">{eyebrow}</p>}
            <h1 className="heading truncate text-[24px] leading-7">{title}</h1>
          </div>
          {actions && <div className="flex shrink-0 items-center">{actions}</div>}
        </div>
      </header>
      <div className={`gutter mx-auto w-full pt-2 ${width} ${PAD[bottom]}`}>{children}</div>
    </>
  );
}

function useScrolled(threshold = 4) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > threshold);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, [threshold]);
  return scrolled;
}

export function SettingsLink() {
  return (
    <Link to="/settings" aria-label="Nastavitve" className="btn-quiet -mr-3 px-3">
      <Icon name="settings" />
    </Link>
  );
}

/** Glavni gumb vedno spodaj čez celo širino (nad navigacijo, če je prikazana). */
export function StickyAction({ children, aboveNav = false }: { children: ReactNode; aboveNav?: boolean }) {
  return (
    <div
      className={`gutter fixed inset-x-0 z-20 bg-gradient-to-t from-bg via-bg/95 to-bg/0 pt-6 ${
        aboveNav ? 'bottom-[calc(var(--nav-h)+env(safe-area-inset-bottom,0px))] pb-3' : 'bottom-bar bottom-0'
      }`}
    >
      <div className={`mx-auto flex max-w-3xl gap-2 ${aboveNav ? '' : 'pb-3'}`}>{children}</div>
    </div>
  );
}
