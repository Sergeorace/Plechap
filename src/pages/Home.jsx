import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { MapPin, ShieldCheck, Store } from 'lucide-react';
import { Image } from '@/components/ui/image';
import BrandMark from '@/components/BrandMark';
import PreferencesToggle from '@/components/PreferencesToggle';
import TrackingSearch from '@/components/home/TrackingSearch';
import HowItWorks from '@/components/home/HowItWorks';
import ProofStrip from '@/components/home/ProofStrip';
import HomeMarket from '@/components/market/HomeMarket';
import FeatureGrid from '@/components/home/FeatureGrid';
import { usePreferences } from '@/lib/preferences';

const HERO_PHOTO = '/images/hero-courier.png';

const fade = {
  hidden: { opacity: 0, y: 18 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.6, delay: i * 0.07, ease: [0.22, 1, 0.36, 1] } }),
};

export default function Home() {
  const { tr } = usePreferences();

  return (
    <div className="min-h-screen overflow-hidden bg-background text-foreground">
      <div className="relative">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[40rem] overflow-hidden sm:h-[52rem]">
          <Image
            src={HERO_PHOTO}
            alt={tr('Livreur Pléchap en tournée à Lomé', 'Pléchap courier on a round in Lomé')}
            className="h-full w-full object-cover object-[68%_18%]"
          />
          <div className="absolute inset-0 bg-background/30" />
          <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/55 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-background via-background/70 to-transparent" />
        </div>

        <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <BrandMark />
          <div className="flex items-center gap-2">
            <PreferencesToggle />
            <Link
              to="/register"
              className="hidden rounded-full bg-foreground px-4 py-2.5 text-sm font-semibold text-background transition-transform active:scale-95 sm:inline-flex"
            >
              {tr('Créer un compte', 'Create account')}
            </Link>
          </div>
        </header>

        <main className="relative z-10 mx-auto max-w-6xl px-5 pb-24 sm:px-8">
          <section className="grid items-center gap-10 pb-14 pt-8 lg:grid-cols-[1.05fr_0.95fr] lg:pt-14">
            <div>
              <motion.span
                variants={fade}
                initial="hidden"
                animate="show"
                className="pill border border-primary/20 bg-primary/10 text-primary"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                Lomé · Agoè · Adidogomé · Baguida
              </motion.span>

              <motion.h1
                variants={fade}
                custom={1}
                initial="hidden"
                animate="show"
                className="mt-5 text-[2.6rem] font-semibold leading-[1.04] sm:text-6xl lg:text-[4.1rem]"
              >
                {tr('Chaque colis arrive.', 'Every parcel arrives.')}
                <span className="block text-primary">{tr('Chaque paiement', 'Every payment')}</span>
                <span className="block">{tr('reste protégé.', 'stays protected.')}</span>
              </motion.h1>

              <motion.p
                variants={fade}
                custom={2}
                initial="hidden"
                animate="show"
                className="mt-5 max-w-xl text-[15px] leading-relaxed text-muted-foreground sm:text-base"
              >
                {tr(
                  "Pléchap est la marketplace de livraison locale au Togo : chaque boutique a sa vitrine avec son nom et son logo, ses produits apparaissent sur le marché, les livreurs choisissent les courses et le paiement n’est libéré qu’à la remise.",
                  'Pléchap is the local delivery marketplace in Togo: every shop has its storefront with its name and logo, its products appear on the market, couriers pick the deliveries, and payment is released only on handover.'
                )}
              </motion.p>

              <motion.div variants={fade} custom={3} initial="hidden" animate="show" className="mt-7">
                <TrackingSearch />
              </motion.div>

              <motion.div variants={fade} custom={4} initial="hidden" animate="show" className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-medium text-muted-foreground">
                <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-secondary" /> {tr('Paiement libéré à la remise', 'Payment released on handover')}</span>
                <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-primary" /> {tr('Repères vérifiés par le livreur', 'Landmarks checked by the courier')}</span>
              </motion.div>

              <motion.div variants={fade} custom={5} initial="hidden" animate="show" className="mt-6">
                <a
                  href="#marche"
                  className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-3 text-sm font-semibold text-background transition-transform active:scale-95"
                >
                  <Store className="h-4 w-4" /> {tr('Découvrir les boutiques', 'Browse the shops')}
                </a>
              </motion.div>
            </div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96, rotate: -1 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
              className="relative mx-auto w-full max-w-sm"
            >
              <div className="soft-card overflow-hidden">
                <div className="flex items-center justify-between bg-secondary px-5 py-4 text-secondary-foreground">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.14em] text-secondary-foreground/60">{tr('Course TCK-4821', 'Delivery TCK-4821')}</p>
                    <p className="mt-0.5 font-display text-lg font-semibold">{tr('En route vers vous', 'On the way to you')}</p>
                  </div>
                  <span className="pill bg-white/15 text-[11px] text-secondary-foreground">18 min</span>
                </div>
                <div className="space-y-5 p-5">
                  <div className="flex items-start gap-3">
                    <span className="mt-1 grid h-2.5 w-2.5 place-items-center rounded-full bg-primary" />
                    <div className="flex-1">
                      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{tr('Retrait validé', 'Pickup confirmed')}</p>
                      <p className="text-sm font-semibold">{tr('Chez Ama Mode · Grand Marché', 'Ama Mode · Grand Marché')}</p>
                    </div>
                  </div>
                  <div className="ml-[4.6rem] h-10 border-l-2 border-dashed border-border" />
                  <div className="flex items-start gap-3">
                    <span className="mt-1 h-2.5 w-2.5 rounded-full border-2 border-primary bg-background" />
                    <div className="flex-1">
                      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{tr('Livraison', 'Delivery')}</p>
                      <p className="text-sm font-semibold">{tr('Adidogomé, près du château d’eau', 'Adidogomé, near the water tower')}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{tr('Portail vert · 2e rue à droite', 'Green gate · 2nd street on the right')}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-2xl bg-muted px-4 py-3">
                    <div className="grid h-9 w-9 place-items-center rounded-full bg-card text-sm font-semibold">K</div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold leading-tight">{tr('Kossi · Yamaha 125', 'Kossi · Yamaha 125')}</p>
                      <p className="text-xs text-muted-foreground">{tr('4,9 ★ · 312 courses', '4.9 ★ · 312 deliveries')}</p>
                    </div>
                    <span className="text-xs font-semibold text-secondary">{tr('Appeler', 'Call')}</span>
                  </div>
                  <div className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 px-4 py-3 text-center">
                    <p className="text-[11px] uppercase tracking-[0.14em] text-primary/80">{tr('Code de remise', 'Handover code')}</p>
                    <p className="font-display text-2xl font-semibold tracking-[0.35em] text-primary">7 4 2 9</p>
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-4 -left-4 hidden -rotate-3 rounded-2xl border border-border bg-card px-3.5 py-2 text-xs font-semibold shadow-md sm:block">
                {tr('Preuve photo archivée ✓', 'Photo proof archived ✓')}
              </div>
            </motion.div>
          </section>

          <HomeMarket />

          <FeatureGrid />

          <section className="mt-14">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <h2 className="max-w-md text-3xl font-semibold leading-tight sm:text-4xl">
                {tr('Une course, quatre preuves', 'One delivery, four proofs')}
              </h2>
              <p className="max-w-sm text-sm text-muted-foreground">
                {tr(
                  'Chaque étape laisse une trace horodatée. Personne ne peut dire « je n’ai rien reçu ».',
                  'Every step leaves a timestamped trace. Nobody can say “I never got it”.'
                )}
              </p>
            </div>
            <HowItWorks />
          </section>

          <section className="mt-14">
            <ProofStrip />
          </section>

          <section className="mt-16 overflow-hidden rounded-[2rem] bg-secondary px-6 py-10 text-secondary-foreground sm:px-10">
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div>
                <h3 className="max-w-lg text-2xl font-semibold leading-snug sm:text-3xl">
                  {tr('Un compte, un rôle, un seul métier par écran.', 'One account, one role, one job per screen.')}
                </h3>
                <p className="mt-2 max-w-md text-sm text-secondary-foreground/70">
                  {tr(
                    'À l’inscription vous choisissez : commerçant pour vendre et confier vos courses, livreur pour choisir les courses à livrer.',
                    'At sign up you choose: merchant to sell and hand over deliveries, courier to pick the deliveries you want to run.'
                  )}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link to="/register" className="rounded-full bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground transition-transform active:scale-95">
                  {tr('Créer mon compte', 'Create my account')}
                </Link>
                <Link to="/login" className="rounded-full border border-white/25 px-6 py-3.5 text-sm font-semibold text-secondary-foreground transition-colors hover:bg-white/10">
                  {tr('Se connecter', 'Sign in')}
                </Link>
              </div>
            </div>
          </section>

          <footer className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-border/70 pt-6 text-xs text-muted-foreground sm:flex-row">
            <BrandMark />
            <p>{tr('Pléchap · Livraison locale sécurisée, Lomé, Togo', 'Pléchap · Secure local delivery, Lomé, Togo')}</p>
            <div className="flex gap-5">
              <Link to="/suivi" className="hover:text-foreground">{tr('Suivre un colis', 'Track a parcel')}</Link>
              <Link to="/login" className="hover:text-foreground">{tr('Connexion', 'Sign in')}</Link>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}