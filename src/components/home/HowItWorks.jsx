import { usePreferences } from '@/lib/preferences';

const steps = [
  {
    n: '01',
    fr: {
      title: 'Le commerçant choisit ses produits',
      text: 'Il compose la course avec les produits de sa boutique, puis la confie aux livreurs Pléchap.',
    },
    en: {
      title: 'The merchant picks the products',
      text: 'They build the delivery from their shop products, then hand it over to Pléchap couriers.',
    },
  },
  {
    n: '02',
    fr: {
      title: 'Le livreur choisit sa course',
      text: 'Il voit les produits, le repère de retrait et les frais, puis accepte la course qui lui convient.',
    },
    en: {
      title: 'The courier picks the delivery',
      text: 'They see the products, pickup landmark and fee, then accept the delivery that suits them.',
    },
  },
  {
    n: '03',
    fr: {
      title: 'Le client suit en direct',
      text: 'Une page web ultra-légère, sans application ni compte, mise à jour en temps réel.',
    },
    en: {
      title: 'The customer follows live',
      text: 'An ultra-light web page, no app and no account, updated in real time.',
    },
  },
  {
    n: '04',
    fr: {
      title: 'La remise libère le paiement',
      text: 'Le client donne son code à 4 chiffres. Le paiement est libéré, la preuve est archivée.',
    },
    en: {
      title: 'Handover releases the payment',
      text: 'The customer gives their 4-digit code. Payment is released and the proof is archived.',
    },
  },
];

export default function HowItWorks() {
  const { lang } = usePreferences();

  return (
    <div className="relative grid gap-6 md:grid-cols-4">
      <div className="pointer-events-none absolute left-6 top-6 hidden h-px w-[calc(100%-3rem)] bg-gradient-to-r from-border via-border to-transparent md:block" />
      {steps.map(({ n, fr, en }) => {
        const copy = lang === 'en' ? en : fr;
        return (
          <div key={n} className="relative">
            <span className="relative z-10 inline-grid h-12 w-12 place-items-center rounded-full border border-border bg-background font-display text-sm font-semibold text-primary">
              {n}
            </span>
            <h4 className="mt-4 text-lg font-semibold">{copy.title}</h4>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{copy.text}</p>
          </div>
        );
      })}
    </div>
  );
}