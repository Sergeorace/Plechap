import { useState } from 'react';
import { KeyRound, Loader2, Check, Camera } from 'lucide-react';
import { uploadProof } from '@/api/trackard';

export default function DeliverStep({ onConfirm, busy, error }) {
  const [code, setCode] = useState('');
  const [fileUri, setFileUri] = useState('');
  const [preview, setPreview] = useState('');
  const [uploading, setUploading] = useState(false);

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type) || file.size > 6 * 1024 * 1024) {
      setFileUri('');
      event.target.value = '';
      return;
    }
    setPreview(URL.createObjectURL(file));
    setUploading(true);
    try {
      setFileUri(await uploadProof(file));
    } catch {
      setFileUri('');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const ready = code.replace(/\D/g, '').length === 4;

  return (
    <div className="soft-card p-5">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <KeyRound className="h-5 w-5 text-primary" /> Remise au client
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Demandez au client son code à 4 chiffres. Sans ce code, la course ne peut pas être clôturée.
      </p>

      <input
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
        inputMode="numeric"
        placeholder="• • • •"
        className="mt-4 w-full rounded-2xl border-2 border-border bg-card py-4 text-center font-display text-3xl font-bold tracking-[0.5em] outline-none transition focus:border-primary"
      />

      <div className="mt-3 flex items-center gap-3">
        <label className="flex h-16 flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-muted/40 text-xs font-semibold text-muted-foreground">
          <Camera className="h-4 w-4" /> {preview ? 'Changer la photo' : 'Photo de remise (optionnel)'}
          <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFile} />
        </label>
        {preview ? <img src={preview} alt="Preuve de remise" className="h-16 w-16 rounded-xl object-cover" /> : null}
      </div>
      {uploading ? <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Envoi de la photo…</p> : null}

      <button
        type="button"
        onClick={() => onConfirm({ code, proof_uri: fileUri })}
        disabled={!ready || busy || uploading}
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-secondary px-5 py-4 text-base font-bold text-secondary-foreground active:scale-[0.99] disabled:opacity-40"
      >
        {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Check className="h-5 w-5" />}
        Valider la remise
      </button>
      {error ? <p className="mt-3 rounded-xl bg-destructive/5 px-3 py-2 text-xs font-medium text-destructive">{error}</p> : null}
    </div>
  );
}