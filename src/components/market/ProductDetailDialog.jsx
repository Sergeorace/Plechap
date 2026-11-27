import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Image } from '@/components/ui/image';
import { MessageCircle, Phone, ShoppingBag } from 'lucide-react';
import { fcfa } from '@/lib/format';
import { telUrl, whatsappUrl } from '@/lib/contact';
import { usePreferences } from '@/lib/preferences';

export default function ProductDetailDialog({ product, shop, open, onOpenChange, onOrder }) {
  const { tr } = usePreferences();
  const call = product ? telUrl(shop?.phone) : '';
  const write = product
    ? whatsappUrl(shop?.phone, `Bonjour ${shop?.shop_name}, je souhaite commander : ${product.name} (${fcfa(product.price)}).`)
    : '';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md overflow-hidden p-0">
        {product ? (
          <>
            <div className="aspect-[4/3] w-full overflow-hidden bg-muted">
              {product.image_url ? (
                <Image src={product.image_url} alt={product.name} className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full place-items-center">
                  <ShoppingBag className="h-8 w-8 text-muted-foreground/60" />
                </div>
              )}
            </div>
            <div className="space-y-3 p-5">
              <DialogHeader className="space-y-1 text-left">
                <DialogTitle className="text-xl">{product.name}</DialogTitle>
                <div className="flex items-center gap-2">
                  {shop?.shop_logo_url ? (
                    <Image
                      src={shop.shop_logo_url}
                      alt={shop.shop_name}
                      className="h-6 w-6 shrink-0 rounded-full object-cover"
                    />
                  ) : null}
                  <DialogDescription>
                    {shop?.shop_name}
                    {product.category ? ` · ${product.category}` : ''}
                  </DialogDescription>
                </div>
              </DialogHeader>
              <p className="font-display text-2xl font-semibold text-primary">{fcfa(product.price)}</p>
              {product.description ? (
                <p className="text-sm leading-relaxed text-muted-foreground">{product.description}</p>
              ) : null}
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onOrder?.(product)}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground"
                >
                  <ShoppingBag className="h-4 w-4" /> {tr('Commander', 'Order')}
                </button>
                {call ? (
                  <a
                    href={call}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-border px-4 py-3 text-sm font-semibold"
                  >
                    <Phone className="h-4 w-4" /> {tr('Appeler', 'Call')}
                  </a>
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground">
                {tr('Livraison à domicile, paiement à la remise.', 'Home delivery, payment on handover.')}
              </p>
              {write ? (
                <a
                  href={write}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> {tr('Ou commander via WhatsApp', 'Or order via WhatsApp')}
                </a>
              ) : null}
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}