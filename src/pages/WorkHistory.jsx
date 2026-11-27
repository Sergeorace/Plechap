import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Wallet, CheckCircle2, XCircle, ClipboardList, Bike } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import AppHeader from '@/components/AppHeader';
import HistoryRow from '@/components/history/HistoryRow';
import { apiError, callTrackard } from '@/api/trackard';
import { fcfa } from '@/lib/format';
import { ACTIVE_STATUSES } from '@/lib/status';
import { usePreferences } from '@/lib/preferences';

export default function WorkHistory() {
  const navigate = useNavigate();
  const { tr } = usePreferences();
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const me = await base44.auth.me();
        if (!['commercant', 'livreur'].includes(me.account_type)) {
          navigate('/espace', { replace: true });
          return;
        }
        setData(await callTrackard('work_history'));
      } catch (e) {
        if (e?.response?.status === 401 || e?.status === 401) {
          base44.auth.redirectToLogin('/historique');
          return;
        }
        setError(apiError(e));
      }
    })();
  }, [navigate]);

  const role = data?.role || 'commercant';
  const stats = data?.stats || {};
  const items = (data?.items || []).filter((d) => {
    if (filter === 'all') return true;
    if (filter === 'active') return ACTIVE_STATUSES.includes(d.status);
    return d.status === filter;
  });

  const cards = [
    { label: tr('Toutes', 'All'), value: stats.total ?? 0, icon: ClipboardList },
    { label: tr('En cours', 'In progress'), value: stats.active ?? 0, icon: Bike },
    { label: tr('Livrées', 'Delivered'), value: stats.delivered ?? 0, icon: CheckCircle2 },
    { label: tr('Annulées', 'Cancelled'), value: stats.cancelled ?? 0, icon: XCircle },
    {
      label: role === 'livreur' ? tr('Gains', 'Earnings') : tr('Frais payés', 'Fees paid'),
      value: fcfa(stats.amount || 0),
      icon: Wallet,
    },
  ];

  const filters = [
    { key: 'all', label: tr('Tout', 'All') },
    { key: 'active', label: tr('En cours', 'In progress') },
    { key: 'livree', label: tr('Livrées', 'Delivered') },
    { key: 'annulee', label: tr('Annulées', 'Cancelled') },
  ];

  return (
    <div className="min-h-screen bg-background pb-20">
      <AppHeader
        backTo={role === 'livreur' ? '/livreur' : '/commercant'}
        backLabel={tr('Mon espace', 'My space')}
        subtitle={tr('Historique de mes travaux', 'My work history')}
      />

      <main className="mx-auto max-w-3xl space-y-5 px-4 py-5 sm:px-8">
        {error ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
            {error}
          </div>
        ) : null}

        {!data && !error ? (
          <div className="flex items-center gap-2 py-16 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> {tr('Chargement de votre historique…', 'Loading your history…')}
          </div>
        ) : null}

        {data ? (
          <>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {cards.map(({ label, value, icon: Icon }) => (
                <div key={label} className="soft-card p-3.5">
                  <Icon className="h-4 w-4 text-primary" />
                  <p className="mt-2 font-display text-lg font-semibold leading-none">{value}</p>
                  <p className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              {filters.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setFilter(item.key)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                    filter === item.key
                      ? 'bg-foreground text-background'
                      : 'border border-border bg-card text-muted-foreground'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {items.length ? (
              <div className="space-y-3">
                {items.map((delivery) => (
                  <HistoryRow key={delivery.id} delivery={delivery} role={role} />
                ))}
              </div>
            ) : (
              <div className="soft-card flex flex-col items-center px-6 py-12 text-center">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-muted">
                  <ClipboardList className="h-6 w-6 text-muted-foreground" />
                </span>
                <h3 className="mt-4 text-lg font-semibold">{tr('Aucun travail terminé', 'No completed work yet')}</h3>
                <p className="mt-1 max-w-xs text-sm text-muted-foreground">
                  {role === 'livreur'
                    ? tr(
                        'Vos courses livrées apparaîtront ici avec vos gains.',
                        'Your delivered runs will appear here with your earnings.'
                      )
                    : tr(
                        'Vos courses terminées apparaîtront ici avec le livreur qui les a prises en charge.',
                        'Your completed deliveries will appear here with the courier who handled them.'
                      )}
                </p>
              </div>
            )}
          </>
        ) : null}
      </main>
    </div>
  );
}