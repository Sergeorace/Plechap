import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Store } from 'lucide-react';
import { callTrackard } from '@/api/trackard';
import { Image } from '@/components/ui/image';
import ProductTile from '@/components/market/ProductTile';
import ShopMarquee from '@/components/market/ShopMarquee';
import { usePreferences } from '@/lib/preferences';

export default function HomeMarket() {
  const { tr } = usePreferences();
  const [data, setData] = useState(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const result = await callTrackard('market_home');
        if (alive) setData(result);
      } catch {
        if (alive) setData((current) => current || { products: [], shops: [] });
      }
    };
    load();
    const timer = setInterval(load, 30000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, []);

  const products = data?.products || [];
  const shops = data?.shops || [];

  return (
    <section id="marche" className="mt-14 scroll-mt-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
            {tr('Le marché Pléchap', 'The Pléchap market')}
          </p>
          <h2 className="mt-1 text-3xl font-semibold leading-tight sm:text-4xl">
            {tr('Les boutiques près de vous', 'Shops near you')}
          </h2>
        </div>
        <p className="max-w-sm text-sm text-muted-foreground">
          {tr(
            'Chaque produit publié par un commerçant apparaît ici automatiquement. Cliquez sur un produit pour entrer dans sa boutique.',
            'Every product published by a merchant shows up here automatically. Tap a product to enter its shop.'
          )}
        </p>
      </div>

      {!data ? (
        <div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> {tr('Chargement du marché…', 'Loading the market…')}
        </div>
      ) : products.length ? (
        <div className="space-y-6">
          <ShopMarquee products={products.slice(0, 18)} />

          <div>
            <div className="mb-2 flex items-end justify-between gap-3">
              <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                {tr('Boutiques en ligne', 'Shops online')}
              </h3>
              <p className="text-[11px] font-medium text-muted-foreground">
                {tr(`${shops.length} boutique(s) · ${products.length} produit(s)`, `${shops.length} shop(s) · ${products.length} product(s)`)}
              </p>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {shops.map((shop) => (
                <Link
                  key={shop.id}
                  to={`/boutique/${shop.id}`}
                  className="inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-card py-1.5 pl-1.5 pr-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
                >
                  {shop.logo_url ? (
                    <Image src={shop.logo_url} alt={shop.shop_name} className="h-6 w-6 rounded-full object-cover" />
                  ) : (
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-muted">
                      <Store className="h-3.5 w-3.5 text-primary" />
                    </span>
                  )}
                  {shop.shop_name}
                  <span className="text-muted-foreground">· {shop.products}</span>
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              {tr('Produits du marché', 'Market products')}
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {products.slice(0, 20).map((product) => (
                <ProductTile key={product.id} product={product} />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="soft-card flex flex-col items-center px-6 py-12 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-muted">
            <Store className="h-6 w-6 text-muted-foreground" />
          </span>
          <h3 className="mt-4 text-lg font-semibold">{tr('Le marché ouvre bientôt', 'The market is opening soon')}</h3>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {tr(
              'Les produits des commerçants apparaîtront ici dès leur publication.',
              'Merchant products will appear here as soon as they are published.'
            )}
          </p>
        </div>
      )}
    </section>
  );
}