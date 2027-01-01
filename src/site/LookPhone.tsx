import type { MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Facebook, Gamepad2, Globe, Instagram, MessageSquareHeart, Music2, Star, Wifi } from 'lucide-react';
import { ThemedPage } from '../pageLooks/ThemedPage';
import type { LookId } from '../pageLooks/looks';
import type { LookColours } from '../pageLooks/lookColours';
import { DEFAULT_LOOK, type PublicBusinessPage } from '../lib/businessPage';

const P = '/brand/photos';
const stop = (e: MouseEvent) => e.preventDefault();

/** A shop put together in the home page's builder; `show` lists what is on its page, `stories` its own story pictures from public/brand/stories. */
export interface BuiltShop { name: string; photo?: string; offer: string; about: string; priceList?: boolean; show: string[]; stories?: { file: string; label: string }[] }

/** A sample café's Business page in one look, for the phones on the home page. Nothing on it navigates.
 *  With its own colours it also shows the shop's initials instead of the photo logo. With `shop`, it is that shop's page. */
export default function LookPhone({ look, colours, shop }: { look: LookId; colours?: LookColours; shop?: BuiltShop }) {
  const { t, i18n } = useTranslation();
  const has = (part: string) => !shop || shop.show.includes(part);
  const page: PublicBusinessPage = {
    campaignId: 'sample', merchantId: 'sample', slug: 'sample', businessName: shop?.name ?? 'Koko Cafe',
    offerTitle: shop?.offer ?? t('site.looks.offer', { defaultValue: 'a free coffee' }), maxStamps: 8,
    logoImage: null, logoMode: null, customIcon: null, primaryColor: null, cardColor: null, cardTextColor: null,
    about: shop?.about ?? t('site.looks.about', { defaultValue: 'Specialty coffee, homemade cakes and a cosy spot to sit. Breakfast is served all morning.' }),
    links: {}, approved: true, available: true, selfServe: true, orderingOpen: true, locations: [],
    look: colours ? { ...DEFAULT_LOOK, theme: look, themeColors: colours } : null,
    priceList: shop?.priceList,
    stories: !has('stories') ? [] : (shop?.stories?.map((s) => ({ ...s, file: `../stories/${s.file}` })) ?? (shop ? [
      { file: shop.photo ?? 'owner-serving', label: t('site.looks.sNew', { defaultValue: 'Fresh' }) },
      { file: 'friends-phone', label: t('site.looks.sGuests', { defaultValue: 'Guests' }) },
      { file: shop.photo ? 'owner-serving' : 'women-team', label: t('site.looks.sTeam', { defaultValue: 'Team' }) },
    ] : [
      { file: 'baker-oven', label: t('site.looks.sNew', { defaultValue: 'Fresh' }) },
      { file: 'woman-pizza', label: t('site.looks.sLunch', { defaultValue: 'Lunch' }) },
      { file: 'friends-phone', label: t('site.looks.sGuests', { defaultValue: 'Guests' }) },
      { file: 'chef', label: t('site.looks.sTeam', { defaultValue: 'Team' }) },
    ])).map(({ file, label }) => ({ id: file, kind: 'photo', mediaUrl: `${P}/${file}.webp`, posterUrl: `${P}/${file}.webp`, label, durationMs: null, hasSound: false })),
    wifi: { ssid: 'Koko-Guests', password: null }, feedbackOn: true, gameOn: true, enabled: true,
    coverImage: shop && !shop.photo ? null : `${P}/${shop?.photo ?? 'barista'}.webp`, avatarImage: colours || shop ? null : `${P}/owner-serving.webp`,
  };
  return (
    <ThemedPage look={look} page={page} preview showCard={has('card')} join="#" onJoin={stop} onStamp={shop ? null : () => {}}
      order={has('menu') ? { href: '#', onClick: stop } : null} tableLabel={null} branch={null}
      tiles={[
        { key: 'review', icon: Star, label: t('cust.page.tileReviewShort', { defaultValue: 'Google review' }), href: '#' },
        { key: 'wifi', icon: Wifi, label: t('cust.page.tileWifi', { defaultValue: 'Wi-Fi' }), sub: shop ? shop.name : 'Koko-Guests', onClick: () => {} },
        { key: 'feedback', icon: MessageSquareHeart, label: t('cust.page.tileFeedback', { defaultValue: 'Suggestion box' }), sub: t('cust.page.tileFeedbackSub', { defaultValue: 'Anonymous' }), onClick: () => {} },
        { key: 'game', icon: Gamepad2, label: t('cust.page.tileGame', { defaultValue: 'Play a game' }), sub: t('cust.page.tileGameSub', { defaultValue: 'While you wait' }), onClick: () => {} },
      ].filter((x) => has(x.key))}
      links={!has('links') ? [] : [{ key: 'website', icon: Globe, label: t('cust.page.linkWebsite', { defaultValue: 'Website' }), href: '#' }]}
      socials={!has('links') ? [] : [
        { key: 'instagram', icon: Instagram, label: 'Instagram', href: '#' },
        { key: 'facebook', icon: Facebook, label: 'Facebook', href: '#' },
        { key: 'tiktok', icon: Music2, label: 'TikTok', href: '#' },
      ]}
      block={stop} onOpenStory={() => {}} labelLang={i18n.language} />
  );
}
