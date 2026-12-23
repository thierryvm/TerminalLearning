import { useState } from 'react';
import { Button } from './ui/button';
import { setAnalyticsOff, useAnalyticsOff } from '../lib/analyticsOptOut';

export interface AnalyticsOptOutCopy {
  lead: string;
  turnOff: string;
  turnOn: string;
  off: string;
  on: string;
  failed: string;
}

/** The switch of /privacy that takes this device out of the audience measurement. */
export function AnalyticsOptOut({ copy }: { copy: AnalyticsOptOutCopy }) {
  const off = useAnalyticsOff();
  const [failed, setFailed] = useState(false);
  return (
    <div className="mt-4 pt-4 border-t border-[var(--github-border-primary)]">
      <p className="text-sm mb-3">{copy.lead}</p>
      <div className="flex flex-col sm:flex-row sm:items-center gap-x-4 gap-y-2">
        <Button type="button" variant="emerald-soft" size="tl-nav-cta" className="self-start" onClick={() => setFailed(!setAnalyticsOff(!off))}>
          {off ? copy.turnOn : copy.turnOff}
        </Button>
        <p role="status" className="text-sm text-[var(--github-text-primary)]">
          {failed ? copy.failed : off ? copy.off : copy.on}
        </p>
      </div>
    </div>
  );
}
