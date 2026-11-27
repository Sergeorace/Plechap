import { Link } from 'react-router-dom';
import { Store, Bike, MapPinned, ArrowUpRight } from 'lucide-react';

const roles = [
  {
    to: '/commercant',
    icon: Store,
    title: 'Je livre mes clients',
    text: 'Créez une course en 40 secondes, partagez le lien de suivi, encaissez sans litige.',
    cta: 'Espace commerçant',
    tone: 'bg-primary text-primary-foreground',
  },
  {
    to: '/livreur',
    icon: Bike,
    title: 'Je suis livreur',
    text: 'Acceptez les courses proches, validez le retrait et la remise en deux touches.',
    cta: 'Ouvrir l’app livreur',
    tone: 'bg-secondary text-secondary-foreground',
  },
  {
    to: '/suivi',
    icon: MapPinned,
    title: 'J’attends un colis',
    text: 'Suivez le livreur en direct et donnez votre code à la remise, rien à installer.',
    cta: 'Suivre une course',
    tone: 'bg-accent text-accent-foreground',
  },
];

export default function RoleCards() {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {roles.map(({ to, icon: Icon, title, text, cta, tone }) => (
        <Link
          key={to}
          to={to}
          className="group soft-card flex flex-col justify-between p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-28px_rgba(28,20,14,0.4)]"
        >
          <div>
            <span className={`grid h-12 w-12 place-items-center rounded-2xl ${tone}`}>
              <Icon className="h-6 w-6" />
            </span>
            <h3 className="mt-5 text-xl font-semibold">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
          </div>
          <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground/80">
            {cta}
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </span>
        </Link>
      ))}
    </div>
  );
}