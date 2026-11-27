import { ShieldCheck, Landmark, Code2, Clock4 } from 'lucide-react';
import { usePreferences } from '@/lib/preferences';

const proofs = [
  { icon: Landmark, fr: ['Adresse par repère', 'Fini les « je ne trouve pas »'], en: ['Landmark address', 'No more “I can’t find it”'] },
  { icon: ShieldCheck, fr: ['Code à 4 chiffres', 'Remise prouvée, litige évité'], en: ['4-digit code', 'Proven handover, no dispute'] },
  { icon: Clock4, fr: ['Suivi instantané', 'Sans application à installer'], en: ['Instant tracking', 'No app to install'] },
  { icon: Code2, fr: ['Paiement protégé', 'Libéré seulement à la remise'], en: ['Protected payment', 'Released only on handover'] },
];

export default function ProofStrip() {
  const { lang } = usePreferences();

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {proofs.map(({ icon: Icon, fr, en }) => {
        const [label, text] = lang === 'en' ? en : fr;
        return (
          <div key={label} className="flex items-start gap-3 rounded-2xl border border-border/70 bg-card/70 px-4 py-3.5">
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" strokeWidth={2} />
            <div>
              <p className="text-sm font-semibold leading-tight">{label}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{text}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}