import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Loader2, Store } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import AppHeader from '@/components/AppHeader';
import ProductDetailDialog from '@/components/market/ProductDetailDialog';
import OrderDialog from '@/components/market/OrderDialog';
import CourierCard from '@/components/market/CourierCard';
import ShopHero3D from '@/components/market/ShopHero3D';
import ShopShowcase3D from '@/components/market/ShopShowcase3D';
import ShopProductCard from '@/components/market/ShopProductCard';
import ShopCustomizeDialog from '@/components/merchant/ShopCustomizeDialog';
import { callTrackard } from '@/api/trackard';
import { usePreferences } from '@/lib/preferences';

export default function Shop() {
  const { merchantId } = useParams();
  const { tr } = usePreferences();
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('loading');
  const [me, setMe] = useState(null);
  const [selected, setSelected] = useState(null);
  const [ordering, setOrdering] = useState(null);
  const [customizeOpen, setCustomizeOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const result = await callTrackard('shop_public', { merchant_id: merchantId });
      setData(result);
      setStatus('ready');
    } catch (e) {
      setStatus((current) => (current === 'ready' ? current : 'missing'));
    }
  }, [merchantId]);

  useEffect(() => {
    setStatus('loading');
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    base44.auth.me().then(setMe).catch(() => setMe(null));
  }, []);

  useEffect(() => {
    if (status !== 'missing') return undefined;
    const meta = document.createElement('meta');
    meta.name = 'prerender-status-code';
    meta.content = '404';
    document.head.appendChild(meta);
    return () => document.head.removeChild(meta);
  }, [status]);

  const shop = data?.shop;
  const products = data?.products || [];
  const couriers = data?.couriers || [];
  const isOwner = Boolean(me?.id && me.id === merchantId);

  return (
    <div className="min-h-screen bg-background pb-20">
      <AppHeader backTo="/" subtitle={shop ? shop.shop_name : tr('Boutique', 'Shop')} />

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-6 sm:px-8">
        {status === 'loading' ? (
          <div className="flex items-center gap-2 py-12 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> {tr('Ouverture de la boutique…', 'Opening the shop…')}
          </div>
        ) : status === 'missing' ? (
          <div className="soft-card flex flex-col items-center px-6 py-14 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-muted">
              <Store className="h-6 w-6 text-muted-foreground" />
            </span>
            <h1 className="mt-4 text-lg font-semibold">{tr('Boutique introuvable', 'Shop not found')}</h1>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">
              {tr('Ce commerçant n’a pas encore de boutique ouverte.', 'This merchant has no open shop yet.')}
            </p>
            <Link to="/" className="mt-5 rounded-full bg-foreground px-5 py-3 text-sm font-semibold text-background">
              {tr('Retour au marché', 'Back to the market')}
            </Link>
          </div>
        ) : (
          <>
            <ShopHero3D shop={shop} isOwner={isOwner} onCustomize={() => setCustomizeOpen(true)} />

            <section>
              <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold">{tr('La vitrine en 3D', 'The 3D showcase')}</h2>
                  <p className="text-xs text-muted-foreground">
                    {tr(
                      'Faites tourner la vitrine et ouvrez un produit pour commander.',
                      'Spin the showcase and open a product to order.'
                    )}
                  </p>
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
                  {tr('Vue 3D', '3D view')}
                </span>
              </div>
              {products.length ? (
                <ShopShowcase3D products={products} onSelect={setSelected} />
              ) : (
                <div className="soft-card px-5 py-10 text-center text-sm text-muted-foreground">
                  {tr('La vitrine se remplira dès votre premier produit.', 'The showcase fills up with your first product.')}
                </div>
              )}
            </section>

            <section>
              <h2 className="mb-3 text-xl font-semibold">{tr('Produits', 'Products')}</h2>
              {products.length ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {products.map((product) => (
                    <ShopProductCard key={product.id} product={product} onSelect={setSelected} />
                  ))}
                </div>
              ) : (
                <div className="soft-card px-5 py-10 text-center text-sm text-muted-foreground">
                  {tr('Aucun produit en ligne pour le moment.', 'No product online yet.')}
                </div>
              )}
            </section>

            <section>
              <div className="mb-3 flex items-end justify-between gap-3">
                <h2 className="text-xl font-semibold">{tr('Livreurs disponibles', 'Available couriers')}</h2>
                {isOwner ? (
                  <Link to="/commercant/nouvelle" className="text-xs font-semibold text-primary">
                    {tr('Confier une course', 'Hand over a delivery')}
                  </Link>
                ) : null}
              </div>
              {couriers.length ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {couriers.map((courier) => (
                    <CourierCard key={courier.id} courier={courier} />
                  ))}
                </div>
              ) : (
                <div className="soft-card px-5 py-10 text-center text-sm text-muted-foreground">
                  {tr('Aucun livreur vérifié pour le moment.', 'No verified courier right now.')}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <ProductDetailDialog
        product={selected}
        shop={shop}
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        onOrder={(product) => {
          setSelected(null);
          setOrdering(product);
        }}
      />

      <OrderDialog
        product={ordering}
        shop={shop}
        open={Boolean(ordering)}
        onOpenChange={(open) => {
          if (!open) setOrdering(null);
        }}
      />

      <ShopCustomizeDialog
        merchant={shop}
        open={customizeOpen}
        onOpenChange={setCustomizeOpen}
        onUpdated={load}
      />
    </div>
  );
}