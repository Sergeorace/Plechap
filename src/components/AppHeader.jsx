import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import BrandMark from '@/components/BrandMark';
import PreferencesToggle from '@/components/PreferencesToggle';
import { usePreferences } from '@/lib/preferences';

export default function AppHeader({ backTo, backLabel, right, subtitle }) {
  const { tr } = usePreferences();
  const label = backLabel || tr('Accueil', 'Home');

  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-8">
        {backTo ? (
          <Link
            to={backTo}
            className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-2 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-muted"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>{label}</span>
          </Link>
        ) : null}
        <div className="flex-1">
          <BrandMark />
          {subtitle ? <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">{subtitle}</p> : null}
        </div>
        <div className="flex items-center gap-2">
          <PreferencesToggle compact />
          {right}
        </div>
      </div>
    </header>
  );
}