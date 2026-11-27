import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Loader2, Minus, Plus, ShoppingBag } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Image } from '@/components/ui/image';
import { ZONES } from '@/lib/zones';
import { fcfa } from '@/lib/format';
import { callTrackard, apiError } from '@/api/trackard';
import { usePreferences } from '@/lib/preferences';

const DELIVERY_FEE = 1500;

const inputBase =
  'w-full rounded-2xl border border-border bg-card px-3.5 py-3 text-sm font-medium outline-none transition focus:border-primary/60 focus:ring-4 focus:ring-primary/10';

const emptyForm = (zone) => ({
  client_name: '',
  client_phone: '',
  zone: zone || '',
  dropoff_address: '',
  dropoff_landmark: '',
  dropoff_notes: '',
});

export default function OrderDialog({ product, shop, open, onOpenChange }) {
  const { tr } = usePreferences();
  const [qty, setQty] = useState(1);
  const [form, setForm] = useState(emptyForm(shop?.zone));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    if (!open) return;
    setQty(1);
    setError('');
    setResult(null);
    setForm(emptyForm(shop?.zone));
  }, [open, product?.id, shop?.zone]);

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));
  const total = (Number(product?.price) || 0) * qty + DELIVERY_FEE;
  const ready = Boolean(
    form.client_name.trim() &&
      form.client_phone.trim() &&
      form.zone &&
      form.dropoff_address.trim() &&
      form.dropoff_landmark.trim()
  );

  const submit = async (event) => {
    event.preventDefault();
    if (!ready || submitting || !product) return;
    setSubmitting(true);
    setError('');
    try {
      const data = await callTrackard('order_place', {
        merchant_id: shop?.id,
        product_id: product.id,
        qty,
        ...form,
      });
      setResult(data.delivery);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-md overflow-y-auto p-0">
        {product ? (
          result ? (
            <div className="p-6 text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary/10 text-primary">
                <CheckCircle2 className="h-7 w-7" />
              </span>
              <DialogHeader className="mt-4 space-y-1">
                <DialogTitle className="text-xl">{tr('Commande envoyée', 'Order placed')}</DialogTitle>
                <DialogDescription>
                  {tr(
                    `La boutique ${result.shop_name} prépare votre commande.`,
                    `${result.shop_name} is preparing your order.`
                  )}
                </DialogDescription>
              </DialogHeader>

              <div className="mt-5 rounded-2xl bg-muted px-4 py-3 text-left">
                <p className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  {tr('Référence', 'Reference')}
                </p>
                <p className="font-display text-lg font-semibold">{result.code}</p>
                <p className="mt-1 text-xs text-muted-foreground">{result.items_summary}</p>
                <p className="mt-2 text-sm font-semibold">{fcfa(total)}</p>
              </div>

              <div className="mt-3 rounded-2xl border border-dashed border-primary/40 bg-primary/5 px-4 py-3">
                <p className="text-[11px] uppercase tracking-[0.12em] text-primary/80">
                  {tr('Code de remise', 'Handover code')}
                </p>
                <p className="font-display text-2xl font-semibold tracking-[0.35em] text-primary">
                  {result.delivery_code}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {tr('À donner au livreur à la remise.', 'Give it to the courier on handover.')}
                </p>
              </div>

              <Link
                to={`/suivi/${result.tracking_token}`}
                onClick={() => onOpenChange(false)}
                className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground"
              >
                {tr('Suivre ma commande', 'Track my order')}
              </Link>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                className="mt-2 w-full rounded-full border border-border px-5 py-3 text-sm font-semibold"
              >
                {tr('Continuer mes achats', 'Continue shopping')}
              </button>
            </div>
          ) : (
            <form onSubmit={submit}>
              <div className="flex gap-3 border-b border-border/70 p-4">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-muted">
                  {product.image_url ? (
                    <Image src={product.image_url} alt={product.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="grid h-full place-items-center">
                      <ShoppingBag className="h-6 w-6 text-muted-foreground/60" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <DialogHeader className="space-y-0.5 text-left">
                    <DialogTitle className="truncate text-lg">{product.name}</DialogTitle>
                    <DialogDescription className="truncate">{shop?.shop_name}</DialogDescription>
                  </DialogHeader>
                  <p className="mt-1 font-display text-base font-semibold text-primary">{fcfa(product.price)}</p>
                </div>
              </div>

              <div className="space-y-3 p-4">
                <div className="flex items-center justify-between rounded-2xl border border-border px-3 py-2">
                  <span className="text-[13px] font-semibold">{tr('Quantité', 'Quantity')}</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setQty((value) => Math.max(1, value - 1))}
                      aria-label={tr('Diminuer', 'Decrease')}
                      className="grid h-8 w-8 place-items-center rounded-full border border-border"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center text-sm font-semibold">{qty}</span>
                    <button
                      type="button"
                      onClick={() => setQty((value) => Math.min(20, value + 1))}
                      aria-label={tr('Augmenter', 'Increase')}
                      className="grid h-8 w-8 place-items-center rounded-full border border-border"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="mb-1 block text-[12px] font-semibold">{tr('Votre nom', 'Your name')}</span>
                    <input className={inputBase} value={form.client_name} onChange={set('client_name')} placeholder="Kafui D." />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[12px] font-semibold">{tr('Téléphone', 'Phone')}</span>
                    <input
                      className={inputBase}
                      value={form.client_phone}
                      onChange={set('client_phone')}
                      placeholder="+228 90 00 00 00"
                      inputMode="tel"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1 block text-[12px] font-semibold">{tr('Zone de livraison', 'Delivery zone')}</span>
                  <select className={inputBase} value={form.zone} onChange={set('zone')}>
                    <option value="">{tr('Choisir une zone', 'Choose a zone')}</option>
                    {[...new Set([form.zone, ...ZONES].filter(Boolean))].map((zone) => (
                      <option key={zone} value={zone}>
                        {zone}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1 block text-[12px] font-semibold">{tr('Quartier et adresse', 'Neighbourhood and address')}</span>
                  <input
                    className={inputBase}
                    value={form.dropoff_address}
                    onChange={set('dropoff_address')}
                    placeholder={tr('Adidogomé, Lomé', 'Adidogomé, Lomé')}
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[12px] font-semibold">
                    {tr('Point de repère', 'Landmark')}{' '}
                    <span className="text-[11px] font-normal text-muted-foreground">{tr('obligatoire', 'required')}</span>
                  </span>
                  <input
                    className={inputBase}
                    value={form.dropoff_landmark}
                    onChange={set('dropoff_landmark')}
                    placeholder={tr('Près du château d’eau, portail vert', 'Near the water tower, green gate')}
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[12px] font-semibold">
                    {tr('Instructions', 'Instructions')}{' '}
                    <span className="text-[11px] font-normal text-muted-foreground">{tr('optionnel', 'optional')}</span>
                  </span>
                  <textarea
                    className={`${inputBase} min-h-[64px] resize-none`}
                    value={form.dropoff_notes}
                    onChange={set('dropoff_notes')}
                    placeholder={tr('Appeler en arrivant…', 'Call on arrival…')}
                  />
                </label>

                <div className="space-y-1 rounded-2xl bg-muted px-3.5 py-3 text-sm">
                  <div className="flex justify-between text-muted-foreground">
                    <span>{tr('Produits', 'Products')}</span>
                    <span>{fcfa((Number(product.price) || 0) * qty)}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>{tr('Livraison', 'Delivery')}</span>
                    <span>{fcfa(DELIVERY_FEE)}</span>
                  </div>
                  <div className="flex justify-between border-t border-border/70 pt-1.5 font-semibold">
                    <span>{tr('Total à la remise', 'Total on delivery')}</span>
                    <span>{fcfa(total)}</span>
                  </div>
                </div>

                {error ? (
                  <p className="rounded-2xl border border-destructive/30 bg-destructive/5 px-3.5 py-2.5 text-sm font-medium text-destructive">
                    {error}
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={!ready || submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground transition-transform active:scale-[0.99] disabled:opacity-40"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {submitting ? tr('Envoi de la commande…', 'Sending order…') : tr('Valider ma commande', 'Place my order')}
                </button>
              </div>
            </form>
          )
        ) : null}
      </DialogContent>
    </Dialog>
  );
}