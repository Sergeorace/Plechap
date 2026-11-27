import { useState } from 'react';
import { Store, ArrowRight } from 'lucide-react';
import { newMerchantKey, saveMerchant } from '@/api/trackard';

export default function MerchantOnboarding({ onDone }) {
  const [form, setForm] = useState({ name: '', phone: '', address: '', landmark: '' });
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const ready = form.name.trim() && form.phone.trim() && form.address.trim() && form.landmark.trim();

  const submit = (e) => {
    e.preventDefault();
    if (!ready) return;
    const merchant = {
      key: newMerchantKey(),
      name: form.name.trim(),
      phone: form.phone.trim(),
      pickup_address: form.address.trim(),
      pickup_landmark: form.landmark.trim(),
    };
    saveMerchant(merchant);
    onDone(merchant);
  };

  const input = 'w-full rounded-2xl border border-border bg-card px-4 py-3.5 text-[15px] font-medium outline-none transition focus:border-primary/60 focus:ring-4 focus:ring-primary/10';

  return (
    <form onSubmit={submit} className="soft-card w-full max-w-lg p-7">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary text-primary-foreground">
        <Store className="h-6 w-6" />
      </span>
      <h1 className="mt-5 text-2xl font-semibold">Ouvrez votre espace commerçant</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Aucune inscription compliquée : votre boutique et votre point de retrait suffisent pour envoyer
        votre première course.
      </p>
      <div className="mt-6 space-y-3">
        <input className={input} placeholder="Nom de la boutique" value={form.name} onChange={set('name')} />
        <input className={input} placeholder="Téléphone WhatsApp" value={form.phone} onChange={set('phone')} inputMode="tel" />
        <input className={input} placeholder="Quartier de retrait (ex: Grand Marché, Lomé)" value={form.address} onChange={set('address')} />
        <input className={input} placeholder="Point de repère exact (ex: allée 4, boutique bleue)" value={form.landmark} onChange={set('landmark')} />
      </div>
      <button
        type="submit"
        disabled={!ready}
        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-6 py-4 text-sm font-semibold text-background transition-opacity disabled:opacity-40"
      >
        Créer mon espace
        <ArrowRight className="h-4 w-4" />
      </button>
    </form>
  );
}