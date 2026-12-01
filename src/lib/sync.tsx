import { useEffect, useRef } from 'react';

import { useAuth } from './auth';
import { publishVisit } from './cloud';
import { useStore } from './store';

/**
 * Uploads shared check-ins that are not on the server yet. Runs whenever check-ins
 * change or the user signs in, so a post made offline goes up the next time it can.
 */
export function CloudSync() {
  const { session, profile } = useAuth();
  const { visits, masjids, updateVisit } = useStore();
  const busy = useRef(new Set<string>());

  useEffect(() => {
    if (!session || !profile) return;
    const pending = visits.filter((v) => v.share && !v.cloudId && v.photoUri && !busy.current.has(v.id));
    pending.forEach(async (v) => {
      busy.current.add(v.id);
      try {
        const m = masjids.find((x) => x.id === v.masjidId);
        const cloudId = await publishVisit(v, session.user.id, m);
        const ext = (v.photoUri!.split('.').pop() || 'jpg').toLowerCase();
        updateVisit(v.id, { cloudId, cloudPath: `${session.user.id}/${v.id}.${ext}` });
      } catch {
        // Offline or server error: leave it pending and try again later.
      } finally {
        busy.current.delete(v.id);
      }
    });
  }, [visits, session, profile, masjids, updateVisit]);

  return null;
}
