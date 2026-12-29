import { useState, type ReactNode } from 'react';
import { AtSign, Check, ExternalLink, Film, Globe, ImageOff, Loader2, MapPin, Play, X } from 'lucide-react';
import { useToast } from './ToastProvider';
import { btnLight, iconBtn, inputCls } from './adminUi';
import { shopFromInstagram, shopFromMaps, readShopSite, fileFromShop, sameSite, type InstaShop, type MapsShop, type ShopSite } from '../lib/demoImport';

type Kind = 'logo' | 'cover' | 'avatar' | 'story';
const KIND_LABEL: Record<Kind, string> = { logo: 'Logo', cover: 'Header', avatar: 'Profile', story: 'Story' };

const label = 'block text-xs font-medium text-gray-600 mb-1';
const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };

/**
 * Admin > Demo pages: fill the demo from the shop's Instagram account, then
 * (optional) its Google Maps link. Instagram gives the name, bio, website,
 * profile picture, photos and videos; the Maps link the address and the
 * Google button, its map listing the website; the website its logo, photos,
 * videos, description and links. Pictures are only added when picked.
 */
export function DemoImport({ lead, onUnlinkLead, website, onInstagram, onPlace, onSite, onPick, storiesFull, disabled }: {
  lead: { id: string; label: string } | null;
  onUnlinkLead: () => void;
  /** The demo's website field, to read when there is no Maps listing. */
  website: string;
  onInstagram: (shop: InstaShop) => Promise<void>;
  onPlace: (shop: MapsShop, link: string) => Promise<void>;
  onSite: (site: ShopSite) => void;
  /** True when the picture was added. */
  onPick: (kind: Kind, file: File) => Promise<boolean>;
  storiesFull: boolean;
  disabled?: boolean;
}) {
  const toast = useToast();
  const [handle, setHandle] = useState('');
  const [link, setLink] = useState('');
  const [site, setSite] = useState('');
  const [busy, setBusy] = useState<'ig' | 'maps' | 'site' | null>(null);
  const [ig, setIg] = useState<InstaShop | null>(null);
  const [shop, setShop] = useState<MapsShop | null>(null);
  const [read, setRead] = useState<ShopSite | null>(null);
  const [picking, setPicking] = useState<string | null>(null);
  const [used, setUsed] = useState<Record<string, Kind>>({});
  const [broken, setBroken] = useState<Record<string, true>>({});

  const readSite = async (url: string) => {
    if (!url.trim()) return;
    setBusy('site');
    try {
      const r = await readShopSite(url.trim());
      setRead(r);
      setSite(r.url);
      onSite(r);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    }
    setBusy(null);
  };

  const fromInstagram = async () => {
    if (!handle.trim()) return;
    setBusy('ig');
    setIg(null);
    try {
      const r = await shopFromInstagram(handle.trim());
      setIg(r);
      await onInstagram(r);
      // Their website, when Instagram has one and it wasn't read already.
      if (r.website && !sameSite(read?.url, r.website)) { setSite(r.website); setBusy(null); await readSite(r.website); return; }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    }
    setBusy(null);
  };

  const fromMaps = async () => {
    if (!link.trim()) return;
    setBusy('maps');
    setRead(null);
    try {
      const r = await shopFromMaps(link.trim());
      setShop(r);
      await onPlace(r, link.trim());
      const w = r.website ?? (website.trim() || null);
      if (w) { setSite(w); setBusy(null); await readSite(w); return; }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    }
    setBusy(null);
  };

  const pick = async (url: string, kind: Kind) => {
    setPicking(`${url} ${kind}`);
    try {
      if (await onPick(kind, await fileFromShop(url))) setUsed((u) => ({ ...u, [url]: kind }));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    }
    setPicking(null);
  };

  /** A picture to pick; file is what gets added when it isn't the picture itself (a video and its cover). */
  const tile = (url: string, kinds: Kind[], fit: 'cover' | 'contain', file = url, badge?: ReactNode) => (
    <div key={file} className="rounded-2xl border notion-border bg-white overflow-hidden" data-import-tile>
      <div className={`relative h-24 ${fit === 'contain' ? 'bg-[#F4F5F9] p-2' : 'bg-[#F0F1F6]'}`}>
        {broken[url] ? (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-[11px] text-gray-500"><ImageOff className="w-4 h-4" />No preview</div>
        ) : (
          <img src={url} alt="" loading="lazy" referrerPolicy="no-referrer" className={`w-full h-full ${fit === 'contain' ? 'object-contain' : 'object-cover'}`}
            onError={() => setBroken((b) => ({ ...b, [url]: true }))} />
        )}
        {used[file] && (
          <span className="absolute top-1 left-1 inline-flex items-center gap-1 rounded-full bg-[#373942] text-white text-[11px] font-semibold px-1.5 py-0.5" data-import-used={used[file]}>
            <Check className="w-3 h-3" />{KIND_LABEL[used[file]]}
          </span>
        )}
        {badge}
      </div>
      <div className="flex flex-wrap gap-1 p-1.5">
        {kinds.map((k) => (
          <button key={k} type="button" disabled={!!picking || disabled || (k === 'story' && storiesFull)} onClick={() => void pick(file, k)}
            className="rounded-full border notion-border px-1.5 py-0.5 text-[11px] font-medium text-[#373942] hover:bg-[#F4F5F9] disabled:opacity-40" data-import-use={k}>
            {picking === `${file} ${k}` ? <Loader2 className="w-3 h-3 animate-spin inline" /> : KIND_LABEL[k]}
          </button>
        ))}
      </div>
    </div>
  );

  const igPhotos = ig?.items.filter((i) => i.kind === 'photo' && i.image) ?? [];
  const igVideos = ig?.items.filter((i) => i.kind === 'video') ?? [];
  const igCoverOnly = igVideos.filter((i) => !i.video).length;
  const count = (n: number, one: string, many: string) => `${n.toLocaleString('en')} ${n === 1 ? one : many}`;

  const found = read ? [
    read.logos.length ? `${read.logos.length === 1 ? 'a logo' : `${read.logos.length} logos`}` : '',
    read.images.length ? `${read.images.length} ${read.images.length === 1 ? 'photo' : 'photos'}` : '',
    read.videos.length ? `${read.videos.length} ${read.videos.length === 1 ? 'video' : 'videos'}` : '',
    ...(['instagram', 'facebook', 'tiktok', 'order', 'delivery'] as const).filter((k) => read.links[k]).map((k) =>
      k === 'order' || k === 'delivery' ? host(read.links[k]!) : k === 'tiktok' ? 'TikTok' : k[0].toUpperCase() + k.slice(1)),
    read.description ? 'their description' : '',
  ].filter(Boolean) : [];

  return (
    <div className="space-y-3" data-demo-import>
      <div>
        <label className={label} htmlFor="demo-ig">Instagram account</label>
        <div className="flex gap-2">
          <div className="relative flex-1 min-w-0">
            <AtSign className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input id="demo-ig" value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="kokocafe or a link to their profile"
              className={`${inputCls} pl-9`} data-demo-ig onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void fromInstagram(); } }} />
          </div>
          <button type="button" className={`${btnLight} shrink-0`} onClick={() => void fromInstagram()} disabled={!handle.trim() || !!busy} data-demo-ig-go>
            {busy === 'ig' ? <Loader2 className="w-4 h-4 animate-spin" /> : null}Fill from Instagram
          </button>
        </div>
        <p className="text-[11px] text-gray-500 mt-1">Business and creator accounts only. Fills the name, about text, website and Instagram link, and shows their profile picture, photos and videos to pick from.</p>
      </div>

      {ig && (
        <div className="rounded-2xl border notion-border bg-[#FBFBFD] p-3 space-y-3" data-demo-ig-result>
          <p className="text-xs text-[#373942] break-words" data-demo-ig-found>
            <a href={`https://www.instagram.com/${encodeURIComponent(ig.handle)}/`} target="_blank" rel="noopener noreferrer" className="font-medium underline">@{ig.handle}</a>
            {ig.name ? ` · ${ig.name}` : ''}
            <span className="text-gray-500">
              {ig.followers !== null ? ` · ${count(ig.followers, 'follower', 'followers')}` : ''}
              {ig.posts !== null ? ` · ${count(ig.posts, 'post', 'posts')}` : ''}
              {ig.website ? ` · website ${host(ig.website)}` : ''}
            </span>
          </p>
          <p className="text-xs text-gray-500">
            {ig.items.length || ig.picture
              ? "The name, bio and links went into the fields you hadn't filled yourself. Pick the pictures and videos you want below."
              : "The name, bio and links went into the fields you hadn't filled yourself. This account has no posts to pick from."}
          </p>
          {ig.picture && (
            <div>
              <div className="text-[11px] font-medium text-gray-500 mb-1">Profile picture</div>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">{tile(ig.picture, ['logo', 'avatar'], 'contain')}</div>
            </div>
          )}
          {igPhotos.length > 0 && (
            <div>
              <div className="text-[11px] font-medium text-gray-500 mb-1">Photos</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{igPhotos.map((i) => tile(i.image!, ['cover', 'avatar', 'story', 'logo'], 'cover'))}</div>
            </div>
          )}
          {igVideos.length > 0 && (
            <div>
              <div className="text-[11px] font-medium text-gray-500 mb-1">Videos</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" data-demo-ig-videos>
                {igVideos.map((i) => i.video
                  ? (i.image
                    ? tile(i.image, ['story'], 'cover', i.video, <span className="absolute bottom-1 left-1 w-5 h-5 rounded-full bg-black/60 text-white flex items-center justify-center"><Play className="w-3 h-3" /></span>)
                    : (
                      <div key={i.video} className="rounded-2xl border notion-border bg-white p-2 flex flex-col gap-1.5" data-import-video>
                        <div className="flex items-center gap-1.5 text-xs text-[#373942]"><Film className="w-4 h-4 shrink-0 text-gray-400" />Video</div>
                        <button type="button" disabled={!!picking || disabled || storiesFull} onClick={() => void pick(i.video!, 'story')}
                          className="self-start rounded-full border notion-border px-1.5 py-0.5 text-[11px] font-medium hover:bg-[#F4F5F9] disabled:opacity-40" data-import-use="story">
                          {picking === `${i.video} story` ? <Loader2 className="w-3 h-3 animate-spin inline" /> : used[i.video] ? 'Added as story' : 'Story'}
                        </button>
                      </div>
                    ))
                  : tile(i.image!, ['story', 'cover'], 'cover', i.image!, (
                    <span className="absolute bottom-1 left-1 right-1 rounded-full bg-black/60 text-white text-[11px] leading-tight px-1 py-0.5" data-demo-ig-cover-only>Cover only</span>
                  )))}
              </div>
              {igCoverOnly > 0 && (
                <p className="text-[11px] text-gray-500 mt-1">
                  “Cover only”: {igCoverOnly === 1 ? 'this video uses' : `${igCoverOnly} videos use`} music from Instagram's library (or the shop turned downloads off), so Instagram doesn't share the video file. You can add the cover picture instead, or upload the video yourself further down.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      <div>
        <label className={label} htmlFor="demo-maps">Google Maps link (optional)</label>
        <div className="flex gap-2">
          <div className="relative flex-1 min-w-0">
            <MapPin className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input id="demo-maps" value={link} onChange={(e) => setLink(e.target.value)} placeholder="Paste the shop's share link, e.g. https://maps.app.goo.gl/…"
              className={`${inputCls} pl-9`} data-demo-maps onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void fromMaps(); } }} />
          </div>
          <button type="button" className={`${btnLight} shrink-0`} onClick={() => void fromMaps()} disabled={!link.trim() || !!busy} data-demo-maps-go>
            {busy === 'maps' ? <Loader2 className="w-4 h-4 animate-spin" /> : null}Fill from Maps
          </button>
        </div>
        <p className="text-[11px] text-gray-500 mt-1">In Google Maps, open the shop, tap Share and copy the link. Fills the name, address, the Google button and, when the map knows it, the website.</p>
        {shop && (
          <p className="text-xs text-[#373942] mt-1.5 break-words" data-demo-maps-found>
            <span className="font-medium">{shop.name ?? 'Shop'}</span>{shop.address || shop.city ? ` · ${shop.address ?? shop.city}` : ''}
            <span className="text-gray-500">{shop.website ? ` · website ${host(shop.website)}` : shop.listing ? ' · no website on its map listing' : ' · not on the open map data, so no website was found'}</span>
          </p>
        )}
      </div>

      {lead && (
        <div className="flex items-center gap-2 rounded-2xl bg-[#F4F5F9] px-3 py-2 text-sm" data-demo-lead>
          <span className="text-gray-500">Outreach lead:</span>
          <span className="font-medium text-[#373942] min-w-0 truncate">{lead.label}</span>
          <button type="button" className={`${iconBtn} ml-auto`} aria-label="Unlink the lead" onClick={onUnlinkLead}><X className="w-4 h-4" /></button>
        </div>
      )}

      <div>
        <label className={label} htmlFor="demo-site">Website to read</label>
        <div className="flex gap-2">
          <div className="relative flex-1 min-w-0">
            <Globe className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input id="demo-site" value={site} onChange={(e) => setSite(e.target.value)} placeholder={website || 'https://their-website.de'}
              className={`${inputCls} pl-9`} data-demo-site onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void readSite(site || website); } }} />
          </div>
          <button type="button" className={`${btnLight} shrink-0`} onClick={() => void readSite(site || website)} disabled={!(site || website).trim() || !!busy} data-demo-site-go>
            {busy === 'site' ? <Loader2 className="w-4 h-4 animate-spin" /> : null}Read website
          </button>
        </div>
      </div>

      {read && (
        <div className="rounded-2xl border notion-border bg-[#FBFBFD] p-3 space-y-3" data-demo-site-result>
          {read.blocked ? (
            <p className="text-xs text-amber-800">This website turns automatic reading away. Add their photos by hand further down.</p>
          ) : read.empty ? (
            <p className="text-xs text-amber-800">This website builds its page with scripts, so there was nothing to read. Add their photos by hand further down.</p>
          ) : (
            <p className="text-xs text-[#373942]">
              From {host(read.url)}: {found.length ? found.join(', ') : 'nothing usable'}.
              {found.length > 0 && <span className="text-gray-500"> Links and the description went into the fields you hadn't filled yourself. Pick the pictures you want below.</span>}
            </p>
          )}
          {read.menu && (
            <a href={read.menu} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-[#373942] underline" data-demo-site-menu>
              Their menu or prices <ExternalLink className="w-3 h-3" />
            </a>
          )}
          {read.logos.length > 0 && (
            <div>
              <div className="text-[11px] font-medium text-gray-500 mb-1">Logo</div>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">{read.logos.map((u) => tile(u, ['logo', 'avatar'], 'contain'))}</div>
            </div>
          )}
          {read.images.length > 0 && (
            <div>
              <div className="text-[11px] font-medium text-gray-500 mb-1">Photos</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{read.images.map((u) => tile(u, ['cover', 'avatar', 'story', 'logo'], 'cover'))}</div>
            </div>
          )}
          {read.videos.length > 0 && (
            <div>
              <div className="text-[11px] font-medium text-gray-500 mb-1">Videos</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {read.videos.map((u) => (
                  <div key={u} className="rounded-2xl border notion-border bg-white p-2 flex flex-col gap-1.5" data-import-video>
                    <div className="flex items-center gap-1.5 text-xs text-[#373942] min-w-0"><Film className="w-4 h-4 shrink-0 text-gray-400" /><span className="truncate">{decodeURIComponent(u.split('/').pop() ?? u)}</span></div>
                    <button type="button" disabled={!!picking || disabled || storiesFull} onClick={() => void pick(u, 'story')}
                      className="self-start rounded-full border notion-border px-1.5 py-0.5 text-[11px] font-medium hover:bg-[#F4F5F9] disabled:opacity-40" data-import-use="story">
                      {picking === `${u} story` ? <Loader2 className="w-3 h-3 animate-spin inline" /> : used[u] ? 'Added as story' : 'Story'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
