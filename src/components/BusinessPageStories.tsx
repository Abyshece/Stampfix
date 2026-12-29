import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowDown, ArrowUp, Camera, ImagePlus, Loader2, Play, Plus } from 'lucide-react';
import type { Campaign } from '../types';
import {
  addPageStory, deletePageStory, getMyPageStories, getMyStoryDishes, reorderPageStories, updatePageStory, STORIES_MAX, STORY_LABEL_MAX,
  type AddStoryError, type MyPageStory,
} from '../lib/businessPage';
import { getOrderingSettings, listMenu, type MenuItem } from '../lib/ordering';
import { StoryDishPicker } from './StoryDishPicker';
import { prepareStoryMedia, StoryMediaError, type StoryMediaErrorCode } from '../lib/storyMedia';
import { GetPro } from './SettingsPanel';
import { BackLink, BigSwitch, EasyAsk, EasyField, EasyList, EasyMore, EasyTitle, bigDark, bigInput, bigLine } from './easyUi';
import { StoryViewer } from './PageStories';
import { StoryCamera } from './StoryCamera';

// The Stories tab of the Business page (Pro): add up to 10 short videos or
// photos, name, hide, reorder and delete them. Videos are made small in the
// browser before they upload (see lib/storyMedia).

const MEDIA_ERRORS: Record<StoryMediaErrorCode, [string, string]> = {
  unsupported_browser: ['dash.stories.errBrowser', "This browser can't prepare videos. Use Chrome, Safari or Edge, or add a photo instead."],
  unreadable: ['dash.stories.errUnreadable', "We couldn't open this file. Use a photo (JPG or PNG) or a video (MP4 or MOV)."],
  cannot_decode: ['dash.stories.errDecode', "This browser can't read this video. iPhone videos work in Safari. Or on the iPhone go to Settings > Camera > Formats and pick Most Compatible."],
  too_big: ['dash.stories.errBig', 'This file is still too big after shrinking. Try a shorter video.'],
  failed: ['dash.stories.errFailed', 'Something went wrong preparing this file. Try again, or try another one.'],
};
const ADD_ERRORS: Record<AddStoryError, [string, string]> = {
  pro_only: ['dash.stories.errPro', 'Stories are a Pro feature.'],
  too_many: ['dash.stories.errMany', 'You have 10. Delete one to add another.'],
  upload: ['dash.stories.errUpload', 'The upload failed. Check your connection and try again.'],
  bad_kind: ['dash.stories.errAdd', "Couldn't add the story. Try again."],
  label_too_long: ['dash.stories.errAdd', "Couldn't add the story. Try again."],
  bad_duration: ['dash.stories.errAdd', "Couldn't add the story. Try again."],
  bad_files: ['dash.stories.errAdd', "Couldn't add the story. Try again."],
  network: ['dash.stories.errAdd', "Couldn't add the story. Try again."],
};

interface Props {
  campaign: Campaign;
  stories: MyPageStory[] | null;
  loadError: boolean;
  onReload: () => void;
  onChange: (s: MyPageStory[]) => void;
  isPro: boolean;
  canEdit: boolean;
  onUpgrade: () => void;
  back: string;
  onBack: () => void;
}

export function StoriesTab({ campaign, stories, loadError, onReload, onChange, isPro, canEdit, onUpgrade, back, onBack }: Props) {
  const { t } = useTranslation();
  /** The list, the steps to add one, or one story (its id). */
  const [view, setView] = useState<string>('home');
  const [asking, setAsking] = useState(false);
  const go = (v: string) => { setView(v); setAsking(false); setError(null); window.scrollTo(0, 0); };
  const fileRef = useRef<HTMLInputElement>(null);
  const [rights, setRights] = useState(false);
  const [job, setJob] = useState<{ stage: 'preparing' | 'uploading'; progress: number; video: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [labels, setLabels] = useState<Record<string, string>>({});
  const [viewing, setViewing] = useState<number | null>(null);
  const [camera, setCamera] = useState(false);
  // The name for the next story (shown to guests under its bubble).
  const [nextName, setNextName] = useState('');
  const [savedId, setSavedId] = useState<string | null>(null);
  // Dishes linked to stories, the menu to pick them from, and whether ordering is on.
  // Stays null on an older database (then the dish fields don't show).
  const [dishData, setDishData] = useState<{ menu: MenuItem[]; links: Record<string, string[]>; orderingOn: boolean } | null>(null);
  useEffect(() => {
    let live = true;
    Promise.all([listMenu(campaign.id), getMyStoryDishes(campaign.id), getOrderingSettings(campaign.id).catch(() => null)])
      .then(([m, links, s]) => { if (live) setDishData({ menu: m.items, links, orderingOn: s?.enabled ?? false }); })
      .catch(() => { /* no dish fields */ });
    return () => { live = false; };
  }, [campaign.id]);
  const list = stories ?? [];
  const full = list.length >= STORIES_MAX;
  const canAdd = canEdit && isPro && !full && !job;

  const onFile = async (file: File) => {
    setError(null);
    const video = /^video\//.test(file.type) || /\.(mp4|mov|m4v|webm|mkv|3gp)$/i.test(file.name);
    setJob({ stage: 'preparing', progress: 0, video });
    let prepared;
    try {
      prepared = await prepareStoryMedia(file, (p) => setJob((j) => (j ? { ...j, progress: p } : j)));
    } catch (e) {
      setJob(null);
      const code: StoryMediaErrorCode = e instanceof StoryMediaError ? e.code : 'failed';
      setError(t(MEDIA_ERRORS[code][0], { defaultValue: MEDIA_ERRORS[code][1] }));
      return;
    }
    setJob({ stage: 'uploading', progress: 1, video });
    const label = nextName.trim().slice(0, STORY_LABEL_MAX) || null;
    const r = await addPageStory(campaign.id, {
      kind: prepared.kind, media: prepared.media, mediaType: prepared.mediaType, poster: prepared.poster,
      label, durationMs: prepared.durationMs, hasSound: prepared.hasSound,
    });
    if (!r.ok) {
      setJob(null);
      setError(t(ADD_ERRORS[r.error][0], { defaultValue: ADD_ERRORS[r.error][1] }));
      return;
    }
    setNextName('');
    setView('home');
    try { onChange(await getMyPageStories(campaign.id)); } catch { onReload(); }
    setJob(null);
  };

  const saveLabel = async (s: MyPageStory) => {
    const v = (labels[s.id] ?? s.label ?? '').trim().slice(0, STORY_LABEL_MAX);
    if (v === (s.label ?? '')) return;
    setBusyId(s.id);
    const ok = await updatePageStory(s.id, v || null, s.hidden);
    setBusyId(null);
    if (ok) {
      onChange(list.map((x) => (x.id === s.id ? { ...x, label: v || null } : x)));
      setSavedId(s.id);
      window.setTimeout(() => setSavedId((cur) => (cur === s.id ? null : cur)), 1800);
    } else setError(t('dash.page.errNetwork', { defaultValue: "Couldn't save. Check your connection and try again." }));
  };
  const toggleHidden = async (s: MyPageStory) => {
    setBusyId(s.id);
    const ok = await updatePageStory(s.id, s.label, !s.hidden);
    setBusyId(null);
    if (ok) onChange(list.map((x) => (x.id === s.id ? { ...x, hidden: !s.hidden } : x)));
    else setError(t('dash.page.errNetwork', { defaultValue: "Couldn't save. Check your connection and try again." }));
  };
  const move = async (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
    const ok = await reorderPageStories(campaign.id, next.map((x) => x.id));
    if (!ok) { onChange(list); setError(t('dash.page.errNetwork', { defaultValue: "Couldn't save. Check your connection and try again." })); }
  };
  const remove = async (s: MyPageStory) => {
    setBusyId(s.id);
    const ok = await deletePageStory(s.id);
    setBusyId(null);
    if (ok) { onChange(list.filter((x) => x.id !== s.id)); go('home'); }
    else setError(t('dash.stories.errDelete', { defaultValue: "Couldn't delete the story. Try again." }));
  };

  const title = t('dash.easy.f.stories', { defaultValue: 'Photos and videos' });
  const viewer = viewing !== null && list.length > 0 && (
    <StoryViewer stories={list} start={viewing} title={campaign.businessName} logo={campaign.logoImage
      ? <img src={campaign.logoImage} alt="" className="w-full h-full object-contain p-1" /> : campaign.customIcon ? <span>{campaign.customIcon}</span> : null}
      onClose={() => setViewing(null)} onSeen={() => {}} />
  );

  // ---- Add one: name it, pick or film it ----
  if (view === 'add') return (
    <div className="max-w-xl" data-stories-add>
      <BackLink label={title} onClick={() => go('home')} />
      <EasyTitle>{t('dash.story.add', { defaultValue: 'Add a photo or video' })}</EasyTitle>
      <input ref={fileRef} type="file" accept="video/*,image/*" className="hidden" data-stories-file
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void onFile(f); }} />
      {job ? (
        <div className="space-y-3" data-stories-job={job.stage}>
          <p className="flex items-center gap-2.5 text-[15px] font-medium"><Loader2 className="w-5 h-5 animate-spin" />
            {job.stage === 'uploading' ? t('dash.stories.uploading', { defaultValue: 'Uploading…' })
              : job.video ? t('dash.stories.preparingVideo', { pct: Math.round(job.progress * 100), defaultValue: 'Preparing your video… {{pct}}%' })
                : t('dash.stories.preparingPhoto', { defaultValue: 'Preparing your photo…' })}</p>
          <div className="h-1.5 rounded-full bg-[#E1E3EA] overflow-hidden"><div className="h-full rounded-full bg-[#637BEC] transition-all" style={{ width: `${job.stage === 'uploading' ? 100 : Math.max(4, job.progress * 100)}%` }} /></div>
          <p className="text-sm text-gray-600">{t('dash.story.keepOpen', { defaultValue: 'Keep this page open.' })}</p>
        </div>
      ) : (
        <div className="space-y-5">
          <EasyField label={t('dash.story.name', { defaultValue: 'Name' })}>
            <input value={nextName} maxLength={STORY_LABEL_MAX} onChange={(e) => setNextName(e.target.value)} data-stories-name className={bigInput}
              placeholder={t('dash.stories.namePh', { defaultValue: "e.g. New menu, Our team, Today's cakes" })} />
          </EasyField>
          <label className="flex items-start gap-3 rounded-2xl border border-[#E1E3EA] px-4 py-3.5 text-[15px] leading-snug cursor-pointer select-none">
            <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} data-stories-rights className="mt-0.5 w-5 h-5 shrink-0 accent-green-600" />
            {t('dash.stories.rights', { defaultValue: "This is my own photo or video, there's no copyrighted music in it, and everyone you can see in it agreed." })}
          </label>
          <div className="space-y-3">
            <button type="button" className={bigDark} disabled={!canAdd || !rights} onClick={() => fileRef.current?.click()} data-stories-pick><ImagePlus className="w-5 h-5" />{t('dash.stories.pick', { defaultValue: 'Choose a video or photo' })}</button>
            <button type="button" className={bigLine} disabled={!canAdd || !rights} onClick={() => { setError(null); setCamera(true); }} data-stories-camera><Camera className="w-5 h-5" />{t('dash.stories.useCamera', { defaultValue: 'Use camera' })}</button>
          </div>
          <p className="text-sm leading-snug text-gray-600">{t('dash.story.hint', { defaultValue: 'Videos can be 10 seconds long. Hold your phone upright.' })}</p>
        </div>
      )}
      {error && <p className="mt-4 text-sm text-red-600" role="alert" data-stories-error>{error}</p>}
      {camera && <StoryCamera onClose={() => setCamera(false)} onUse={(file) => { setCamera(false); void onFile(file); }} />}
    </div>
  );

  // ---- One story ----
  const i = list.findIndex((x) => x.id === view);
  const s = list[i];
  if (s) return (
    <div className="max-w-xl" data-story={s.id}>
      <BackLink label={title} onClick={() => { void saveLabel(s); go('home'); }} />
      <EasyTitle>{s.label || title}</EasyTitle>
      <div className="space-y-5">
        <button type="button" onClick={() => setViewing(i)} className="relative block w-36 aspect-[9/14] rounded-2xl overflow-hidden bg-[#1F1F1F]" aria-label={t('dash.stories.watch', { defaultValue: 'Watch' })}>
          <img src={s.posterUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <span className="absolute inset-0 m-auto w-11 h-11 rounded-full bg-black/45 flex items-center justify-center text-white"><Play className="w-5 h-5 ml-0.5" /></span>
        </button>
        <EasyField label={t('dash.story.name', { defaultValue: 'Name' })} hint={savedId === s.id ? t('dash.stories.saved', { defaultValue: 'Saved' }) : undefined}>
          <input value={labels[s.id] ?? s.label ?? ''} maxLength={STORY_LABEL_MAX} data-story-label-input className={bigInput} placeholder={t('dash.stories.labelPh2', { defaultValue: 'e.g. Our team' })}
            onChange={(e) => setLabels((l) => ({ ...l, [s.id]: e.target.value }))} onBlur={() => void saveLabel(s)} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />
        </EasyField>
        {(dishData || list.length > 1) && (
          <EasyMore label={t('dash.easy.moreOptions', { defaultValue: 'More options' })} testId="story">
            {dishData && <StoryDishPicker storyId={s.id} menu={dishData.menu} linked={dishData.links[s.id] ?? []} canEdit
              onSaved={(ids) => setDishData((d) => (d ? { ...d, links: { ...d.links, [s.id]: ids } } : d))} />}
            {list.length > 1 && (
              <div className="grid grid-cols-2 gap-3">
                <button type="button" className={bigLine} disabled={i === 0 || busyId !== null} onClick={() => void move(i, -1)} data-story-up><ArrowUp className="w-5 h-5" />{t('dash.stories.earlier', { defaultValue: 'Show earlier' })}</button>
                <button type="button" className={bigLine} disabled={i === list.length - 1 || busyId !== null} onClick={() => void move(i, 1)} data-story-down><ArrowDown className="w-5 h-5" />{t('dash.stories.later', { defaultValue: 'Show later' })}</button>
              </div>
            )}
          </EasyMore>
        )}
        {error && <p className="text-sm text-red-600" role="alert" data-stories-error>{error}</p>}
        {asking
          ? <EasyAsk testId="story" busy={busyId !== null} title={t('dash.story.askDelete', { defaultValue: 'Delete it for good?' })} yes={t('dash.stories.delete', { defaultValue: 'Delete' })} no={t('dash.easy.no', { defaultValue: 'No' })} onNo={() => setAsking(false)} onYes={() => void remove(s)} />
          : <button type="button" onClick={() => setAsking(true)} data-story-delete className="text-sm font-medium text-red-600">{t('dash.story.delete', { defaultValue: 'Delete' })}</button>}
      </div>
      {viewer}
    </div>
  );

  return (
    <div className="max-w-xl" data-stories-tab>
      <BackLink label={back} onClick={onBack} />
      <EasyTitle>{title}</EasyTitle>
      <p className="-mt-2 mb-5 text-[15px] leading-snug text-gray-600">{t('dash.story.sub', { defaultValue: 'Short videos or photos at the top of your page, like on Instagram.' })}</p>
      <div className="space-y-5">
        {!isPro && <GetPro text={list.length > 0 ? t('dash.stories.keptFree', { count: list.length, defaultValue: 'Your stories are kept, but they only show on your page with Pro.' }) : t('dash.story.pro', { defaultValue: 'Show videos and photos of your food, your shop or your team.' })} onUpgrade={onUpgrade} />}
        {canEdit && isPro && (full
          ? <p className="text-sm text-gray-600">{t('dash.stories.errMany', { defaultValue: 'You have 10. Delete one to add another.' })}</p>
          : <button type="button" className={bigDark} onClick={() => go('add')} data-stories-new><Plus className="w-5 h-5" />{t('dash.story.add', { defaultValue: 'Add a photo or video' })}</button>)}
        {error && <p className="text-sm text-red-600" role="alert" data-stories-error>{error}</p>}
        {loadError && !stories ? (
          <p className="text-sm text-red-700" role="alert">{t('dash.stories.loadError', { defaultValue: "We couldn't load your photos and videos." })} <button type="button" className="font-medium underline" onClick={onReload}>{t('dash.page.retry', { defaultValue: 'Try again' })}</button></p>
        ) : !stories ? <Loader2 className="w-5 h-5 animate-spin text-gray-400" /> : list.length > 0 && (
          <EasyList>
            {list.map((x, n) => (
              <div key={x.id} className="flex items-center gap-3 pr-4" data-story-item={x.id} data-hidden={x.hidden ? '1' : '0'}>
                <button type="button" onClick={() => (canEdit ? go(x.id) : setViewing(n))} className="flex-1 min-w-0 flex items-center gap-3.5 pl-4 py-3 text-left" data-story-open>
                  <img src={x.posterUrl} alt="" loading="lazy" className={`w-12 h-12 rounded-full object-cover shrink-0 ${x.hidden ? 'opacity-50' : ''}`} />
                  <span className="min-w-0 text-[15px] font-medium leading-snug break-words">{x.label || t('dash.story.noName', { n: n + 1, defaultValue: 'Number {{n}}' })}</span>
                </button>
                <BigSwitch on={!x.hidden} disabled={!canEdit || busyId !== null} label={x.label || t('dash.story.noName', { n: n + 1, defaultValue: 'Number {{n}}' })} testId="story" onChange={() => void toggleHidden(x)} />
              </div>
            ))}
          </EasyList>
        )}
      </div>
      {viewer}
    </div>
  );
}
