import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Search, ArrowRight, HelpCircle } from 'lucide-react';
import BrandMark from '@/components/BrandMark';

export default function TrackingLookup() {
  const [value, setValue] = useState('');
  const navigate = useNavigate();

  const submit = (e) => {
    e.preventDefault();
    const cleaned = value.trim().split('/').filter(Boolean).pop() || '';
    if (cleaned) navigate(`/suivi/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="mx-auto flex w-full max-w-md items-center justify-between px-5 py-5">
        <BrandMark />
        <Link to="/" className="text-xs font-semibold text-muted-foreground">Accueil</Link>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 pb-16">
        <h1 className="text-3xl font-semibold leading-tight">Où est mon colis ?</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Entrez le code reçu par SMS (ex. TCK-4821) ou collez le lien de suivi. Aucune installation, aucun compte.
        </p>

        <form onSubmit={submit} className="mt-6 space-y-3">
          <div className="flex items-center gap-2 rounded-2xl border border-border bg-card px-4 py-1 shadow-sm focus-within:border-primary/60">
            <Search className="h-5 w-5 text-muted-foreground" />
            <input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="TCK-4821 ou lien de suivi"
              className="w-full bg-transparent py-3.5 text-[15px] font-medium outline-none placeholder:text-muted-foreground/70"
            />
          </div>
          <button
            type="submit"
            disabled={!value.trim()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-4 text-sm font-semibold text-primary-foreground disabled:opacity-40"
          >
            Suivre ma livraison <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-8 rounded-2xl border border-border bg-card/70 p-4">
          <p className="flex items-center gap-2 text-[13px] font-semibold"><HelpCircle className="h-4 w-4 text-primary" /> Comment ça marche</p>
          <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-muted-foreground">
            <li>• Le commerçant vous envoie un lien et un code à 4 chiffres.</li>
            <li>• Suivez le livreur en direct, sans rien installer.</li>
            <li>• Ne donnez le code qu’au moment de la remise : il libère le paiement.</li>
          </ul>
        </div>
      </main>
    </div>
  );
}