import { Trash2, Package } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { Switch } from '@/components/ui/switch';
import { fcfa } from '@/lib/format';
import { usePreferences } from '@/lib/preferences';

export default function ProductCard({ product, onToggle, onDelete, busy }) {
  const { tr } = usePreferences();

  return (
    <div className="soft-card flex gap-3 p-3">
      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-muted">
        {product.image_url ? (
          <Image src={product.image_url} alt={product.name} className="h-full w-full object-cover" />
        ) : (
          <span className="grid h-full w-full place-items-center text-muted-foreground">
            <Package className="h-5 w-5" />
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{product.name}</p>
            <p className="text-[11px] text-muted-foreground">{product.category || tr('Sans catégorie', 'No category')}</p>
          </div>
          <span className="shrink-0 text-sm font-bold text-primary">{fcfa(product.price)}</span>
        </div>

        <div className="mt-2 flex items-center justify-between">
          <label className="flex items-center gap-2 text-[11px] font-semibold text-muted-foreground">
            <Switch checked={product.available !== false} onCheckedChange={(value) => onToggle(product, value)} disabled={busy} />
            {product.available === false ? tr('Indisponible', 'Unavailable') : tr('En vente', 'On sale')}
          </label>
          <button
            type="button"
            onClick={() => onDelete(product)}
            disabled={busy}
            aria-label={tr('Supprimer', 'Delete')}
            className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}