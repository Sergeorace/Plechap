import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, Minus, Plus, CheckCircle2, Copy, ShoppingBag, ArrowLeft } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import AppHeader from '@/components/AppHeader';
import CourierAssign from '@/components/merchant/CourierAssign';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiError, callTrackard } from '@/api/trackard';
import { fcfa } from '@/lib/format';
import { ZONES } from '@/lib/zones';
import { usePreferences } from '@/lib/preferences';

const emptyForm = {
  client_name: '',
  client_phone: '',
  pickup_landmark: '',
  pickup_address: '',
  dropoff_landmark: '',
  dropoff_address: '',
  zone: '',
  dropoff_notes: '',
  fee: '',
  payment_method: 'mobile_money',
  time_slot: '',
};

export default function NewDelivery() {
  const navigate = useNavigate();
  const { tr } = usePreferences();
  const [user, setUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState({});
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(null);
  const [assignedCourier, setAssignedCourier] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const me = await base44.auth.me();
        if (me.account_type !== 'commercant') {
          navigate('/espace', { replace: true });
          return;
        }
        setUser(me);
        setForm((current) => ({
          ...current,
          pickup_landmark: me.pickup_landmark || '',
        }));
        const page = await base44.entities.Product.filter(
          { merchant_user_id: me.id, available: { $ne: false } },
          { sort: '-created_date', limit: 60 }
        );
        setProducts(page.items || []);
      } catch (e) {
        base44.auth.redirectToLogin('/commercant/nouvelle');
      }
    })();
  }, [navigate]);

  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const changeQty = (product, delta) =>
    setCart((current) => {
      const next = Math.max(0, Math.min(20, (current[product.id] || 0) + delta));
      const copy = { ...current };
      if (next === 0) delete copy[product.id];
      else copy[product.id] = next;
      return copy;
    });

  const selected = products.filter((product) => cart[product.id]).map((product) => ({
    product_id: product.id,
    name: product.name,
    price: Number(product.price) || 0,
    qty: cart[product.id],
  }));
  const itemsTotal = selected.reduce((sum, item) => sum + item.price * item.qty, 0);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!selected.length) {
      setError(tr('Choisissez au moins un produit.', 'Choose at least one product.'));
      return;
    }
    setSaving(true);
    try {
      const result = await callTrackard('merchant_create', {
        ...form,
        fee: Number(form.fee),
        items: selected,
      });
      setCreated(result.delivery);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      setError(apiError(e));
    } finally {
      setSaving(false);
    }
  };

  const copyLink = async () => {
    if (!created) return;
    await navigator.clipboard.writeText(`${window.location.origin}/suivi/${created.tracking_token}`);
  };

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (created) {
    return (
      <div className="min-h-screen bg-background pb-16">
        <AppHeader backTo="/commercant" subtitle={tr('Course confiée', 'Delivery handed over')} />
        <main className="mx-auto max-w-lg px-4 py-8">
          <div className="soft-card p-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-secondary" />
            <h1 className="mt-3 text-2xl font-semibold">{tr('Course publiée', 'Delivery published')}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {tr(
                'Les livreurs disponibles peuvent maintenant la prendre en charge.',
                'Available couriers can now take it on.'
              )}
            </p>
            <p className="mt-5 font-mono text-lg font-bold tracking-[0.2em] text-primary">{created.code}</p>
            <p className="mt-1 text-xs text-muted-foreground">{created.items_summary}</p>
            <button
              type="button"
              onClick={copyLink}
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-border px-4 py-2.5 text-xs font-semibold"
            >
              <Copy className="h-3.5 w-3.5" /> {tr('Copier le lien de suivi client', 'Copy the customer tracking link')}
            </button>
            <div className="mt-5">
              {assignedCourier ? (
                <p className="rounded-2xl bg-accent px-4 py-3 text-xs font-semibold text-accent-foreground">
                  {tr('Livreur choisi : ', 'Courier assigned: ')}
                  {assignedCourier.full_name}
                </p>
              ) : (
                <CourierAssign delivery={created} onAssigned={setAssignedCourier} />
              )}
            </div>
            <div className="mt-6 flex flex-col gap-2">
              <Link
                to="/commercant"
                className="rounded-full bg-foreground px-5 py-3 text-sm font-semibold text-background"
              >
                {tr('Retour à mon espace', 'Back to my space')}
              </Link>
              <Link
                to="/commercant/nouvelle"
                onClick={() => {
                  setCreated(null);
                  setCart({});
                  setForm(emptyForm);
                }}
                className="rounded-full border border-border px-5 py-3 text-sm font-semibold"
              >
                {tr('Créer une autre course', 'Create another delivery')}
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-16">
      <AppHeader backTo="/commercant" subtitle={tr('Nouvelle course', 'New delivery')} />

      <main className="mx-auto max-w-2xl px-4 py-5 sm:px-8">
        <form onSubmit={submit} className="space-y-4">
          <section className="soft-card p-5">
            <h2 className="text-base font-semibold">{tr('1. Produits à livrer', '1. Products to deliver')}</h2>
            {products.length ? (
              <ul className="mt-3 space-y-2">
                {products.map((product) => {
                  const qty = cart[product.id] || 0;
                  return (
                    <li
                      key={product.id}
                      className={`flex items-center gap-3 rounded-2xl border p-3 transition-colors ${
                        qty ? 'border-primary/50 bg-primary/5' : 'border-border'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{product.name}</p>
                        <p className="text-[11px] text-muted-foreground">{fcfa(product.price)}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => changeQty(product, -1)}
                          disabled={!qty}
                          aria-label={tr('Retirer', 'Remove')}
                          className="grid h-8 w-8 place-items-center rounded-full border border-border disabled:opacity-40"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center text-sm font-bold">{qty}</span>
                        <button
                          type="button"
                          onClick={() => changeQty(product, 1)}
                          aria-label={tr('Ajouter', 'Add')}
                          className="grid h-8 w-8 place-items-center rounded-full bg-foreground text-background"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="mt-3 rounded-2xl bg-muted/70 px-4 py-6 text-center">
                <ShoppingBag className="mx-auto h-5 w-5 text-muted-foreground" />
                <p className="mt-2 text-sm font-semibold">{tr('Aucun produit disponible', 'No product available')}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {tr('Ajoutez vos produits depuis votre espace commerçant.', 'Add your products from your merchant space.')}
                </p>
                <Link to="/commercant" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <ArrowLeft className="h-3.5 w-3.5" /> {tr('Gérer mes produits', 'Manage my products')}
                </Link>
              </div>
            )}
            {selected.length ? (
              <p className="mt-3 flex items-center justify-between border-t border-border/70 pt-3 text-sm font-semibold">
                <span>{tr('Valeur des produits', 'Products value')}</span>
                <span>{fcfa(itemsTotal)}</span>
              </p>
            ) : null}
          </section>

          <section className="soft-card space-y-3 p-5">
            <h2 className="text-base font-semibold">{tr('2. Client', '2. Customer')}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="client_name">{tr('Nom du client', 'Customer name')}</Label>
                <Input id="client_name" value={form.client_name} onChange={set('client_name')} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="client_phone">{tr('Téléphone', 'Phone')}</Label>
                <Input id="client_phone" type="tel" value={form.client_phone} onChange={set('client_phone')} required />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dropoff_landmark">{tr('Point de repère de livraison', 'Delivery landmark')}</Label>
              <Input
                id="dropoff_landmark"
                placeholder={tr('Derrière la station CAP, portail bleu', 'Behind the CAP station, blue gate')}
                value={form.dropoff_landmark}
                onChange={set('dropoff_landmark')}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dropoff_address">{tr('Quartier / adresse', 'Area / address')}</Label>
              <Input id="dropoff_address" value={form.dropoff_address} onChange={set('dropoff_address')} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="zone">{tr('Zone de livraison', 'Delivery zone')}</Label>
              <select
                id="zone"
                required
                value={form.zone}
                onChange={set('zone')}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">{tr('Choisir la zone', 'Choose the zone')}</option>
                {ZONES.map((zone) => (
                  <option key={zone} value={zone}>
                    {zone}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-muted-foreground">
                {tr(
                  'Seuls les livreurs de cette zone verront la course en priorité.',
                  'Only couriers working in this zone will see the delivery first.'
                )}
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dropoff_notes">{tr('Note pour le livreur (optionnel)', 'Note for the courier (optional)')}</Label>
              <Input id="dropoff_notes" value={form.dropoff_notes} onChange={set('dropoff_notes')} />
            </div>
          </section>

          <section className="soft-card space-y-3 p-5">
            <h2 className="text-base font-semibold">{tr('3. Retrait et frais', '3. Pickup and fee')}</h2>
            <div className="space-y-1.5">
              <Label htmlFor="pickup_landmark">{tr('Point de repère de la boutique', 'Shop landmark')}</Label>
              <Input
                id="pickup_landmark"
                placeholder={tr('Boutique au Grand Marché, allée B', 'Shop at Grand Marché, aisle B')}
                value={form.pickup_landmark}
                onChange={set('pickup_landmark')}
                required
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="fee">{tr('Frais de livraison (FCFA)', 'Delivery fee (FCFA)')}</Label>
                <Input id="fee" type="number" min="0" value={form.fee} onChange={set('fee')} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="payment_method">{tr('Paiement', 'Payment')}</Label>
                <select
                  id="payment_method"
                  value={form.payment_method}
                  onChange={set('payment_method')}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="mobile_money">Mobile Money</option>
                  <option value="cash">{tr('Espèces à la remise', 'Cash on delivery')}</option>
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="time_slot">{tr('Créneau (optionnel)', 'Time slot (optional)')}</Label>
              <Input
                id="time_slot"
                placeholder={tr('Entre 14h et 16h', 'Between 2pm and 4pm')}
                value={form.time_slot}
                onChange={set('time_slot')}
              />
            </div>
          </section>

          {error ? <p className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">{error}</p> : null}

          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-4 text-sm font-bold text-primary-foreground disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {tr('Confier la course aux livreurs', 'Hand the delivery to couriers')}
          </button>
        </form>
      </main>
    </div>
  );
}