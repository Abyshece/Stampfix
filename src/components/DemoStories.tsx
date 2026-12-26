import { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Camera, Eye, EyeOff, ImagePlus, Loader2, Play, Trash2 } from 'lucide-react';
import { btnLight, iconBtn, inputCls } from './addonsUi';
import { StoryCamera } from './StoryCamera';
import { StoryDishPicker } from './StoryDishPicker';
import { StoryViewer } from './PageStories';
import { STORY_LABEL_MAX } from '../lib/businessPage';
import { DEMO_MAX_STORIES, type DemoMenuCategory, type DemoStory } from '../lib/demoPages';

// The stories of a demo page (Admin > Demo pages), with what shops have in
// their own Stories step: name, dishes from the menu, order, hide, watch and
// the camera. Everything is part of the demo's draft until it is saved.

export function DemoStories({ stories, menu, priceList, title, canAdd, uploading, progress, onChange, onFile }: {
  stories: DemoStory[]; menu: DemoMenuCategory[];
  /** A price list: guests can't order, so stories have no dishes. */
  priceList: boolean;
  title: string; canAdd: boolean; uploading: boolean;
  /** Preparing a video: 0 to 1. */
  progress: number | null;
  onChange: (s: DemoStory[]) => void; onFile: (f: File) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [camera, setCamera] = useState(false);
  const [viewing, setViewing] = useState<number | null>(null);
  const patch = (id: string, p: Partial<DemoStory>) => onChange(stories.map((s) => (s.id === id ? { ...s, ...p } : s)));
  const move = (i: number, d: -1 | 1) => {
    const next = [...stories];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  // Dishes are linked by name (a demo's menu has no ids that last), so each name counts once.
  const items = menu.flatMap((c) => c.items);
  const dishes = items.filter((it, i) => items.findIndex((x) => x.name === it.name) === i)
    .map((it, i) => ({ ...it, id: it.name, categoryId: null, available: !it.soldOut, position: i }));

  return (
    <div className="space-y-3" data-demo-stories>
      <div className="flex flex-wrap items-center gap-2">
        <input ref={fileRef} type="file" accept="image/*,video/*" className="hidden" data-demo-upload="story"
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onFile(f); }} />
        <button type="button" className={btnLight} disabled={!canAdd || uploading} onClick={() => fileRef.current?.click()}>
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
          {uploading && progress !== null ? `Preparing ${Math.round(progress * 100)}%` : 'Add photo or video'}
        </button>
        <button type="button" className={btnLight} disabled={!canAdd || uploading} onClick={() => setCamera(true)}><Camera className="w-4 h-4" />Use camera</button>
        <span className="text-xs text-gray-500">{stories.length} of {DEMO_MAX_STORIES}</span>
      </div>
      {priceList && stories.length > 0 && (
        <p className="text-xs text-gray-500">Menu items can't be added to stories while “Price list only” is on under Menu, because guests can't order.</p>
      )}
      {stories.length > 0 && (
        <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {stories.map((s, i) => (
            <li key={s.id} className="rounded-xl border notion-border bg-white" data-demo-story={s.id}>
              <button type="button" onClick={() => setViewing(i)} aria-label="Watch" className={`relative block w-full aspect-[4/5] rounded-t-xl overflow-hidden bg-[#1F1F1F] ${s.hidden ? 'opacity-50' : ''}`}>
                <img src={s.posterUrl} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
                <span className="absolute inset-0 m-auto w-9 h-9 rounded-full bg-black/45 text-white flex items-center justify-center"><Play className="w-4 h-4 ml-0.5" /></span>
                {s.hidden && <span className="absolute right-2 top-2 rounded-full bg-white/90 text-[11px] font-medium px-2 py-0.5">Hidden</span>}
              </button>
              <div className="p-2.5 space-y-2">
                <label className="block">
                  <span className="block text-[11px] font-medium text-gray-500 mb-1">Name shown to guests</span>
                  <input value={s.label ?? ''} maxLength={STORY_LABEL_MAX} placeholder="e.g. Our team" onChange={(e) => patch(s.id, { label: e.target.value || null })}
                    className={`${inputCls} !px-2 !py-1.5 !text-xs`} data-demo-story-name />
                </label>
                {!priceList && (
                  <StoryDishPicker draft storyId={s.id} menu={dishes} linked={s.dishes ?? []} canEdit onSaved={(names) => patch(s.id, { dishes: names })} />
                )}
                <div className="flex items-center justify-between">
                  <div className="flex">
                    <button type="button" className={iconBtn} disabled={i === 0} onClick={() => move(i, -1)} aria-label="Show earlier"><ArrowUp className="w-4 h-4" /></button>
                    <button type="button" className={iconBtn} disabled={i === stories.length - 1} onClick={() => move(i, 1)} aria-label="Show later"><ArrowDown className="w-4 h-4" /></button>
                  </div>
                  <div className="flex">
                    <button type="button" className={iconBtn} onClick={() => patch(s.id, { hidden: !s.hidden })} aria-label={s.hidden ? 'Show on page' : 'Hide from page'}
                      title={s.hidden ? 'Show on page' : 'Hide from page'}>{s.hidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
                    <button type="button" className={iconBtn} onClick={() => onChange(stories.filter((x) => x.id !== s.id))} aria-label="Remove story" title="Remove story"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      {camera && <StoryCamera onClose={() => setCamera(false)} onUse={(f) => { setCamera(false); onFile(f); }} />}
      {viewing !== null && <StoryViewer stories={stories} start={viewing} title={title} logo={null} onClose={() => setViewing(null)} onSeen={() => { /* not counted */ }} />}
    </div>
  );
}
