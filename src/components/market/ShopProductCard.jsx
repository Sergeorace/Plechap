import { ShoppingBag } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { fcfa } from '@/lib/format';
import { usePreferences } from '@/lib/preferences';

export default function ShopProductCard({ product, onSelect }) {
  const { tr } = usePreferences();

  return (
    <button
      type="button"
      onClick={() => onSelect(product)}
      className="group relative w-full overflow-hidden rounded-[1.5rem] border border-border/70 bg-card text-left shadow-[0_1px_2px_rgba(28,20,14,0.04),0_18px_40px_-30px_rgba(28,20,14,0.4)] transition-all duration-500 hover:-translate-y-1 hover:shadow-[0_30px_60px_-32px_rgba(28,20,14,0.5)]"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
          />
        ) : (
          <div className="grid h-full place-items-center">
            <ShoppingBag className="h-7 w-7 text-muted-foreground/50" />
          </div>
        )}
        {product.category ? (
          <span className="absolute left-3 top-3 rounded-full bg-card/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-foreground">
            {product.category}
          </span>
        ) : null}
      </div>

      <div className="p-4">
        <p className="truncate text-base font-semibold leading-tight">{product.name}</p>
        {product.description ? (
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{product.description}</p>
        ) : null}
        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="font-display text-lg font-semibold text-primary">{fcfa(product.price)}</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-foreground px-3 py-1.5 text-[11px] font-semibold text-background">
            {tr('Commander', 'Order')}
          </span>
        </div>
      </div>
    </button>
  );
}