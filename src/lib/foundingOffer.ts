import { useEffect, useState } from 'react';
import { supabase } from './supabase';

/** The first-50-businesses offer, while it is running. `left` is the real number of spots left. */
export interface FoundingOffer { spots: number; left: number }

let status: Promise<FoundingOffer | null> | null = null;

async function load(): Promise<FoundingOffer | null> {
  const { data, error } = await supabase.rpc('founding_offer_status');
  const s = data as (FoundingOffer & { open: boolean }) | null;
  return !error && s?.open ? { spots: s.spots, left: s.left } : null;
}

/** null while loading, when the offer is off, and when all spots are taken: show the regular price then. */
export function useFoundingOffer(): FoundingOffer | null {
  const [offer, setOffer] = useState<FoundingOffer | null>(null);
  useEffect(() => {
    let on = true;
    (status ??= load().catch(() => null)).then((o) => { if (on) setOffer(o); });
    return () => { on = false; };
  }, []);
  return offer;
}
