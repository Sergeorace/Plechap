import { Link } from 'react-router-dom';
import { History, LayoutDashboard, LogOut, ShoppingBag, Store, Truck } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Image } from '@/components/ui/image';
import BrandMark from '@/components/BrandMark';
import PreferencesToggle from '@/components/PreferencesToggle';
import { usePreferences } from '@/lib/preferences';

export default function MerchantShell({ merchant, section, onSection, title, subtitle, actions, children }) {
  const { tr } = usePreferences();
  const shopName = merchant?.shop_name || merchant?.display_name || tr('Ma boutique', 'My shop');

  const sections = [
    { key: 'apercu', label: tr('Tableau de bord', 'Dashboard'), icon: LayoutDashboard },
    { key: 'courses', label: tr('Courses', 'Deliveries'), icon: Truck },
    { key: 'produits', label: tr('Produits', 'Products'), icon: ShoppingBag },
  ];
  const links = [
    { to: `/boutique/${merchant.id}`, label: tr('Ma boutique', 'My shop'), icon: Store },
    { to: '/historique', label: tr('Historique', 'History'), icon: History },
  ];

  return (
    <div className="min-h-screen bg-muted/30">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col border-r border-border/70 bg-card md:flex">
        <div className="px-5 py-5">
          <BrandMark />
        </div>

        <div className="mx-4 mb-5 flex items-center gap-3 rounded-2xl border border-border/70 bg-muted/50 p-3">
          {merchant?.shop_logo_url ? (
            <Image src={merchant.shop_logo_url} alt={shopName} className="h-10 w-10 shrink-0 rounded-xl object-cover" />
          ) : (
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary font-display text-base font-semibold text-secondary-foreground">
              {shopName.slice(0, 1).toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold leading-tight">{shopName}</p>
            <p className="truncate text-[11px] text-muted-foreground">{tr('Espace commerçant', 'Merchant space')}</p>
          </div>
        </div>

        <p className="px-5 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/80">
          {tr('Pilotage', 'Manage')}
        </p>
        <nav className="space-y-1 px-3">
          {sections.map((item) => {
            const Icon = item.icon;
            const active = section === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSection(item.key)}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <p className="px-5 pb-2 pt-5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/80">
          {tr('Boutique', 'Shop')}
        </p>
        <nav className="space-y-1 px-3">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-3 border-t border-border/70 p-4">
          <div className="flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
            <img src="/icone-app.svg" alt="" className="h-3.5 w-3.5 rounded-[4px]" /> Pléchap
          </div>
          <PreferencesToggle compact />
          <button
            type="button"
            onClick={() => base44.auth.logout('/')}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <LogOut className="h-4 w-4" /> {tr('Se déconnecter', 'Sign out')}
          </button>
        </div>
      </aside>

      <div className="md:pl-[248px]">
        <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-xl">
          <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
            <div className="md:hidden">
              <BrandMark />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="truncate font-display text-lg font-semibold leading-tight">{title}</h1>
              {subtitle ? <p className="truncate text-[11px] text-muted-foreground sm:text-xs">{subtitle}</p> : null}
            </div>
            <div className="flex items-center gap-2">
              <div className="md:hidden">
                <PreferencesToggle compact />
              </div>
              {actions}
              <button
                type="button"
                onClick={() => base44.auth.logout('/')}
                aria-label={tr('Se déconnecter', 'Sign out')}
                className="inline-flex items-center rounded-full border border-border bg-card p-2.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:hidden"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>

          <nav className="flex gap-1.5 overflow-x-auto px-3 pb-2.5 md:hidden">
            {sections.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => onSection(item.key)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  section === item.key ? 'bg-foreground text-background' : 'border border-border bg-card text-muted-foreground'
                }`}
              >
                {item.label}
              </button>
            ))}
            <Link
              to={`/boutique/${merchant.id}`}
              className="shrink-0 rounded-full border border-border bg-card px-4 py-2 text-xs font-semibold text-muted-foreground"
            >
              {tr('Ma boutique', 'My shop')}
            </Link>
          </nav>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-5 sm:px-6 lg:pt-7">
          <div className="space-y-5">{children}</div>
        </main>
      </div>
    </div>
  );
}