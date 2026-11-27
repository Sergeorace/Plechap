import { Check, Circle } from 'lucide-react';
import { TIMELINE_STEPS, stepIndex } from '@/lib/status';
import { dateTime } from '@/lib/format';
import { usePreferences } from '@/lib/preferences';

export default function DeliverySteps({ status }) {
  const { lang, tr } = usePreferences();

  if (status === 'annulee') {
    return (
      <div className="rounded-2xl border border-border bg-muted px-4 py-3 text-sm font-medium text-muted-foreground">
        {tr('Cette course a été annulée.', 'This delivery was cancelled.')}
      </div>
    );
  }

  const current = stepIndex(status);

  return (
    <ol className="space-y-1">
      {TIMELINE_STEPS.map((step, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={step.key} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={`grid h-6 w-6 place-items-center rounded-full border-2 text-[10px] font-bold transition-colors ${
                  done
                    ? 'border-secondary bg-secondary text-secondary-foreground'
                    : active
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border bg-background text-muted-foreground'
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" /> : <Circle className="h-2 w-2 fill-current" />}
              </span>
              {i < TIMELINE_STEPS.length - 1 ? (
                <span className={`w-0.5 flex-1 ${done ? 'bg-secondary/40' : 'bg-border'}`} style={{ minHeight: 22 }} />
              ) : null}
            </div>
            <div className={`pb-3 pt-0.5 text-sm ${active ? 'font-semibold text-foreground' : done ? 'text-foreground/70' : 'text-muted-foreground'}`}>
              {lang === 'en' ? step.label_en : step.label}
              {active ? <span className="ml-2 text-xs font-medium text-primary">{tr('en cours', 'now')}</span> : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function ActivityLog({ events = [] }) {
  const { tr } = usePreferences();

  if (!events.length) {
    return <p className="text-sm text-muted-foreground">{tr('Aucun évènement pour l’instant.', 'No event yet.')}</p>;
  }
  return (
    <ul className="space-y-3">
      {events.map((event) => (
        <li key={event.id} className="flex gap-3">
          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary/70" />
          <div>
            <p className="text-sm font-semibold leading-tight">{event.title}</p>
            {event.detail ? <p className="mt-0.5 text-xs text-muted-foreground">{event.detail}</p> : null}
            <p className="mt-0.5 text-[11px] uppercase tracking-wide text-muted-foreground/70">
              {dateTime(event.created_date)} {event.actor ? `· ${event.actor}` : ''}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}