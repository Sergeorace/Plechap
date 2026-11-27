import { STATUS } from '@/lib/status';
import { usePreferences } from '@/lib/preferences';

export default function StatusBadge({ status, size = 'sm' }) {
  const { lang } = usePreferences();
  const meta = STATUS[status] || STATUS.en_attente;
  const label = lang === 'en' ? meta.label_en : meta.label;
  return (
    <span
      className={`pill border ${meta.tone} ${size === 'lg' ? 'px-4 py-2 text-[13px]' : 'text-[11px]'}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {label}
    </span>
  );
}