import { Link } from 'react-router-dom';
import { Image } from '@/components/ui/image';
import { ShoppingBag } from 'lucide-react';
import { fcfa } from '@/lib/format';

const wrapperClass =
  'group block w-full overflow-hidden rounded-2xl border border-border/70 bg-card text-left transition-shadow hover:shadow-[0_18px_40px_-24px_rgba(28,20,14,0.35)]';

export default function ProductTile({ product, showShop = true, onClick }) {
  const content = (
    <>
      <div className="relative aspect-square overflow-hidden bg-muted">
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full place-items-center">
            <ShoppingBag className="h-6 w-6 text-muted-foreground/60" />
          </div>
        )}
      </div>
      <div className="space-y-1 p-3">
        <p className="truncate text-sm font-semibold leading-tight">{product.name}</p>
        <p className="text-sm font-bold text-primary">{fcfa(product.price)}</p>
        {showShop ? (
          <div className="flex items-center gap-1.5 pt-0.5">
            {product.shop_logo_url ? (
              <Image
                src={product.shop_logo_url}
                alt={product.shop_name}
                className="h-5 w-5 shrink-0 rounded-full object-cover"
              />
            ) : (
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-muted text-[9px] font-bold uppercase text-muted-foreground">
                {(product.shop_name || '?').slice(0, 2)}
              </span>
            )}
            <span className="truncate text-[11px] font-medium text-muted-foreground">{product.shop_name}</span>
          </div>
        ) : null}
      </div>
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={wrapperClass}>
        {content}
      </button>
    );
  }

  return (
    <Link to={`/boutique/${product.merchant_user_id}`} className={wrapperClass}>
      {content}
    </Link>
  );
}