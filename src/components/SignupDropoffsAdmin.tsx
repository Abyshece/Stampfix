import { useCallback, useEffect, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { adminListSignupAttempts, type SignupAttempt } from '../lib/signupTracking';

/** How far one email got: 1 entered email + password … 5 signed in. */
type Stage = 1 | 2 | 3 | 4 | 5;
const stageOf = (a: SignupAttempt): Stage => {
  if (a.last_login_at) return 5;
  if (a.email_confirmed_at && (a.step === 3 || a.merchant_code)) return 4;
  if (a.step === 3 || a.merchant_code) return 3;
  return a.step as 1 | 2;
};

const STAGES: { n: Stage; label: string; hint: string }[] = [
  { n: 1, label: 'Entered email', hint: 'Step 1 done: email and password' },
  { n: 2, label: 'Sent details', hint: 'Pressed "Launch my store" on step 2' },
  { n: 3, label: 'Account created', hint: 'Signup went through' },
  { n: 4, label: 'Confirmed email', hint: 'Clicked the confirmation link' },
  { n: 5, label: 'Signed in', hint: 'Came back and signed in' },
];

const STATUS: Record<Stage, [string, string]> = {
  1: ['Stuck at step 2 (business details)', 'bg-amber-50 text-amber-800'],
  2: ['Sent details, no account', 'bg-red-50 text-red-700'],
  3: ['Hasn’t confirmed email', 'bg-blue-50 text-blue-700'],
  4: ['Confirmed, never signed in', 'bg-blue-50 text-blue-700'],
  5: ['Signed in', 'bg-green-50 text-green-700'],
};

const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/**
 * Admin > Signup drop-offs: everyone who entered an email on the signup form,
 * and the step where they stopped.
 */
export function SignupDropoffsAdmin() {
  const [days, setDays] = useState(30);
  const [rows, setRows] = useState<SignupAttempt[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [filter, setFilter] = useState<Stage | 'all'>('all');

  const load = useCallback(() => {
    setRows(null);
    adminListSignupAttempts(days)
      .then((r) => { setRows(r); setErr(null); })
      .catch((e) => { setRows([]); setErr((e as { message?: string })?.message || String(e)); });
  }, [days]);
  useEffect(load, [load]);

  const all = (rows ?? []).map((a) => ({ a, stage: stageOf(a) }));
  const reached = (n: Stage) => all.filter((x) => x.stage >= n).length;
  const shown = filter === 'all' ? all : all.filter((x) => x.stage === filter);

  return (
    <div>
      <h1 className="text-3xl font-serif-display font-semibold mb-1">Signup drop-offs</h1>
      <p className="text-gray-500 text-sm mb-6">Everyone who entered an email on the signup form, and where they stopped.</p>

      <div className="flex flex-wrap items-center gap-2 mb-6">
        {[7, 30, 90].map((d) => (
          <button key={d} onClick={() => setDays(d)}
            className={`px-3 py-1.5 rounded-md text-sm border notion-border ${days === d ? 'bg-[#37352F] text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>
            Last {d} days
          </button>
        ))}
        <button onClick={load} className="ml-auto p-2 rounded-md text-gray-500 hover:bg-gray-50" aria-label="Refresh"><RefreshCw className="w-4 h-4" /></button>
      </div>

      {err && <div className="mb-4 text-sm text-red-600 bg-red-50 border border-red-100 p-3 rounded">{/admin_signup_attempts|does not exist/i.test(err) ? 'The signup tracking SQL hasn’t been run yet (supabase/migrations/20261220000000_signup_attempts.sql).' : err}</div>}

      {rows === null ? (
        <div className="flex items-center gap-2 text-gray-400 text-sm"><Loader2 className="w-4 h-4 animate-spin" /> Loading&hellip;</div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-8">
            {STAGES.map((s, i) => {
              const n = reached(s.n);
              const prev = i ? reached(STAGES[i - 1].n) : n;
              return (
                <button key={s.n} title={s.hint} onClick={() => setFilter(filter === s.n ? 'all' : s.n)}
                  className={`text-left rounded-lg border p-3 transition ${filter === s.n ? 'border-[#37352F] bg-[#F7F7F5]' : 'notion-border bg-white hover:bg-gray-50'}`}>
                  <div className="text-xs text-gray-500">{s.label}</div>
                  <div className="text-2xl font-semibold">{n}</div>
                  <div className="text-[11px] text-gray-400">
                    {i === 0 ? 'started' : prev ? `${Math.round((n / prev) * 100)}% of previous` : '—'}
                    {' · '}{all.filter((x) => x.stage === s.n).length} stopped here
                  </div>
                </button>
              );
            })}
          </div>

          <div className="text-xs text-gray-500 mb-2">
            {filter === 'all' ? `${shown.length} emails` : `${shown.length} stopped at “${STAGES[filter - 1].label}”`}
            {filter !== 'all' && <button onClick={() => setFilter('all')} className="ml-2 underline">Show all</button>}
          </div>

          {shown.length === 0 ? (
            <p className="text-sm text-gray-400">No signups in this period.</p>
          ) : (
            <div className="overflow-x-auto border notion-border rounded-lg">
              <table className="w-full text-sm">
                <thead className="bg-[#F7F7F5] text-xs text-gray-500">
                  <tr>
                    <th className="px-3 py-2 text-left">Email</th>
                    <th className="px-3 py-2 text-left">Where they stopped</th>
                    <th className="hidden md:table-cell px-3 py-2 text-left">Business</th>
                    <th className="hidden md:table-cell px-3 py-2 text-left">Started</th>
                    <th className="hidden md:table-cell px-3 py-2 text-left">Last activity</th>
                    <th className="hidden md:table-cell px-3 py-2 text-left">Lang</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map(({ a, stage }) => (
                    <tr key={a.email} className="border-t notion-border align-top">
                      <td className="px-3 py-2.5">
                        <a href={`mailto:${a.email}`} className="hover:underline break-all">{a.email}</a>
                        {a.attempts > 1 && <span className="ml-1.5 text-[11px] text-gray-400">{a.attempts} tries</span>}
                      </td>
                      <td className="px-3 py-2.5">
                        <span className={`inline-block text-xs px-2 py-0.5 rounded-full ${STATUS[stage][1]}`}>{STATUS[stage][0]}</span>
                        {stage <= 2 && a.last_error && <div className="text-[11px] text-red-600 mt-1">{a.last_error}</div>}
                      </td>
                      <td className="hidden md:table-cell px-3 py-2.5 text-xs text-gray-600">
                        {a.business_name ?? '—'}{a.merchant_code && <span className="ml-1 font-mono text-gray-400">{a.merchant_code}</span>}
                      </td>
                      <td className="hidden md:table-cell px-3 py-2.5 text-xs text-gray-500 whitespace-nowrap">{when(a.created_at)}</td>
                      <td className="hidden md:table-cell px-3 py-2.5 text-xs text-gray-500 whitespace-nowrap">{when(a.last_login_at ?? a.updated_at)}</td>
                      <td className="hidden md:table-cell px-3 py-2.5 text-xs text-gray-500">{a.lang ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
