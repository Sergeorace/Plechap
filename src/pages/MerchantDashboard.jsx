import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, Plus } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import MerchantShell from '@/components/merchant/MerchantShell';
import MerchantOverview from '@/components/merchant/MerchantOverview';
import MerchantDeliveries from '@/components/merchant/MerchantDeliveries';
import MerchantProducts from '@/components/merchant/MerchantProducts';
import { apiError, callTrackard } from '@/api/trackard';
import { useDeliveriesLive } from '@/hooks/useDeliveryLive';
import { ACTIVE_STATUSES } from '@/lib/status';
import { usePreferences } from '@/lib/preferences';

export default function MerchantDashboard() {
  const navigate = useNavigate();
  const { tr } = usePreferences();
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('apercu');
  const [products, setProducts] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyProduct, setBusyProduct] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const me = await base44.auth.me();
        if (me.role === 'admin') {
          navigate('/admin', { replace: true });
          return;
        }
        if (me.account_type !== 'commercant') {
          navigate('/espace', { replace: true });
          return;
        }
        setUser(me);
      } catch (e) {
        base44.auth.redirectToLogin('/commercant');
      }
    })();
  }, [navigate]);

  const loadFeed = useCallback(async () => {
    try {
      setData(await callTrackard('merchant_feed'));
      setError('');
    } catch (e) {
      setError(apiError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadProducts = useCallback(async () => {
    const page = await base44.entities.Product.filter(
      { merchant_user_id: user.id },
      { sort: '-created_date', limit: 60 }
    );
    setProducts(page.items || []);
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) return;
    loadFeed();
    loadProducts();
  }, [user?.id, loadFeed, loadProducts]);

  const deliveryIds = (data?.deliveries || []).map((delivery) => delivery.id);
  useDeliveriesLive({ ids: deliveryIds, onChange: loadFeed });

  const toggleProduct = async (product, available) => {
    setBusyProduct(product.id);
    try {
      await base44.entities.Product.update(product.id, { available });
      setProducts((current) => current.map((item) => (item.id === product.id ? { ...item, available } : item)));
    } finally {
      setBusyProduct('');
    }
  };

  const deleteProduct = async (product) => {
    setBusyProduct(product.id);
    try {
      await base44.entities.Product.delete(product.id);
      setProducts((current) => current.filter((item) => item.id !== product.id));
    } finally {
      setBusyProduct('');
    }
  };

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const deliveries = data?.deliveries || [];
  const active = deliveries.filter((d) => ACTIVE_STATUSES.includes(d.status));
  const history = deliveries.filter((d) => !ACTIVE_STATUSES.includes(d.status));
  const shop = user.shop_name || user.display_name || tr('Ma boutique', 'My shop');

  const titles = {
    apercu: tr('Tableau de bord', 'Dashboard'),
    courses: tr('Mes courses', 'My deliveries'),
    produits: tr('Mes produits', 'My products'),
  };

  return (
    <MerchantShell
      merchant={user}
      section={tab}
      onSection={setTab}
      title={titles[tab]}
      subtitle={`${shop} · ${tr('Espace commerçant', 'Merchant space')}`}
      actions={
        <Link
          to="/commercant/nouvelle"
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-transform active:scale-95"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">{tr('Nouvelle course', 'New delivery')}</span>
          <span className="sm:hidden">{tr('Course', 'New')}</span>
        </Link>
      }
    >
      {error ? (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
          {error}
        </div>
      ) : null}

      {tab === 'apercu' ? (
        <MerchantOverview
          merchant={user}
          stats={data?.stats || {}}
          deliveries={deliveries}
          products={products}
          loading={loading}
          onUserUpdated={setUser}
          onSection={setTab}
        />
      ) : tab === 'produits' ? (
        <MerchantProducts
          merchant={user}
          products={products}
          busyProduct={busyProduct}
          onToggle={toggleProduct}
          onDelete={deleteProduct}
          onSaved={loadProducts}
        />
      ) : (
        <MerchantDeliveries stats={data?.stats || {}} active={active} history={history} loading={loading} />
      )}
    </MerchantShell>
  );
}