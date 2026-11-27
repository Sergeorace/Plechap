import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ImagePlus, Loader2, Palette, Pencil } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Image } from '@/components/ui/image';
import { Input } from '@/components/ui/input';
import ShopCustomizeDialog from '@/components/merchant/ShopCustomizeDialog';
import { usePreferences } from '@/lib/preferences';

export default function ShopIdentity({ merchant, onUpdated }) {
  const { tr } = usePreferences();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(merchant.shop_name || '');
  const [saving, setSaving] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const shopName = merchant.shop_name || merchant.display_name || tr('Ma boutique', 'My shop');

  const saveName = async () => {
    const shop_name = draft.trim();
    if (!shop_name) {
      setError(tr("Le nom de la boutique est obligatoire.", 'Shop name is required.'));
      return;
    }
    setSaving(true);
    setError('');
    try {
      await base44.auth.updateMe({ shop_name });
      onUpdated?.({ ...merchant, shop_name });
      setEditing(false);
    } catch (e) {
      setError(tr("Le nom n'a pas pu être enregistré", 'The name could not be saved'));
    } finally {
      setSaving(false);
    }
  };

  const upload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
      await base44.auth.updateMe({ shop_logo_url: file_url });
      onUpdated?.({ ...merchant, shop_logo_url: file_url });
    } catch (e) {
      setError(tr("Le logo n'a pas pu être enregistré", 'The logo could not be saved'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className="soft-card flex flex-wrap items-center gap-4 p-4 sm:p-5">
      {merchant.shop_logo_url ? (
        <Image
          src={merchant.shop_logo_url}
          alt={shopName}
          className="h-16 w-16 shrink-0 rounded-2xl object-cover"
        />
      ) : (
        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-secondary font-display text-2xl font-semibold text-secondary-foreground">
          {shopName.slice(0, 1).toUpperCase()}
        </span>
      )}

      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {tr('Ma boutique', 'My shop')}
        </p>
        {editing ? (
          <div className="mt-1 flex items-center gap-2">
            <Input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={tr('Nom de la boutique', 'Shop name')}
              className="h-10 max-w-xs"
              autoFocus
            />
            <button
              type="button"
              onClick={saveName}
              disabled={saving}
              className="rounded-full bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : tr('Enregistrer', 'Save')}
            </button>
            <button
              type="button"
              onClick={() => {
                setDraft(merchant.shop_name || '');
                setEditing(false);
                setError('');
              }}
              className="text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              {tr('Annuler', 'Cancel')}
            </button>
          </div>
        ) : (
          <h2 className="flex items-center gap-2 truncate text-lg font-semibold leading-tight">
            {shopName}
            <button
              type="button"
              onClick={() => setEditing(true)}
              aria-label={tr('Renommer la boutique', 'Rename shop')}
              className="text-muted-foreground hover:text-foreground"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          </h2>
        )}
        <p className="mt-0.5 text-xs text-muted-foreground">
          {tr('Ce nom et ce logo sont visibles par vos clients.', 'This name and logo are visible to your customers.')}
        </p>
        {error ? <p className="mt-1 text-xs font-medium text-destructive">{error}</p> : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label
          htmlFor="shop-logo"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border px-4 py-2.5 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ImagePlus className="h-3.5 w-3.5" />}
          {merchant.shop_logo_url ? tr('Changer le logo', 'Change logo') : tr('Ajouter le logo', 'Add logo')}
        </label>
        <input id="shop-logo" type="file" accept="image/*" onChange={upload} className="hidden" />

        <button
          type="button"
          onClick={() => setCustomizeOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2.5 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <Palette className="h-3.5 w-3.5" /> {tr('Personnaliser', 'Customize')}
        </button>

        <Link
          to={`/boutique/${merchant.id}`}
          className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2.5 text-xs font-semibold text-background"
        >
          {tr('Voir ma boutique', 'Open my shop')} <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <ShopCustomizeDialog
        merchant={merchant}
        open={customizeOpen}
        onOpenChange={setCustomizeOpen}
        onUpdated={(patch) => onUpdated?.({ ...merchant, ...patch })}
      />
    </section>
  );
}