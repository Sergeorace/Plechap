import { Link } from 'react-router-dom';
import { Clock, Loader2, Package, Plus } from 'lucide-react';
import MerchantStats from '@/components/merchant/MerchantStats';
import DeliveryTable from '@/components/merchant/DeliveryTable';
import { usePreferences } from '@/lib/preferences';

export default function MerchantDeliveries({ stats = {}, active = [], history = [], loading }) {
  const { tr } = usePreferences();

  return (
    <>
      <MerchantStats stats={stats} />

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">{tr('Courses en cours', 'Deliveries in progress')}</h2>
            <p className="text-[11px] text-muted-foreground">
              {tr(`${active.length} course(s) active(s)`, `${active.length} active delivery(ies)`)}
            </p>
          </div>
          <Link
            to="/commercant/nouvelle"
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
          >
            <Plus className="h-3.5 w-3.5" /> {tr('Nouvelle course', 'New delivery')}
          </Link>
        </div>

        {loading ? (
          <div className="soft-card flex items-center gap-2 px-4 py-10 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> {tr('Chargement de vos courses…', 'Loading your deliveries…')}
          </div>
        ) : active.length ? (
          <DeliveryTable deliveries={active} />
        ) : (
          <div className="soft-card flex flex-col items-center px-6 py-12 text-center">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-muted">
              <Package className="h-6 w-6 text-muted-foreground" />
            </span>
            <h3 className="mt-4 text-lg font-semibold">{tr('Aucune course en cours', 'No delivery in progress')}</h3>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">
              {tr(
                'Composez une course avec vos produits : les livreurs disponibles la prennent en charge.',
                'Build a delivery from your products: available couriers will pick it up.'
              )}
            </p>
            <Link
              to="/commercant/nouvelle"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-3 text-sm font-semibold text-background"
            >
              <Plus className="h-4 w-4" /> {tr('Créer ma première course', 'Create my first delivery')}
            </Link>
          </div>
        )}
      </section>

      {history.length ? (
        <section>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-1.5 text-base font-semibold">
                <Clock className="h-4 w-4 text-muted-foreground" /> {tr('Courses terminées', 'Completed deliveries')}
              </h2>
              <p className="text-[11px] text-muted-foreground">
                {tr('Livraisons closes et courses annulées', 'Closed deliveries and cancelled orders')}
              </p>
            </div>
            <Link to="/historique" className="text-xs font-semibold text-primary">
              {tr("Tout l'historique", 'Full history')}
            </Link>
          </div>
          <DeliveryTable deliveries={history.slice(0, 10)} />
        </section>
      ) : null}
    </>
  );
}