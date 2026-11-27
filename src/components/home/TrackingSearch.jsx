import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowRight } from 'lucide-react';
import { usePreferences } from '@/lib/preferences';

export default function TrackingSearch() {
  const [value, setValue] = useState('');
  const navigate = useNavigate();
  const { tr } = usePreferences();

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = value.trim().split('/').filter(Boolean).pop() || '';
    if (!cleaned) return;
    navigate(`/suivi/${encodeURIComponent(cleaned)}`);
  };

  return (
    <form onSubmit={handleSubmit} className="soft-card flex flex-col gap-2 p-2 sm:flex-row sm:items-center">
      <div className="flex flex-1 items-center gap-3 px-3 py-2.5">
        <Search className="h-5 w-5 shrink-0 text-muted-foreground" />
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={tr('Code de suivi ou lien reçu par SMS', 'Tracking code or link received by SMS')}
          className="w-full bg-transparent text-[15px] font-medium outline-none placeholder:text-muted-foreground/80"
          aria-label={tr('Code de suivi', 'Tracking code')}
        />
      </div>
      <button
        type="submit"
        className="group inline-flex items-center justify-center gap-2 rounded-[1.25rem] bg-foreground px-6 py-3.5 text-sm font-semibold text-background transition-transform active:scale-[0.98]"
      >
        {tr('Suivre mon colis', 'Track my parcel')}
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      </button>
    </form>
  );
}