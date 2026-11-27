import { useEffect, useState } from 'react';
import { ImagePlus, Loader2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Image } from '@/components/ui/image';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { usePreferences } from '@/lib/preferences';

const EMPTY = {
  shop_name: '',
  shop_tagline: '',
  shop_logo_url: '',
  shop_cover_url: '',
  phone: '',
  zone: '',
};

export default function ShopCustomizeDialog({ merchant, open, onOpenChange, onUpdated }) {
  const { tr } = usePreferences();
  const [draft, setDraft] = useState(EMPTY);
  const [uploading, setUploading] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setDraft({
      shop_name: merchant?.shop_name || '',
      shop_tagline: merchant?.shop_tagline || '',
      shop_logo_url: merchant?.shop_logo_url || '',
      shop_cover_url: merchant?.shop_cover_url || '',
      phone: merchant?.phone || '',
      zone: merchant?.zone || '',
    });
    setError('');
  }, [open, merchant]);

  const setField = (key) => (event) => {
    const { value } = event.target;
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const upload = (key) => async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(key);
    setError('');
    try {
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
      setDraft((current) => ({ ...current, [key]: file_url }));
    } catch {
      setError(tr("L'image n'a pas pu être envoyée.", 'The image could not be uploaded.'));
    } finally {
      setUploading('');
    }
  };

  const save = async () => {
    const shop_name = draft.shop_name.trim();
    if (!shop_name) {
      setError(tr('Le nom de la boutique est obligatoire.', 'Shop name is required.'));
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        shop_name,
        shop_tagline: draft.shop_tagline.trim().slice(0, 120),
        shop_logo_url: draft.shop_logo_url,
        shop_cover_url: draft.shop_cover_url,
        phone: draft.phone.trim(),
        zone: draft.zone.trim(),
      };
      await base44.auth.updateMe(payload);
      onUpdated?.(payload);
      onOpenChange(false);
    } catch {
      setError(tr("La boutique n'a pas pu être enregistrée.", 'The shop could not be saved.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-lg overflow-y-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle>{tr('Personnaliser ma boutique', 'Customize my shop')}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="shop-cover-input" className="block cursor-pointer">
                <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                  {tr('Photo de devanture', 'Storefront photo')}
                </span>
                <span className="relative flex h-24 items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-muted">
                  {draft.shop_cover_url ? (
                    <Image src={draft.shop_cover_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                      <ImagePlus className="h-4 w-4" /> {tr('Ajouter', 'Add')}
                    </span>
                  )}
                  {uploading === 'shop_cover_url' ? (
                    <span className="absolute inset-0 grid place-items-center bg-background/70">
                      <Loader2 className="h-4 w-4 animate-spin" />
                    </span>
                  ) : null}
                </span>
              </label>
              <input
                id="shop-cover-input"
                type="file"
                accept="image/*"
                onChange={upload('shop_cover_url')}
                className="hidden"
              />
            </div>

            <div>
              <label htmlFor="shop-logo-input" className="block cursor-pointer">
                <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                  {tr('Logo de la boutique', 'Shop logo')}
                </span>
                <span className="relative flex h-24 items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-muted">
                  {draft.shop_logo_url ? (
                    <Image src={draft.shop_logo_url} alt="" className="h-16 w-16 rounded-xl object-cover" />
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                      <ImagePlus className="h-4 w-4" /> {tr('Ajouter', 'Add')}
                    </span>
                  )}
                  {uploading === 'shop_logo_url' ? (
                    <span className="absolute inset-0 grid place-items-center bg-background/70">
                      <Loader2 className="h-4 w-4 animate-spin" />
                    </span>
                  ) : null}
                </span>
              </label>
              <input
                id="shop-logo-input"
                type="file"
                accept="image/*"
                onChange={upload('shop_logo_url')}
                className="hidden"
              />
            </div>
          </div>

          <div>
            <label htmlFor="shop-name" className="mb-1.5 block text-xs font-semibold text-muted-foreground">
              {tr('Nom de la boutique', 'Shop name')}
            </label>
            <Input id="shop-name" value={draft.shop_name} onChange={setField('shop_name')} className="h-11" />
          </div>

          <div>
            <label htmlFor="shop-tagline" className="mb-1.5 block text-xs font-semibold text-muted-foreground">
              {tr('Phrase de présentation', 'Presentation line')}
            </label>
            <Input
              id="shop-tagline"
              value={draft.shop_tagline}
              onChange={setField('shop_tagline')}
              placeholder={tr('Ex : Épicerie fine à Bè, livrée en 30 minutes', 'E.g. Fine grocery in Bè, delivered in 30 minutes')}
              className="h-11"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="shop-phone" className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                {tr('Numéro WhatsApp', 'WhatsApp number')}
              </label>
              <Input
                id="shop-phone"
                value={draft.phone}
                onChange={setField('phone')}
                placeholder="+228 90 00 00 00"
                className="h-11"
              />
            </div>
            <div>
              <label htmlFor="shop-zone" className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                {tr('Zone de livraison', 'Delivery zone')}
              </label>
              <Input
                id="shop-zone"
                value={draft.zone}
                onChange={setField('zone')}
                placeholder={tr('Ex : Bè, Lomé', 'E.g. Bè, Lomé')}
                className="h-11"
              />
            </div>
          </div>

          {error ? <p className="text-xs font-medium text-destructive">{error}</p> : null}

          <button
            type="button"
            onClick={save}
            disabled={saving || Boolean(uploading)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {tr('Enregistrer ma boutique', 'Save my shop')}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}