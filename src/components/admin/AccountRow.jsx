import { Mail, Phone, MapPin, Trash2, Store, Bike, ShieldCheck, Package } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

const ROLE_LABELS = {
  admin: { label: 'Administrateur', icon: ShieldCheck, tone: 'bg-foreground text-background' },
  commercant: { label: 'Commerçant', icon: Store, tone: 'bg-primary/10 text-primary' },
  livreur: { label: 'Livreur', icon: Bike, tone: 'bg-accent text-accent-foreground' },
};

const joined = (value) =>
  value ? new Date(value).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export default function AccountRow({ account, onDelete, busy }) {
  const role = ROLE_LABELS[account.role === 'admin' ? 'admin' : account.account_type] || {
    label: 'Sans espace',
    icon: Package,
    tone: 'bg-muted text-muted-foreground',
  };
  const RoleIcon = role.icon;
  const name = account.display_name || account.full_name || account.email || 'Compte';
  const initials = name.slice(0, 2).toUpperCase();
  const isAdmin = account.role === 'admin';

  return (
    <div className="flex flex-col gap-3 border-b border-border/60 px-4 py-4 last:border-0 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-muted font-display text-sm font-semibold text-foreground">
          {initials}
        </span>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2">
            <span className="truncate text-sm font-semibold">{name}</span>
            <span className={`pill gap-1 text-[10px] ${role.tone}`}>
              <RoleIcon className="h-3 w-3" /> {role.label}
            </span>
            {!isAdmin && account.courier_status ? (
              <span className="pill bg-muted text-[10px] text-muted-foreground">
                {account.courier_status === 'verifie'
                  ? 'Livreur vérifié'
                  : account.courier_status === 'suspendu'
                    ? 'Livreur suspendu'
                    : 'Livreur en attente'}
              </span>
            ) : null}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
            {account.email ? (
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3 w-3" /> {account.email}
              </span>
            ) : null}
            {account.phone ? (
              <span className="inline-flex items-center gap-1">
                <Phone className="h-3 w-3" /> {account.phone}
              </span>
            ) : null}
            {account.shop_name || account.zone ? (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3" /> {account.shop_name || account.zone}
              </span>
            ) : null}
            <span>Inscrit le {joined(account.created_date)}</span>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-4 sm:gap-5">
        <div className="flex gap-4 text-center">
          <div>
            <p className="font-display text-sm font-semibold leading-none">{account.deliveries_as_merchant}</p>
            <p className="mt-1 text-[9px] uppercase tracking-wide text-muted-foreground">Commandes</p>
          </div>
          <div>
            <p className="font-display text-sm font-semibold leading-none">{account.deliveries_as_courier}</p>
            <p className="mt-1 text-[9px] uppercase tracking-wide text-muted-foreground">Livraisons</p>
          </div>
          <div>
            <p className="font-display text-sm font-semibold leading-none">{account.products}</p>
            <p className="mt-1 text-[9px] uppercase tracking-wide text-muted-foreground">Produits</p>
          </div>
        </div>

        {isAdmin ? (
          <span className="hidden text-[10px] font-semibold uppercase tracking-wide text-muted-foreground sm:block">
            Protégé
          </span>
        ) : (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button
                type="button"
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-full border border-destructive/30 px-3 py-2 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" /> Supprimer
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Supprimer {name} ?</AlertDialogTitle>
                <AlertDialogDescription>
                  Le compte, ses {account.deliveries_as_merchant} commande(s), ses {account.deliveries_as_courier} livraison(s),
                  ses {account.products} produit(s) et son profil livreur seront définitivement effacés. Cette action est
                  irréversible.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Annuler</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => onDelete(account)}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Supprimer définitivement
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    </div>
  );
}