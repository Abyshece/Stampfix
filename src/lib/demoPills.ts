import { useEffect, useState } from 'react';
import { supabase } from './supabase';

// The demo pills switched off in Admin > Demo pages: those kinds of shop are
// left out of {demo_pills} in outreach and shop emails (and their previews).
// Empty before the demo pills SQL is run, so every pill shows, as before.

let cached: Promise<string[]> | null = null;

export function loadHiddenDemoPills(): Promise<string[]> {
  cached ??= Promise.resolve(supabase.rpc('admin_demo_pills_hidden'))
    .then(({ data, error }) => (error || !Array.isArray(data) ? [] : (data as string[])))
    .catch(() => []);
  return cached;
}

/** Saves the kinds left out of {demo_pills}; throws the database's error (e.g. the SQL isn't run yet). */
export async function saveHiddenDemoPills(hidden: string[]): Promise<string[]> {
  const { data, error } = await supabase.rpc('admin_set_demo_pills_hidden', { p_hidden: hidden });
  if (error) throw new Error(error.message);
  const saved = Array.isArray(data) ? (data as string[]) : hidden;
  cached = Promise.resolve(saved);
  return saved;
}

/** The hidden kinds, for an email preview (empty until loaded). */
export function useHiddenDemoPills(): string[] {
  const [hidden, setHidden] = useState<string[]>([]);
  useEffect(() => { void loadHiddenDemoPills().then(setHidden); }, []);
  return hidden;
}
