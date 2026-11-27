import { useCallback, useEffect, useState } from 'react';
import { Loader2, Search, Users } from 'lucide-react';
import AccountRow from '@/components/admin/AccountRow';
import { apiError, callTrackard } from '@/api/trackard';

export default function AccountsPanel() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await callTrackard('admin_accounts');
      setAccounts(data?.accounts || []);
      setError('');
    } catch (e) {
      setError(apiError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (account) => {
    setBusy(account.id);
    setError('');
    try {
      await callTrackard('admin_delete_account', { user_id: account.id });
      setAccounts((list) => list.filter((item) => item.id !== account.id));
    } catch (e) {
      setError(apiError(e));
    } finally {
      setBusy('');
    }
  };

  const needle = query.trim().toLowerCase();
  const filtered = needle
    ? accounts.filter((account) =>
        [account.display_name, account.full_name, account.email, account.phone, account.shop_name]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(needle))
      )
    : accounts;

  const merchants = accounts.filter((account) => account.account_type === 'commercant').length;
  const couriers = accounts.filter((account) => account.account_type === 'livreur').length;

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: 'Comptes', value: accounts.length },
          { label: 'Commerçants', value: merchants },
          { label: 'Livreurs', value: couriers },
        ].map((item) => (
          <div key={item.label} className="soft-card p-3.5">
            <p className="font-display text-xl font-semibold leading-none">{item.value}</p>
            <p className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground">{item.label}</p>
          </div>
        ))}
      </div>

      <label className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5">
        <Search className="h-4 w-4 text-muted-foreground" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Rechercher un nom, un e-mail ou un téléphone"
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </label>

      {error ? (
        <p className="rounded-2xl bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">{error}</p>
      ) : null}

      <div className="soft-card overflow-hidden">
        {loading ? (
          <p className="flex items-center gap-2 px-4 py-10 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Chargement des comptes…
          </p>
        ) : filtered.length ? (
          filtered.map((account) => (
            <AccountRow key={account.id} account={account} onDelete={remove} busy={busy === account.id} />
          ))
        ) : (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <Users className="h-6 w-6 text-muted-foreground" />
            <p className="mt-3 text-sm font-semibold">Aucun compte trouvé</p>
            <p className="mt-1 text-xs text-muted-foreground">Ajustez votre recherche pour voir d’autres comptes.</p>
          </div>
        )}
      </div>

      <p className="rounded-2xl bg-muted/60 px-4 py-3 text-[11px] leading-relaxed text-muted-foreground">
        La suppression retire le compte et tout ce qui lui est rattaché : commandes, livraisons, produits, profil livreur et
        journal des courses. Les comptes administrateurs sont protégés.
      </p>
    </section>
  );
}