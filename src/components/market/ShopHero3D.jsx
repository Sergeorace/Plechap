import { Link } from 'react-router-dom';
import { MapPin, MessageCircle, Pencil, Phone, ShieldCheck, Store } from 'lucide-react';
import { Image } from '@/components/ui/image';
import ShareShopButton from '@/components/market/ShareShopButton';
import { telUrl, whatsappUrl } from '@/lib/contact';
import { usePreferences } from '@/lib/preferences';

export default function ShopHero3D({ shop, isOwner, onCustomize }) {
  const { tr } = usePreferences();
  const greet = `Bonjour ${shop.shop_name}, je vous contacte depuis Pléchap.`;

  return (
    <section className="relative overflow-hidden rounded-[2rem] border border-border/70 bg-secondary text-secondary-foreground shadow-[0_30px_70px_-40px_rgba(28,20,14,0.7)]">
      {shop.shop_cover_url ? (
        <Image
          src={shop.shop_cover_url}
          alt={shop.shop_name}
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        />
      ) : null}
      <div className="absolute inset-0 bg-gradient-to-br from-secondary via-secondary/90 to-secondary/50" />

      <div className="relative [perspective:1000px]">
        <div className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="shrink-0 [transform-style:preserve-3d] [transform:rotateY(-14deg)_rotateX(5deg)] transition-transform duration-700 hover:[transform:rotateY(0deg)_rotateX(0deg)_translateZ(24px)]">
            {shop.shop_logo_url ? (
              <Image
                src={shop.shop_logo_url}
                alt={shop.shop_name}
                className="h-24 w-24 rounded-[1.75rem] object-cover shadow-[0_24px_45px_-20px_rgba(0,0,0,0.75)] ring-1 ring-white/20"
              />
            ) : (
              <span className="grid h-24 w-24 place-items-center rounded-[1.75rem] bg-white/15 font-display text-3xl font-semibold shadow-[0_24px_45px_-20px_rgba(0,0,0,0.75)] ring-1 ring-white/20">
                {shop.shop_name.slice(0, 1).toUpperCase()}
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1 [transform-style:preserve-3d] [transform:translateZ(30px)]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-secondary-foreground/60">
              {tr('Vitrine officielle', 'Official storefront')}
            </p>
            <h1 className="mt-1 truncate text-3xl font-semibold leading-tight sm:text-4xl">{shop.shop_name}</h1>
            {shop.shop_tagline ? (
              <p className="mt-1.5 max-w-md text-sm leading-relaxed text-secondary-foreground/80">{shop.shop_tagline}</p>
            ) : null}
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] font-medium text-secondary-foreground/70">
              {shop.zone ? (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" /> {shop.zone}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1.5">
                <Store className="h-3.5 w-3.5" /> {tr(`${shop.products} produit(s) en ligne`, `${shop.products} product(s) online`)}
              </span>
            </div>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center gap-2 px-6 pb-6 sm:px-8 sm:pb-8">
          {whatsappUrl(shop.phone, greet) ? (
            <a
              href={whatsappUrl(shop.phone, greet)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground transition-transform active:scale-95"
            >
              <MessageCircle className="h-3.5 w-3.5" /> {tr('Écrire à la boutique', 'Message the shop')}
            </a>
          ) : null}
          <ShareShopButton shop={shop} variant="ghost" />
          {telUrl(shop.phone) ? (
            <a
              href={telUrl(shop.phone)}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-4 py-2.5 text-xs font-semibold"
            >
              <Phone className="h-3.5 w-3.5" /> {tr('Appeler', 'Call')}
            </a>
          ) : null}
          {isOwner ? (
            <>
              <button
                type="button"
                onClick={onCustomize}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-4 py-2.5 text-xs font-semibold hover:bg-white/10"
              >
                <Pencil className="h-3.5 w-3.5" /> {tr('Personnaliser', 'Customize')}
              </button>
              <Link
                to="/commercant"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-4 py-2.5 text-xs font-semibold hover:bg-white/10"
              >
                {tr('Gérer ma boutique', 'Manage my shop')}
              </Link>
            </>
          ) : null}
        </div>
      </div>

      <p className="relative flex items-center gap-1.5 border-t border-white/10 px-6 py-3 text-[11px] font-medium text-secondary-foreground/70 sm:px-8">
        <ShieldCheck className="h-3.5 w-3.5" />
        {tr(
          'Livraison assurée par des livreurs Pléchap, paiement libéré à la remise.',
          'Delivered by Pléchap couriers, payment released on handover.'
        )}
      </p>
    </section>
  );
}