import { KeyRound, MapPin, ShoppingBag, Store, Truck, Wallet } from 'lucide-react';
import { usePreferences } from '@/lib/preferences';

const FEATURES = [
  {
    icon: Store,
    title: ['Vitrine par boutique', 'A storefront per shop'],
    text: [
      'Chaque commerçant a sa page publique avec son nom, son logo et ses coordonnées, prête à partager.',
      'Each merchant has a public page with its name, logo and contact details, ready to share.',
    ],
  },
  {
    icon: ShoppingBag,
    title: ['Marché automatique', 'Automatic market'],
    text: [
      'Un produit publié apparaît aussitôt sur le marché de l’accueil, sans intervention de notre équipe.',
      'A published product shows up on the home market right away, with no action from our team.',
    ],
  },
  {
    icon: Truck,
    title: ['Le bon livreur, la bonne zone', 'The right courier, the right zone'],
    text: [
      'Le commerçant assigne un livreur de confiance, ou les livreurs de la zone prennent la course.',
      'The merchant assigns a trusted courier, or couriers in that zone take the delivery.',
    ],
  },
  {
    icon: KeyRound,
    title: ['Code de remise à 4 chiffres', '4-digit handover code'],
    text: [
      'Seul le client connaît le code : la course ne peut pas être clôturée sans lui.',
      'Only the customer knows the code: a delivery cannot be closed without it.',
    ],
  },
  {
    icon: Wallet,
    title: ['Paiement sous séquestre', 'Payment in escrow'],
    text: [
      'Mobile Money ou espèces : les frais restent bloqués et ne partent qu’après la remise validée.',
      'Mobile Money or cash: the fee stays held and is only released after a validated handover.',
    ],
  },
  {
    icon: MapPin,
    title: ['Suivi partagé par lien', 'Shared tracking link'],
    text: [
      'Le client suit sa course avec un code TCK ou son lien de suivi, jusqu’à la preuve photo.',
      'The customer follows the delivery with a TCK code or tracking link, right up to the photo proof.',
    ],
  },
];

export default function FeatureGrid() {
  const { tr } = usePreferences();

  return (
    <section className="mt-16">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
            {tr('Tout au même endroit', 'All in one place')}
          </p>
          <h2 className="mt-1 max-w-md text-3xl font-semibold leading-tight sm:text-4xl">
            {tr('Vendre, livrer et suivre', 'Sell, deliver and track')}
          </h2>
        </div>
        <p className="max-w-sm text-sm text-muted-foreground">
          {tr(
            'Commerçants, livreurs et clients travaillent sur la même course, chacun avec son écran.',
            'Merchants, couriers and customers work on the same delivery, each on their own screen.'
          )}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature) => (
          <article key={feature.title[0]} className="soft-card p-5">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
              <feature.icon className="h-5 w-5" />
            </span>
            <h3 className="mt-3.5 text-base font-semibold">{tr(feature.title[0], feature.title[1])}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{tr(feature.text[0], feature.text[1])}</p>
          </article>
        ))}
      </div>
    </section>
  );
}