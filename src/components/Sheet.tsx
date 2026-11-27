import { useEffect, type ReactNode } from 'react';
import { Icon } from './Icon';

/** Spodnji list (bottom sheet) za izbire – dosegljiv s palcem. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Zapri" className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="bottom-bar relative max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-surface">
        <div className="gutter sticky top-0 flex items-center gap-2 bg-surface pb-2 pt-4">
          <h2 className="heading min-w-0 flex-1 truncate text-2xl">{title}</h2>
          <button type="button" className="btn-quiet -mr-3 px-2" aria-label="Zapri" onClick={onClose}>
            <Icon name="close" />
          </button>
        </div>
        <div className="gutter pb-6">{children}</div>
      </div>
    </div>
  );
}
