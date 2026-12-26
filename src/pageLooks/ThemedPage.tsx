import { useEffect, useLayoutEffect, useRef, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ChevronRight, Stamp, Star, Tag, UtensilsCrossed, Wallet, type LucideIcon } from 'lucide-react';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import type { PublicBusinessPage } from '../lib/businessPage';
import { loadLookFonts, type LookId } from './looks';
import './looks.css';
import './looks-shops.css';
import './looks-colours.css';
import { colourProps } from './lookColours';

/** Looks that show the shop's photo across the top. The others use it as the background or not at all. */
const NO_COVER = new Set<LookId>(['typewriter', 'photo', 'gingham']);

export interface ThemedTile { key: string; icon: LucideIcon; label: string; sub?: string; href?: string; onClick?: () => void }
export interface ThemedLink { key: string; icon: LucideIcon; label: string; href: string }

export interface ThemedPageProps {
  look: LookId;
  page: PublicBusinessPage;
  /** The dashboard preview and demo pages: nothing navigates. */
  preview?: boolean;
  hasCard?: boolean;
  /** False: the shop's stamp card is off. */
  showCard?: boolean;
  join: string;
  onJoin: (e: MouseEvent) => void;
  /** Self-serve stamps: opens the scanner. */
  onStamp: (() => void) | null;
  order: { href: string; onClick: (e: MouseEvent) => void } | null;
  tableLabel: string | null;
  branch: string | null;
  tiles: ThemedTile[];
  links: ThemedLink[];
  socials: ThemedLink[];
  /** Stops outside links in the preview. */
  block: (e: MouseEvent) => void;
  onOpenStory: (i: number) => void;
  labelLang: string;
}

const Marks = () => (
  <svg className="mk" viewBox="0 0 282 90" fill="currentColor" aria-hidden="true">
    <rect x="8" y="12" width="66" height="66" rx="4" /><circle cx="140" cy="45" r="34" />
    <rect x="195" y="36" width="90" height="18" rx="9" transform="rotate(45 240 45)" /><rect x="195" y="36" width="90" height="18" rx="9" transform="rotate(-45 240 45)" />
  </svg>
);

const initialsOf = (name: string) => name.split(/[\s&]+/).filter((w) => /\p{L}|\d/u.test(w[0] ?? '')).slice(0, 3).map((w) => w[0]!.toUpperCase()).join('') || '•';

/** The shop's name, with its last word wrapped so a look can style it differently. */
function Name({ name }: { name: string }): ReactNode {
  const i = name.trim().lastIndexOf(' ');
  if (i < 1) return name;
  return <>{name.slice(0, i)} <span className="w2">{name.slice(i + 1)}</span></>;
}

/** A Business page in one of the ready-made looks. Same content and buttons as the classic page. */
export function ThemedPage(p: ThemedPageProps) {
  const { t } = useTranslation();
  const { page, look } = p;
  useEffect(() => { void loadLookFonts(look); }, [look]);

  // Big headings: shrink the name just enough that its longest word fits on one line, instead of breaking the word.
  const nameRef = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    const el = nameRef.current;
    if (!el) return;
    const fit = () => {
      el.style.fontSize = '';
      for (let i = 0; i < 3; i++) {
        // The width the name gets, and the width of its longest word.
        const cs = getComputedStyle(el);
        const avail = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const root = el.closest<HTMLElement>('.pl') ?? el; // the dashboard preview is scaled; the heading itself may be tilted
        const scale = root.offsetWidth ? root.getBoundingClientRect().width / root.offsetWidth : 1;
        el.style.overflowWrap = 'normal';
        el.style.wordBreak = 'normal';
        let widest = 0;
        const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let n = walk.nextNode(); n; n = walk.nextNode()) {
          for (const m of (n.textContent ?? '').matchAll(/\S+/g)) {
            const range = document.createRange();
            range.setStart(n, m.index ?? 0);
            range.setEnd(n, (m.index ?? 0) + m[0].length);
            widest = Math.max(widest, range.getBoundingClientRect().width);
          }
        }
        const need = widest / (scale || 1);
        el.style.overflowWrap = '';
        el.style.wordBreak = '';
        const size = parseFloat(cs.fontSize);
        if (need <= avail + 1 || size <= 16) break;
        el.style.fontSize = `${Math.max(16, Math.floor((size * avail) / need))}px`;
      }
    };
    fit();
    // Again once the look's fonts have loaded (they change the width).
    const fonts = document.fonts;
    fonts?.addEventListener?.('loadingdone', fit);
    void fonts?.ready.then(fit);
    window.addEventListener('resize', fit);
    return () => { fonts?.removeEventListener?.('loadingdone', fit); window.removeEventListener('resize', fit); };
  }, [look, page.businessName]);

  const photo = page.coverImage ?? page.stories[0]?.posterUrl ?? null;
  const showCover = !NO_COVER.has(look);
  const logo = page.avatarImage
    ? <img src={page.avatarImage} alt="" />
    : page.logoImage
      ? <img src={page.logoImage} alt="" style={{ objectFit: 'contain', padding: 8, background: '#fff' }} />
      : page.customIcon ? <span className="emo" aria-hidden="true">{page.customIcon}</span>
        : <span className="mono" aria-hidden="true">{initialsOf(page.businessName)}</span>;
  const stamps = Math.min(Math.max(page.maxStamps ?? 8, 1), 12);
  const reward = page.offerTitle && page.maxStamps
    ? t('cust.page.reward', { count: page.maxStamps, reward: page.offerTitle, defaultValue: 'Collect {{count}} stamps, get {{reward}}' })
    : t('cust.page.rewardPlain', { defaultValue: 'Collect stamps and get a reward' });
  const menuLabel = page.priceList
    ? t('cust.page.priceList', { defaultValue: 'See services and prices' })
    : page.menuOnly ? t('cust.page.menuOnly', { defaultValue: 'See the menu' })
    : t('cust.page.menuOrder', { defaultValue: 'See the menu and order' });
  const own = colourProps(page.look?.themeColors);
  const rootStyle = { '--wall': photo ? `url("${photo}")` : 'none', ...own.style } as CSSProperties;

  const orderRow = p.order && (
    <a className={`row r-menu${p.tableLabel ? ' at-table' : ''}`} href={p.order.href} onClick={p.order.onClick} data-page-order>
      <span className="chip">{page.priceList && !p.tableLabel ? <Tag className="i" /> : <UtensilsCrossed className="i" />}</span>
      <span className="lb">{p.tableLabel && !page.menuOnly ? t('cust.page.orderAt', { table: p.tableLabel, defaultValue: 'Order at {{table}}' }) : menuLabel}</span>
      <ChevronRight className="i chev" />
    </a>
  );

  return (
    <div className={`pl pl-${look}${p.preview ? '' : ' pl-full'}${own.className ? ` ${own.className}` : ''}`} style={rootStyle} data-business-page={page.slug} data-page-look={look}>
      <div className="pl-in">
        <div className="deco" aria-hidden="true" />
        {showCover && (
          <div className={`cover${photo ? '' : ' empty'}`} data-page-banner aria-hidden="true">{photo && <img src={photo} alt="" data-page-cover />}</div>
        )}
        <header className="hd" data-page-header>
          <div className="logo" data-page-logo>{logo}</div>
          <h1 ref={nameRef} data-page-name><Name name={page.businessName} /></h1>
          {p.branch && <span className="branch">{p.branch}</span>}
          {p.tableLabel && <span className="table" data-page-table>{p.tableLabel}</span>}
          {page.about && <p className="about" data-page-about>{page.about}</p>}
        </header>
        <main className="body">
          {page.stories.length > 0 && (
            <div className="stories" data-story-rail>
              {page.stories.map((s, i) => (
                <div className="st" key={s.id}>
                  <button type="button" onClick={() => p.onOpenStory(i)} data-story-bubble={s.id} aria-label={s.label ?? t('cust.page.storyN', { n: i + 1, defaultValue: 'Story {{n}}' })}>
                    <div className="rg"><img src={s.posterUrl} alt="" loading="lazy" draggable={false} /></div>
                    {s.label && <span>{s.label}</span>}
                  </button>
                </div>
              ))}
            </div>
          )}

          {p.tableLabel && orderRow}

          {p.showCard !== false && <div data-page-card>
            <a className="pass" href={p.join} onClick={p.onJoin} data-page-join>
              <div className="pt">
                <span className="pi"><Wallet className="i" /></span>
                <span className="ptx">
                  <b data-page-join-label>{p.hasCard ? t('cust.page.openCard', { defaultValue: 'Open my card' }) : t('cust.page.getCard', { defaultValue: 'Get your stamp card' })}</b>
                  <small data-page-reward>{reward}</small>
                </span>
                <span className="pa"><ArrowRight className="i" /></span>
              </div>
              <div className="dots" style={{ '--n': stamps } as CSSProperties} aria-hidden="true">
                {Array.from({ length: stamps }, (_, i) => <i key={i}>{i === stamps - 1 && <Star className="i" />}</i>)}
              </div>
            </a>
            {!p.hasCard && <p className="noapp">{t('cust.page.noApp', { defaultValue: 'No app needed. It goes in Apple or Google Wallet.' })}</p>}
          </div>}

          {p.onStamp && (
            <button type="button" className="row r-stamp" onClick={p.onStamp} data-page-stamp>
              <span className="chip"><Stamp className="i" /></span>
              <span className="lb">{t('cust.page.collectStamp', { defaultValue: 'Collect a stamp' })}</span>
              <ChevronRight className="i chev" />
            </button>
          )}

          {!p.tableLabel && orderRow}

          {p.tiles.length > 0 && (
            <div className="tiles" data-page-tiles>
              {p.tiles.map(({ key, icon: Icon, label, sub, href, onClick }, i) => {
                const cls = `tile t-${key}${p.tiles.length % 2 === 1 && i === p.tiles.length - 1 ? ' wide' : ''}`;
                const inner = (
                  <>
                    <span className="chip"><Icon className="i" /></span>
                    <span><b lang={p.labelLang} style={{ WebkitHyphens: 'auto', hyphens: 'auto' }}>{label}</b>{sub && <small>{sub}</small>}</span>
                  </>
                );
                return href
                  ? <a key={key} className={cls} href={href} target="_blank" rel="noopener noreferrer" onClick={p.block} data-page-tile={key}>{inner}</a>
                  : <button key={key} type="button" className={cls} onClick={onClick} data-page-tile={key}>{inner}</button>;
              })}
            </div>
          )}

          {p.links.length > 0 && (
            <nav className="links" data-page-links>
              {p.links.map(({ key, icon: Icon, label, href }) => (
                <a key={key} className={`ln ln-${key}`} href={href} target="_blank" rel="noopener noreferrer" onClick={p.block} data-page-link={key}>
                  <span className="chip"><Icon className="i" /></span><span className="lb">{label}</span><ChevronRight className="i chev" />
                </a>
              ))}
            </nav>
          )}

          {p.socials.length > 0 && (
            <div className="socials" data-page-socials>
              {p.socials.map(({ key, icon: Icon, label, href }) => (
                <a key={key} className={`so so-${key}`} href={href} target="_blank" rel="noopener noreferrer" onClick={p.block} aria-label={label} title={label} data-page-link={key}>
                  <Icon className="i" />
                </a>
              ))}
            </div>
          )}

          <footer className="ft">
            <a className="pw" href="https://stampfix.app" onClick={p.block}><Marks /><span>{t('cust.page.poweredBy', { defaultValue: 'Powered by Stampfix' })}</span></a>
            <span className="fr">
              <a href="/cardholder-privacy" onClick={p.block}>{t('cust.page.privacy', { defaultValue: 'Privacy' })}</a>
              {!p.preview && <span className="lang-sw"><LanguageSwitcher /></span>}
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
}
