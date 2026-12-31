import { useState } from 'react';
import { ImagePlus, Loader2, Plus, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usePreferences } from '@/lib/preferences';
import { base44 } from '@/api/base44Client';

export default function ProductForm({ merchant, onSaved }) {
  const { tr } = usePreferences();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', price: '', category: '', description: '', image_url: '' });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const upload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      setError(tr('Format image non autorisé. Utilisez JPG, PNG, WEBP ou GIF.', 'Image format not allowed. Use JPG, PNG, WEBP, or GIF.'));
      event.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError(tr('Image trop volumineuse (max 5 Mo).', 'Image too large (max 5 MB).'));
      event.target.value = '';
      return;
    }
    setUploading(true);
    setError('');
    try {
      const { file_url } = await base44.integrations.Core.UploadPublicFile({ file });
      setForm((current) => ({ ...current, image_url: file_url }));
    } catch (e) {
      setError(tr("L'envoi de la photo a échoué", 'Photo upload failed'));
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await base44.entities.Product.create({
        name: form.name.trim(),
        price: Number(form.price) || 0,
        category: form.category.trim(),
        description: form.description.trim(),
        image_url: form.image_url,
        merchant_user_id: merchant.id,
        shop_name: merchant.shop_name || merchant.display_name || '',
        available: true,
      });
      setForm({ name: '', price: '', category: '', description: '', image_url: '' });
      setOpen(false);
      await onSaved();
    } catch (e) {
      setError(tr("Le produit n'a pas pu être enregistré", 'The product could not be saved'));
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2.5 text-sm font-semibold text-background"
      >
        <Plus className="h-4 w-4" /> {tr('Ajouter un produit', 'Add a product')}
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="soft-card w-full space-y-3 p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold">{tr('Nouveau produit', 'New product')}</h3>
        <button type="button" onClick={() => setOpen(false)} aria-label={tr('Fermer', 'Close')} className="text-muted-foreground hover:text-foreground">
          <X className="h-4 w-4" />
        </button>
      </div>

      {error ? <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">{error}</p> : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="p-name">{tr('Nom du produit', 'Product name')}</Label>
          <Input id="p-name" value={form.name} onChange={set('name')} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="p-price">{tr('Prix (FCFA)', 'Price (FCFA)')}</Label>
          <Input id="p-price" type="number" min="0" value={form.price} onChange={set('price')} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="p-category">{tr('Catégorie', 'Category')}</Label>
          <Input id="p-category" placeholder={tr('Mode, alimentation…', 'Fashion, food…')} value={form.category} onChange={set('category')} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="p-photo">{tr('Photo', 'Photo')}</Label>
          <label
            htmlFor="p-photo"
            className="flex h-10 cursor-pointer items-center gap-2 rounded-md border border-input bg-background px-3 text-sm text-muted-foreground"
          >
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
            {form.image_url ? tr('Photo prête', 'Photo ready') : tr('Ajouter une photo', 'Add a photo')}
          </label>
          <input id="p-photo" type="file" accept="image/*" onChange={upload} className="hidden" />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="p-desc">{tr('Description', 'Description')}</Label>
        <Input id="p-desc" value={form.description} onChange={set('description')} />
      </div>

      <button
        type="submit"
        disabled={saving || uploading}
        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground disabled:opacity-60"
      >
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
        {tr('Enregistrer le produit', 'Save product')}
      </button>
    </form>
  );
}