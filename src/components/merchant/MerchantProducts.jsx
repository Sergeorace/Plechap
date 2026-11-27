import { Link } from 'react-router-dom';
import { ArrowUpRight, ShoppingBag } from 'lucide-react';
import ProductCard from '@/components/merchant/ProductCard';
import ProductForm from '@/components/merchant/ProductForm';
import { usePreferences } from '@/lib/preferences';

export default function MerchantProducts({ merchant, products = [], busyProduct, onToggle, onDelete, onSaved }) {
  const { tr } = usePreferences();
  const online = products.filter((product) => product.available !== false).length;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">{tr('Catalogue produits', 'Product catalog')}</h2>
          <p className="text-[11px] text-muted-foreground">
            {tr(
              `${online} produit(s) en vente sur ${products.length}`,
              `${online} product(s) on sale out of ${products.length}`
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to={`/boutique/${merchant.id}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {tr('Voir ma boutique', 'View my shop')} <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <ProductForm merchant={merchant} onSaved={onSaved} />
        </div>
      </div>

      {products.length ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              busy={busyProduct === product.id}
              onToggle={onToggle}
              onDelete={onDelete}
            />
          ))}
        </div>
      ) : (
        <div className="soft-card flex flex-col items-center px-6 py-12 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-muted">
            <ShoppingBag className="h-6 w-6 text-muted-foreground" />
          </span>
          <h3 className="mt-4 text-lg font-semibold">{tr('Aucun produit en vente', 'No products yet')}</h3>
          <p className="mt-1 max-w-xs text-sm text-muted-foreground">
            {tr(
              'Ajoutez vos premiers produits pour créer une course en quelques secondes.',
              'Add your first products to create a delivery in seconds.'
            )}
          </p>
        </div>
      )}

      <p className="rounded-2xl bg-muted/60 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        {tr(
          'Chaque produit publié apparaît automatiquement dans le marché et sur votre vitrine en 3D.',
          'Every published product appears automatically in the market and in your 3D showcase.'
        )}
      </p>
    </section>
  );
}