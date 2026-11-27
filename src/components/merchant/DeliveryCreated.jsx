import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, MessageCircle, ExternalLink, KeyRound } from 'lucide-react';

export default function DeliveryCreated({ delivery }) {
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/suivi/${delivery.tracking_token}`;
  const message = `Votre colis Pléchap ${delivery.code} est en préparation. Suivez-le ici : ${link} — Votre code de remise : ${delivery.delivery_code}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="soft-card overflow-hidden">
      <div className="bg-secondary px-6 py-7 text-secondary-foreground">
        <span className="grid h-11 w-11 place-items-center rounded-full bg-white/15">
          <Check className="h-5 w-5" />
        </span>
        <p className="mt-4 text-[11px] uppercase tracking-[0.16em] text-secondary-foreground/60">Course {delivery.code}</p>
        <h1 className="mt-1 text-2xl font-semibold">Course envoyée aux livreurs</h1>
        <p className="mt-2 text-sm text-secondary-foreground/70">
          Partagez le lien de suivi et le code au client. Le livreur ne doit jamais voir ce code.
        </p>
      </div>

      <div className="space-y-4 p-6">
        <div className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-4 text-center">
          <p className="flex items-center justify-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-primary/80">
            <KeyRound className="h-3.5 w-3.5" /> Code de remise du client
          </p>
          <p className="font-display text-4xl font-semibold tracking-[0.4em] text-primary">{delivery.delivery_code}</p>
          <p className="mt-1 text-[11px] text-primary/70">À donner au client, jamais au livreur</p>
        </div>

        <div>
          <p className="text-[13px] font-semibold">Lien de suivi client</p>
          <div className="mt-1.5 flex items-center gap-2 rounded-2xl border border-border bg-muted/50 px-3 py-2.5">
            <span className="flex-1 truncate font-mono text-[11px] text-muted-foreground">{link}</span>
            <button
              type="button"
              onClick={copy}
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-foreground px-3 py-1.5 text-[11px] font-semibold text-background"
            >
              {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copied ? 'Copié' : 'Copier'}
            </button>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-4 py-3.5 text-sm font-semibold text-white"
          >
            <MessageCircle className="h-4 w-4" /> Envoyer sur WhatsApp
          </a>
          <Link
            to={`/commercant/course/${delivery.id}`}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-border px-4 py-3.5 text-sm font-semibold"
          >
            <ExternalLink className="h-4 w-4" /> Voir la course
          </Link>
        </div>

        <Link to="/commercant/nouvelle" className="block text-center text-sm font-semibold text-primary">
          Créer une autre course
        </Link>
      </div>
    </div>
  );
}