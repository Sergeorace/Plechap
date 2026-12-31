import { useState } from 'react';
import { Camera, Check, Loader2, X } from 'lucide-react';
import { uploadProof } from '@/api/trackard';

export default function PickupStep({ onConfirm, busy, error }) {
  const [preview, setPreview] = useState('');
  const [fileUri, setFileUri] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type) || file.size > 6 * 1024 * 1024) {
      setUploadError('Image invalide (JPG/PNG/WEBP, max 6 Mo).');
      setFileUri('');
      event.target.value = '';
      return;
    }
    setPreview(URL.createObjectURL(file));
    setUploading(true);
    setUploadError('');
    try {
      setFileUri(await uploadProof(file));
    } catch {
      setUploadError('Photo non envoyée. Réessayez ou confirmez sans photo.');
      setFileUri('');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  return (
    <div className="soft-card p-5">
      <h2 className="text-lg font-semibold">Valider le retrait</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Photographiez le colis chez la boutique. Cette preuve protège le commerçant et vous.
      </p>

      {preview ? (
        <div className="relative mt-4 overflow-hidden rounded-2xl">
          <img src={preview} alt="Aperçu du colis" className="h-44 w-full object-cover" />
          <button
            type="button"
            onClick={() => { setPreview(''); setFileUri(''); }}
            className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-black/60 text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <label className="mt-4 flex h-32 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-border bg-muted/40 text-sm font-semibold text-muted-foreground">
          <Camera className="h-6 w-6" />
          Prendre la photo du colis
          <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFile} />
        </label>
      )}

      {uploading ? <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Envoi de la photo…</p> : null}
      {uploadError ? <p className="mt-2 text-xs font-medium text-destructive">{uploadError}</p> : null}

      <button
        type="button"
        onClick={() => onConfirm(fileUri)}
        disabled={busy || uploading}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-4 text-base font-bold text-primary-foreground active:scale-[0.99] disabled:opacity-50"
      >
        {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />}
        J’ai récupéré le colis
      </button>
      {!preview ? (
        <button type="button" onClick={() => onConfirm('')} disabled={busy} className="mt-2 w-full py-2 text-xs font-semibold text-muted-foreground">
          Confirmer sans photo
        </button>
      ) : null}
      {error ? <p className="mt-3 rounded-xl bg-destructive/5 px-3 py-2 text-xs font-medium text-destructive">{error}</p> : null}
    </div>
  );
}