import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, RefreshCw, Youtube, Instagram, Music2, ExternalLink, RotateCcw, Trash2, Upload, Link2, Unlink } from 'lucide-react';
import {
  SOCIAL_NAMES, SOCIAL_PROVIDERS, advanceSocialPosts, createSocialPost, deleteSocialPost, getSocialState,
  retrySocialTarget, socialConnectUrl, socialDisconnect, tiktokCreatorInfo, uploadSocialFile,
  type SocialPost, type SocialProvider, type SocialState, type TargetState, type TikTokCreator,
} from '../lib/social';

// Admin > Social posting: connect YouTube, TikTok and Instagram once, then
// post one video to all of them from here (now or at a set time).

const ICON = { youtube: Youtube, tiktok: Music2, instagram: Instagram } as const;
const STATE_STYLE: Record<TargetState, string> = {
  queued: 'bg-gray-100 text-gray-600',
  uploading: 'bg-blue-100 text-blue-700',
  processing: 'bg-amber-100 text-amber-700',
  published: 'bg-green-100 text-green-700',
  failed: 'bg-red-100 text-red-700',
};
const STATE_LABEL: Record<TargetState, string> = {
  queued: 'Waiting', uploading: 'Uploading', processing: 'Processing', published: 'Posted', failed: 'Failed',
};
const TIKTOK_PRIVACY: Record<string, string> = {
  PUBLIC_TO_EVERYONE: 'Everyone', MUTUAL_FOLLOW_FRIENDS: 'Friends', FOLLOWER_OF_CREATOR: 'Followers', SELF_ONLY: 'Only me',
};
const inputCls = 'w-full border notion-border rounded-md px-3 py-2 text-sm bg-white';

const isBusy = (posts: SocialPost[]) => posts.some((p) => p.targets.some((t) =>
  t.state === 'uploading' || t.state === 'processing' || (t.state === 'queued' && new Date(p.run_at) <= new Date())));

export function SocialPostingAdmin({ readOnly }: { readOnly: boolean }) {
  const [state, setState] = useState<SocialState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const advancing = useRef(false);

  const load = useCallback(async () => {
    try { setState(await getSocialState()); setError(null); } catch (e) { setError((e as Error).message); }
  }, []);

  // Back from a platform's consent page: say how it went, then tidy the address.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const ok = q.get('social_connected') as SocialProvider | null;
    const bad = q.get('social_error');
    if (ok) setNotice(`${SOCIAL_NAMES[ok] ?? ok} is connected.`);
    if (bad) setError(bad);
    if (ok || bad) window.history.replaceState({}, '', window.location.pathname);
    void load();
  }, [load]);

  // While something is uploading or processing, move it along and show progress.
  const busy = state ? isBusy(state.posts) : false;
  useEffect(() => {
    if (!busy || readOnly) return;
    const run = async () => {
      if (advancing.current) return;
      advancing.current = true;
      try { await advanceSocialPosts(); } catch { /* the target shows its own error */ }
      advancing.current = false;
      void load();
    };
    void run();
    const poll = setInterval(() => void load(), 5000);
    const step = setInterval(() => void run(), 20000);
    return () => { clearInterval(poll); clearInterval(step); };
  }, [busy, readOnly, load]);

  const connected = (p: SocialProvider) => state?.connections.find((c) => c.provider === p) ?? null;

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-serif-display font-semibold mb-1">Social posting</h1>
          <p className="text-gray-500 text-sm">Post one video to YouTube, TikTok and Instagram at once, through their official apps.</p>
        </div>
        <button onClick={() => void load()} className="inline-flex items-center gap-1.5 text-sm border notion-border bg-white rounded-md px-3 py-1.5 hover:bg-[#F7F7F5]">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </header>

      {notice && <p className="text-sm text-green-700 bg-green-50 rounded-md px-3 py-2">{notice}</p>}
      {error && <p className="text-sm text-red-600 bg-red-50 rounded-md px-3 py-2">{error}</p>}

      {state === null ? (
        <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-gray-300" /></div>
      ) : (
        <>
          <section className="grid sm:grid-cols-3 gap-3">
            {SOCIAL_PROVIDERS.map((p) => (
              <AccountCard key={p} provider={p} conn={connected(p)} readOnly={readOnly} onChange={load} onError={setError} />
            ))}
          </section>

          {!readOnly && (
            <PostForm
              connected={SOCIAL_PROVIDERS.filter((p) => connected(p))}
              onPosted={(msg) => { setNotice(msg); setError(null); void load(); }}
              onError={setError}
            />
          )}

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-[#37352F]">Recent posts</h2>
            {state.posts.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed notion-border py-10 text-center text-sm text-gray-400">Nothing posted yet.</div>
            ) : state.posts.map((post) => (
              <PostRow key={post.id} post={post} readOnly={readOnly} onChange={load} onError={setError} />
            ))}
          </section>
        </>
      )}
    </div>
  );
}

function AccountCard({ provider, conn, readOnly, onChange, onError }: {
  provider: SocialProvider;
  conn: SocialState['connections'][number] | null;
  readOnly: boolean;
  onChange: () => Promise<void>;
  onError: (m: string) => void;
}) {
  const Icon = ICON[provider];
  const [busy, setBusy] = useState(false);
  const connect = async () => {
    setBusy(true);
    try { window.location.href = await socialConnectUrl(provider); } catch (e) { onError((e as Error).message); setBusy(false); }
  };
  const disconnect = async () => {
    if (!window.confirm(`Disconnect ${SOCIAL_NAMES[provider]}? Scheduled posts to it will fail until you connect again.`)) return;
    setBusy(true);
    try { await socialDisconnect(provider); await onChange(); } catch (e) { onError((e as Error).message); }
    setBusy(false);
  };
  const expired = conn?.expires_at && new Date(conn.expires_at) < new Date();
  return (
    <div className="rounded-xl border notion-border bg-white p-4 flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <Icon className="w-5 h-5" />
        <span className="font-semibold text-[#37352F]">{SOCIAL_NAMES[provider]}</span>
        <span className={`ml-auto text-xs font-medium px-2 py-0.5 rounded-full ${conn && !expired ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
          {conn ? (expired ? 'Expired' : 'Connected') : 'Not connected'}
        </span>
      </div>
      {conn && <p className="text-sm text-gray-600 truncate">{conn.account_name || 'Account'}</p>}
      {!readOnly && (
        <div className="flex gap-2 mt-auto">
          <button disabled={busy} onClick={() => void connect()}
            className="inline-flex items-center gap-1.5 text-sm rounded-md px-3 py-1.5 bg-[#37352F] text-white hover:bg-black disabled:opacity-50">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}{conn ? 'Reconnect' : 'Connect'}
          </button>
          {conn && (
            <button disabled={busy} onClick={() => void disconnect()}
              className="inline-flex items-center gap-1.5 text-sm border notion-border rounded-md px-3 py-1.5 hover:bg-[#F7F7F5] disabled:opacity-50">
              <Unlink className="w-4 h-4" /> Disconnect
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function PostForm({ connected, onPosted, onError }: {
  connected: SocialProvider[];
  onPosted: (msg: string) => void;
  onError: (m: string) => void;
}) {
  const [to, setTo] = useState<SocialProvider[]>([]);
  const [video, setVideo] = useState<File | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [thumb, setThumb] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tiktokCaption, setTiktokCaption] = useState('');
  const [igCaption, setIgCaption] = useState('');
  const [tags, setTags] = useState('');
  const [kids, setKids] = useState(false);
  const [ai, setAi] = useState(true);
  const [ytPrivacy, setYtPrivacy] = useState('public');
  const [when, setWhen] = useState('');
  const [creator, setCreator] = useState<TikTokCreator | null>(null);
  const [tt, setTt] = useState({ privacy_level: '', allow_comment: false, allow_duet: false, allow_stitch: false, disclose: false, brand_organic: false, brand_content: false });
  const [step, setStep] = useState<string | null>(null);

  // Tick the connected platforms the first time they load.
  const seeded = useRef(false);
  useEffect(() => {
    if (seeded.current || !connected.length) return;
    seeded.current = true;
    setTo(connected);
  }, [connected]);

  // TikTok asks apps to show the account and its own privacy choices before each post.
  useEffect(() => {
    if (!to.includes('tiktok') || creator) return;
    tiktokCreatorInfo().then(setCreator).catch((e) => onError(`TikTok: ${(e as Error).message}`));
  }, [to, creator, onError]);

  const pickVideo = (f: File | null) => {
    setVideo(f);
    setDuration(null);
    if (!f) return;
    const el = document.createElement('video');
    el.preload = 'metadata';
    el.onloadedmetadata = () => { setDuration(el.duration); URL.revokeObjectURL(el.src); };
    el.src = URL.createObjectURL(f);
  };

  const toggle = (p: SocialProvider) => setTo((cur) => (cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p]));
  const ttMax = creator?.max_video_post_duration_sec;
  const problems = [
    !to.length && 'Pick at least one platform.',
    !video && 'Choose a video.',
    !title.trim() && 'Add a title.',
    to.includes('tiktok') && !tt.privacy_level && 'Choose who can see it on TikTok.',
    to.includes('tiktok') && tt.disclose && !tt.brand_organic && !tt.brand_content && 'Say what the TikTok post promotes, or turn off the disclosure.',
    to.includes('tiktok') && tt.brand_content && tt.privacy_level === 'SELF_ONLY' && 'Branded content on TikTok can\'t be "Only me".',
    to.includes('tiktok') && ttMax && duration && duration > ttMax && `TikTok allows up to ${ttMax} seconds for this account.`,
    to.includes('instagram') && duration && (duration < 3 || duration > 900) && 'Instagram Reels must be 3 seconds to 15 minutes.',
  ].filter(Boolean) as string[];

  const submit = async () => {
    if (problems.length || !video) return;
    try {
      setStep('Uploading the video…');
      const video_path = await uploadSocialFile(video, 'video');
      let thumb_path: string | null = null;
      if (thumb) { setStep('Uploading the thumbnail…'); thumb_path = await uploadSocialFile(thumb, 'thumb'); }
      setStep('Creating the post…');
      const targets: Partial<Record<SocialProvider, Record<string, unknown>>> = {};
      if (to.includes('youtube')) targets.youtube = { privacy: ytPrivacy };
      if (to.includes('instagram')) targets.instagram = {};
      if (to.includes('tiktok')) {
        targets.tiktok = {
          privacy_level: tt.privacy_level,
          disable_comment: !tt.allow_comment,
          disable_duet: !tt.allow_duet,
          disable_stitch: !tt.allow_stitch,
          brand_organic: tt.disclose && tt.brand_organic,
          brand_content: tt.disclose && tt.brand_content,
        };
      }
      await createSocialPost({
        video_path, video_size: video.size, thumb_path, title: title.trim(), description,
        tiktok_caption: tiktokCaption, instagram_caption: igCaption,
        tags: tags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean),
        made_for_kids: kids, ai_label: ai,
        run_at: when ? new Date(when).toISOString() : null,
        targets,
      });
      onPosted(when
        ? `Scheduled for ${new Date(when).toLocaleString('en-GB')}.`
        : 'On its way. Uploads take a minute or two; TikTok and Instagram then process it for a few minutes more.');
      setVideo(null); setThumb(null); setDuration(null); setTitle(''); setDescription(''); setTiktokCaption(''); setIgCaption(''); setTags(''); setWhen('');
      setTt((t) => ({ ...t, privacy_level: '' }));
    } catch (e) {
      onError((e as Error).message);
    }
    setStep(null);
  };

  const tiktokDisabled = (k: 'comment_disabled' | 'duet_disabled' | 'stitch_disabled') => !!creator?.[k];

  return (
    <section className="rounded-xl border notion-border bg-white p-4 sm:p-5 space-y-4">
      <h2 className="text-lg font-semibold text-[#37352F]">New post</h2>

      <div className="flex flex-wrap gap-2">
        {SOCIAL_PROVIDERS.map((p) => {
          const Icon = ICON[p];
          const on = to.includes(p);
          const can = connected.includes(p);
          return (
            <button key={p} disabled={!can} onClick={() => toggle(p)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition disabled:opacity-40 ${
                on ? 'bg-[#37352F] text-white border-[#37352F]' : 'bg-white notion-border text-gray-600 hover:bg-[#F7F7F5]'}`}>
              <Icon className="w-4 h-4" />{SOCIAL_NAMES[p]}{!can && ' (connect first)'}
            </button>
          );
        })}
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <label className="block text-sm">
          <span className="font-medium">Video</span> <span className="text-gray-400">(MP4, 9:16)</span>
          <input type="file" accept="video/mp4,video/quicktime" className="block mt-1 text-sm" onChange={(e) => pickVideo(e.target.files?.[0] ?? null)} />
          {video && <span className="text-xs text-gray-500">{(video.size / 1048576).toFixed(1)} MB{duration ? ` · ${Math.round(duration)} s` : ''}</span>}
        </label>
        <label className="block text-sm">
          <span className="font-medium">Thumbnail / cover</span> <span className="text-gray-400">(optional, JPG)</span>
          <input type="file" accept="image/jpeg" className="block mt-1 text-sm" onChange={(e) => setThumb(e.target.files?.[0] ?? null)} />
        </label>
      </div>

      <label className="block text-sm">
        <span className="font-medium">Title</span> <span className="text-gray-400">(YouTube, {title.length}/100)</span>
        <input className={inputCls} maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label className="block text-sm">
        <span className="font-medium">YouTube description</span>
        <textarea className={inputCls} rows={4} maxLength={5000} value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>
      <div className="grid sm:grid-cols-2 gap-4">
        <label className="block text-sm">
          <span className="font-medium">TikTok caption</span> <span className="text-gray-400">({tiktokCaption.length}/2200)</span>
          <textarea className={inputCls} rows={3} maxLength={2200} placeholder="Empty = the YouTube description" value={tiktokCaption} onChange={(e) => setTiktokCaption(e.target.value)} />
        </label>
        <label className="block text-sm">
          <span className="font-medium">Instagram caption</span> <span className="text-gray-400">({igCaption.length}/2200)</span>
          <textarea className={inputCls} rows={3} maxLength={2200} placeholder="Empty = the YouTube description" value={igCaption} onChange={(e) => setIgCaption(e.target.value)} />
        </label>
      </div>
      <label className="block text-sm">
        <span className="font-medium">YouTube tags</span> <span className="text-gray-400">(comma-separated)</span>
        <input className={inputCls} value={tags} onChange={(e) => setTags(e.target.value)} />
      </label>

      <div className="grid sm:grid-cols-3 gap-4 text-sm">
        <fieldset>
          <legend className="font-medium mb-1">Made for kids? (YouTube)</legend>
          <label className="mr-4"><input type="radio" checked={!kids} onChange={() => setKids(false)} /> No</label>
          <label><input type="radio" checked={kids} onChange={() => setKids(true)} /> Yes</label>
        </fieldset>
        <label className="block">
          <span className="font-medium">YouTube visibility</span>
          <select className={inputCls} value={ytPrivacy} onChange={(e) => setYtPrivacy(e.target.value)}>
            <option value="public">Public</option><option value="unlisted">Unlisted</option><option value="private">Private</option>
          </select>
        </label>
        <label className="flex items-start gap-2 pt-5">
          <input type="checkbox" className="mt-1" checked={ai} onChange={(e) => setAi(e.target.checked)} />
          <span>Label as AI-generated (YouTube "altered or synthetic", TikTok "AI-generated"). Instagram: add the label in the app.</span>
        </label>
      </div>

      {to.includes('tiktok') && (
        <div className="rounded-lg bg-[#FBFBFA] border notion-border p-4 space-y-3 text-sm">
          <p className="font-medium flex items-center gap-1.5"><Music2 className="w-4 h-4" />
            TikTok{creator ? <> · posting as <b>{creator.creator_nickname}</b></> : <Loader2 className="w-3.5 h-3.5 animate-spin" />}
          </p>
          <label className="block">
            <span className="font-medium">Who can see this video</span>
            <select className={inputCls} value={tt.privacy_level} onChange={(e) => setTt({ ...tt, privacy_level: e.target.value })}>
              <option value="" disabled>Choose…</option>
              {(creator?.privacy_level_options ?? []).map((o) => (
                <option key={o} value={o} disabled={o === 'SELF_ONLY' && tt.brand_content}>{TIKTOK_PRIVACY[o] ?? o}</option>
              ))}
            </select>
          </label>
          <div className="flex flex-wrap gap-4">
            {([['allow_comment', 'comment_disabled', 'Comments'], ['allow_duet', 'duet_disabled', 'Duet'], ['allow_stitch', 'stitch_disabled', 'Stitch']] as const).map(([k, d, label]) => (
              <label key={k} className={tiktokDisabled(d) ? 'text-gray-400' : ''}>
                <input type="checkbox" disabled={tiktokDisabled(d)} checked={tt[k] && !tiktokDisabled(d)} onChange={(e) => setTt({ ...tt, [k]: e.target.checked })} /> Allow {label}
              </label>
            ))}
          </div>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={tt.disclose} onChange={(e) => setTt({ ...tt, disclose: e.target.checked, brand_organic: false, brand_content: false })} />
            This video promotes a brand, product or service
          </label>
          {tt.disclose && (
            <div className="pl-6 space-y-1">
              <label className="block"><input type="checkbox" checked={tt.brand_organic} onChange={(e) => setTt({ ...tt, brand_organic: e.target.checked })} /> Your brand <span className="text-gray-400">(shown as "Promotional content")</span></label>
              <label className="block"><input type="checkbox" checked={tt.brand_content} onChange={(e) => setTt({ ...tt, brand_content: e.target.checked })} /> Branded content <span className="text-gray-400">(shown as "Paid partnership")</span></label>
            </div>
          )}
          <p className="text-xs text-gray-500">
            By posting, you agree to TikTok's{' '}
            {tt.brand_content && <><a className="underline" href="https://www.tiktok.com/legal/page/global/bc-policy/en" target="_blank" rel="noopener noreferrer">Branded Content Policy</a> and </>}
            <a className="underline" href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en" target="_blank" rel="noopener noreferrer">Music Usage Confirmation</a>.
            {' '}After posting, TikTok can take a few minutes to process the video.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-end gap-4">
        <label className="block text-sm">
          <span className="font-medium">When</span> <span className="text-gray-400">(empty = now)</span>
          <input type="datetime-local" className={inputCls} value={when} onChange={(e) => setWhen(e.target.value)} />
        </label>
        <button disabled={!!problems.length || !!step} onClick={() => void submit()}
          className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium bg-[#37352F] text-white hover:bg-black disabled:opacity-40">
          {step ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          {step ?? `${when ? 'Schedule' : 'Post'} to ${to.length === 3 ? 'all 3' : to.map((p) => SOCIAL_NAMES[p]).join(' + ') || '…'}`}
        </button>
      </div>
      {!!problems.length && (video || title) && <p className="text-xs text-gray-500">{problems.join(' ')}</p>}
    </section>
  );
}

function PostRow({ post, readOnly, onChange, onError }: {
  post: SocialPost;
  readOnly: boolean;
  onChange: () => Promise<void>;
  onError: (m: string) => void;
}) {
  const act = async (f: () => Promise<unknown>) => {
    try { await f(); await onChange(); } catch (e) { onError((e as Error).message); }
  };
  const scheduled = new Date(post.run_at) > new Date();
  return (
    <article className="rounded-xl border notion-border bg-white p-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <h3 className="font-semibold text-[#37352F] truncate">{post.title}</h3>
          <p className="text-xs text-gray-500">
            {scheduled ? 'Scheduled for ' : ''}{new Date(post.run_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>
        {!readOnly && (
          <button onClick={() => { if (window.confirm('Remove this post from the list? Anything already posted stays on the platforms.')) void act(() => deleteSocialPost(post.id)); }}
            className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-red-600">
            <Trash2 className="w-3.5 h-3.5" /> Remove
          </button>
        )}
      </div>
      <ul className="mt-3 space-y-2">
        {post.targets.map((t) => {
          const Icon = ICON[t.provider];
          return (
            <li key={t.id} className="text-sm flex items-start gap-2 flex-wrap">
              <Icon className="w-4 h-4 mt-0.5" />
              <span className="w-20">{SOCIAL_NAMES[t.provider]}</span>
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${STATE_STYLE[t.state]}`}>
                {(t.state === 'uploading' || t.state === 'processing') && <Loader2 className="w-3 h-3 animate-spin" />}
                {t.state === 'queued' && scheduled ? 'Scheduled' : STATE_LABEL[t.state]}
              </span>
              {t.url && <a href={t.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs underline">Open <ExternalLink className="w-3 h-3" /></a>}
              {t.state === 'failed' && !readOnly && (
                <button onClick={() => void act(() => retrySocialTarget(t.id))} className="inline-flex items-center gap-1 text-xs underline">
                  <RotateCcw className="w-3 h-3" /> Retry
                </button>
              )}
              {t.error && <span className={`basis-full pl-6 text-xs ${t.state === 'failed' ? 'text-red-600' : 'text-amber-700'}`}>{t.error}</span>}
            </li>
          );
        })}
      </ul>
    </article>
  );
}
