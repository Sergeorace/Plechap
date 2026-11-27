import { Share2 } from 'lucide-react';
import { whatsappShareUrl } from '@/lib/contact';
import { usePreferences } from '@/lib/preferences';

export default function ShareShopButton({ shop, variant = 'primary' }) {
  const { tr } = usePreferences();
  const link = `${window.location.origin}/boutique/${shop.id}`;
  const message = tr(
    `Découvrez ${shop.shop_name} sur Pléchap : ${link}`,
    `Check out ${shop.shop_name} on Pléchap: ${link}`
  );

  const styles =
    variant === 'primary'
      ? 'bg-primary text-primary-foreground'
      : 'border border-white/25 text-secondary-foreground hover:bg-white/10';

  return (
    <a
      href={whatsappShareUrl(message)}
      target="_blank"
      rel="noreferrer"
      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-bold transition-transform active:scale-95 ${styles}`}
    >
      <Share2 className="h-3.5 w-3.5" />
      {tr('Partager', 'Share')}
    </a>
  );
}