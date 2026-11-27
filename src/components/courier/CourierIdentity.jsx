import { useEffect, useState } from 'react';
import { Bike, Loader2, ArrowRight, ShieldCheck } from 'lucide-react';
import { apiError, callTrackard, saveCourier } from '@/api/trackard';

const inputBase =
  'w-full rounded-2xl border border-border bg-card px-4 py-3.5 text-[15px] font-medium outline-none transition focus:border-primary/60 focus:ring-4 focus:ring-primary/10';

export default function CourierIdentity({ onDone }) {
  const [roster, setRoster] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState('pick');
  const [form, setForm] = useState({ full_name: '', phone: '', zone: 'Lomé', vehicle: 'Moto' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await callTrackard('courier_roster');
        setRoster(res.couriers || []);
      } catch (e) {
        setError(apiError(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const pick = (courier) => {
    saveCourier({ id: courier.id, full_name: courier.full_name, status: courier.status });
    onDone(courier);
  };

  const register = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim() || !form.phone.trim()) return;
    setBusy(true);
    setError('');
    try {
      const res = await callTrackard('courier_register', form);
      pick(res.courier);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-lg">
      <div className="soft-card p-6">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-secondary text-secondary-foreground">
          <Bike className="h-6 w-6" />
        </span>
        <h1 className="mt-5 text-2xl font-semibold">Qui livre aujourd’hui ?</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Sélectionnez votre profil pour ouvrir l’app livreur, ou créez le vôtre : Pléchap vérifie chaque nouveau
          livreur avant sa première course.
        </p>

        {mode === 'pick' ? (
          <div className="mt-5 space-y-2">
            {loading ? (
              <p className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Chargement des livreurs…
              </p>
            ) : roster.length ? (
              roster.map((courier) => (
                <button
                  key={courier.id}
                  onClick={() => pick(courier)}
                  className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-left transition hover:border-primary/40 hover:bg-primary/5"
                >
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-muted font-semibold">
                    {courier.full_name.slice(0, 1)}
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm font-semibold">{courier.full_name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {courier.zone || 'Lomé'} · {courier.vehicle || 'Moto'} · {courier.deliveries_count || 0} courses
                    </span>
                  </span>
                  {courier.status === 'verifie' ? (
                    <span className="pill border border-emerald-200 bg-emerald-50 text-[10px] text-emerald-800">
                      <ShieldCheck className="h-3 w-3" /> Vérifié
                    </span>
                  ) : (
                    <span className="pill border border-amber-200 bg-amber-50 text-[10px] text-amber-900">En attente</span>
                  )}
                </button>
              ))
            ) : (
              <p className="py-4 text-sm text-muted-foreground">Aucun livreur pour le moment.</p>
            )}
            <button onClick={() => setMode('new')} className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-foreground px-5 py-3.5 text-sm font-semibold text-background">
              Je suis un nouveau livreur <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <form onSubmit={register} className="mt-5 space-y-3">
            <input className={inputBase} placeholder="Nom complet" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
            <input className={inputBase} placeholder="Téléphone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} inputMode="tel" />
            <input className={inputBase} placeholder="Zone (ex: Adidogomé)" value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })} />
            <input className={inputBase} placeholder="Véhicule (ex: Moto Yamaha)" value={form.vehicle} onChange={(e) => setForm({ ...form, vehicle: e.target.value })} />
            <button type="submit" disabled={busy} className="w-full rounded-2xl bg-primary px-5 py-4 text-sm font-semibold text-primary-foreground disabled:opacity-50">
              {busy ? 'Création…' : 'Créer mon profil livreur'}
            </button>
            <button type="button" onClick={() => setMode('pick')} className="w-full text-center text-xs font-semibold text-muted-foreground">
              Revenir à la liste
            </button>
          </form>
        )}

        {error ? <p className="mt-4 rounded-xl bg-destructive/5 px-3 py-2 text-xs font-medium text-destructive">{error}</p> : null}
      </div>
    </div>
  );
}