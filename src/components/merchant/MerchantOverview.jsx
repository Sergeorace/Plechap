import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, Clock, Package, ShoppingBag, Truck } from 'lucide-react';
import ShopIdentity from '@/components/merchant/ShopIdentity';
import MerchantStats from '@/components/merchant/MerchantStats';
import SalesChart from '@/components/merchant/SalesChart';
import DeliveryTable from '@/components/merchant/DeliveryTable';
import { ACTIVE_STATUSES } from '@/lib/status';
import { usePreferences } from '@/lib/preferences';

export default function MerchantOverview({ merchant, stats = {}, deliveries = [], products = [], loading, onUserUpdated, onSection }) {
  const { tr } = usePreferences();
  const active = deliveries.filter((delivery) => ACTIVE_STATUSES.includes(delivery.status));
  const recent = deliveries.slice(0, 5);
  const unassigned = active.filter((delivery) => delivery.status === 'en_attente').length;
  const onTheWay = active.filter((delivery) => ['retiree', 'en_route'].includes(delivery.status)).length;
  const offline = products.filter((product) => product.available === false).length;

  const priorities = [
    { key: 'courses', label: tr('Courses à attribuer', 'Deliveries to assign'), value: unassigned, icon: Clock },
    { key: 'courses', label: tr('Colis en route', 'Parcels on the way'), value: onTheWay, icon: Truck },
    { key: 'produits', label: tr('Produits en vente', 'Products on sale'), value: products.length, icon: ShoppingBag },
    { key: 'produits', label: tr('Produits indisponibles', 'Unavailable products'), value: offline, icon: Package },
  ];

  return (
    <>
      <ShopIdentity merchant={merchant} onUpdated={onUserUpdated} />

      <MerchantStats stats={stats} />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <SalesChart series={stats.series || []} />

        <section className="soft-card flex flex-col p-5">
          <h2 className="text-base font-semibold">{tr('À suivre maintenant', 'What needs attention')}</h2>
          <p className="text-[11px] text-muted-foreground">
            {tr('Les points à traiter pour votre boutique', 'The items to handle for your shop')}
          </p>

          <div className="mt-3 divide-y divide-border/60">
            {priorities.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => onSection(item.key)}
                  className="group flex w-full items-center gap-3 py-2.5 text-left"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-xs font-medium text-muted-foreground">{item.label}</span>
                  <span className="text-sm font-semibold">{item.value}</span>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </button>
              );
            })}
          </div>

          <Link
            to="/commercant/nouvelle"
            className="mt-auto inline-flex items-center justify-center gap-2 rounded-xl bg-foreground px-4 py-2.5 text-xs font-semibold text-background"
          >
            {tr('Créer une course', 'Create a delivery')} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      </div>

      <section>
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">{tr('Dernières courses', 'Latest deliveries')}</h2>
            <p className="text-[11px] text-muted-foreground">
              {tr('Commandes clients et courses créées', 'Customer orders and deliveries created')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSection('courses')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary"
          >
            {tr('Tout voir', 'View all')} <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {loading ? (
          <div className="soft-card px-4 py-10 text-center text-sm text-muted-foreground">
            {tr('Chargement de votre activité…', 'Loading your activity…')}
          </div>
        ) : recent.length ? (
          <DeliveryTable deliveries={recent} />
        ) : (
          <div className="soft-card flex flex-col items-center px-6 py-12 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-muted">
              <Package className="h-6 w-6 text-muted-foreground" />
            </span>
            <h3 className="mt-4 text-lg font-semibold">{tr('Aucune course pour le moment', 'No delivery yet')}</h3>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">
              {tr(
                'Publiez vos produits puis créez une course : les livreurs disponibles la prennent en charge.',
                'Publish your products then create a delivery: available couriers will pick it up.'
              )}
            </p>
            <Link
              to="/commercant/nouvelle"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
            >
              {tr('Créer ma première course', 'Create my first delivery')}
            </Link>
          </div>
        )}
      </section>

      <p className="rounded-2xl bg-muted/60 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        {tr(
          'Les encaissements Mobile Money restent sous séquestre Pléchap et sont libérés au livreur seulement après validation du code de remise.',
          'Mobile Money payments stay in Pléchap escrow and are released to the courier only after the handover code is validated.'
        )}
      </p>
    </>
  );
}