import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ShoppingBag, Sparkles } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { fcfa } from '@/lib/format';
import { usePreferences } from '@/lib/preferences';

const CARD_WIDTH = 290;
const HALF_WIDTH = CARD_WIDTH / 2;

export default function ShopShowcase3D({ products, onSelect }) {
  const { tr } = usePreferences();
  const items = products.slice(0, 8);
  const count = items.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setIndex(0);
  }, [count]);

  useEffect(() => {
    if (paused || count < 2) return undefined;
    const timer = setInterval(() => setIndex((current) => (current + 1) % count), 4200);
    return () => clearInterval(timer);
  }, [paused, count]);

  if (!count) return null;

  const step = 360 / count;
  const radius = Math.max(300, Math.round(HALF_WIDTH / Math.tan(Math.PI / count)));
  const distance = (position) => {
    const diff = ((position - index) % count + count) % count;
    return Math.min(diff, count - diff);
  };
  const go = (direction) => setIndex((current) => (current + direction + count) % count);

  return (
    <div
      className="relative hidden select-none sm:block"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="relative overflow-hidden rounded-[2rem] border border-border/60 bg-gradient-to-b from-muted/70 via-background to-background px-4 pb-6 pt-2">
        <div className="pointer-events-none absolute inset-0 showcase-grid" />
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-3xl" />

        <div className="relative flex h-[470px] items-center justify-center [perspective:1500px]">
          <div className="showcase-orbit pointer-events-none absolute h-[400px] w-[400px] rounded-full opacity-70" />
          <div className="pointer-events-none absolute bottom-10 h-16 w-[340px] rounded-[100%] bg-foreground/10 blur-2xl" />

          <div
            className="relative h-[360px] w-[290px] [transform-style:preserve-3d] transition-transform duration-700 ease-out"
            style={{ transform: `translateZ(-${radius}px) rotateY(${-index * step}deg)` }}
          >
            {items.map((product, position) => {
              const gap = distance(position);
              const front = gap === 0;
              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => (front ? onSelect(product) : setIndex(position))}
                  aria-label={product.name}
                  className={`absolute inset-0 overflow-hidden rounded-[1.75rem] border bg-card text-left transition-all duration-700 ${
                    front
                      ? 'border-primary/40 shadow-[0_40px_80px_-36px_rgba(28,20,14,0.6)]'
                      : 'border-border/60 shadow-[0_24px_60px_-34px_rgba(28,20,14,0.45)]'
                  }`}
                  style={{
                    transform: `rotateY(${position * step}deg) translateZ(${radius}px)`,
                    opacity: front ? 1 : gap === 1 ? 0.7 : 0.35,
                    zIndex: count - gap,
                  }}
                >
                  <div className="relative aspect-square overflow-hidden bg-muted">
                    {product.image_url ? (
                      <Image
                        src={product.image_url}
                        alt={product.name}
                        className={`h-full w-full object-cover transition-transform duration-700 ${front ? 'scale-105' : ''}`}
                      />
                    ) : (
                      <div className="grid h-full place-items-center">
                        <ShoppingBag className="h-10 w-10 text-muted-foreground/50" />
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-card via-card/40 to-transparent" />
                    {front ? (
                      <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-card/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-primary">
                        <Sparkles className="h-3 w-3" />
                        {tr('En vitrine', 'Featured')}
                      </span>
                    ) : null}
                    {product.category ? (
                      <span className="absolute right-3 top-3 rounded-full bg-foreground/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-background">
                        {product.category}
                      </span>
                    ) : null}
                  </div>
                  <div className="relative flex items-end justify-between gap-3 px-4 pb-4">
                    <div className="min-w-0">
                      <p className="truncate text-base font-semibold leading-tight">{product.name}</p>
                      <p className="mt-0.5 font-display text-lg font-semibold text-primary">{fcfa(product.price)}</p>
                    </div>
                    {front ? (
                      <span className="shrink-0 rounded-full bg-foreground px-3 py-1.5 text-[11px] font-semibold text-background">
                        {tr('Ouvrir', 'Open')}
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label={tr('Produit précédent', 'Previous product')}
            className="grid h-10 w-10 place-items-center rounded-full border border-border bg-card text-muted-foreground shadow-sm transition-colors hover:text-foreground"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="flex flex-col items-center gap-1.5">
            <div className="flex items-center gap-1.5">
              {items.map((product, position) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => setIndex(position)}
                  aria-label={product.name}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    position === index ? 'w-6 bg-primary' : 'w-1.5 bg-border hover:bg-muted-foreground/50'
                  }`}
                />
              ))}
            </div>
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              {tr(`${index + 1} / ${count} · cliquez pour ouvrir`, `${index + 1} / ${count} · tap to open`)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => go(1)}
            aria-label={tr('Produit suivant', 'Next product')}
            className="grid h-10 w-10 place-items-center rounded-full border border-border bg-card text-muted-foreground shadow-sm transition-colors hover:text-foreground"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {count > 1 ? (
          <div className="relative mx-auto mt-3 h-0.5 w-24 overflow-hidden rounded-full bg-border">
            <div
              key={`${index}-${paused}`}
              className="h-full bg-primary"
              style={{
                width: paused ? '100%' : undefined,
                animationName: paused ? 'none' : 'showcase-progress',
                animationDuration: '4200ms',
                animationTimingFunction: 'linear',
                animationFillMode: 'forwards',
              }}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}