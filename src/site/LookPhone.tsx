import type { MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Facebook, Gamepad2, Globe, Instagram, MessageSquareHeart, Music2, Star, Wifi } from 'lucide-react';
import { ThemedPage } from '../pageLooks/ThemedPage';
import type { LookId } from '../pageLooks/looks';
import type { PublicBusinessPage } from '../lib/businessPage';

const P = '/brand/photos';
const stop = (e: MouseEvent) => e.preventDefault();

/** A sample café's Business page in one look, for the home page's look showcase. Nothing on it navigates. */
export default function LookPhone({ look }: { look: LookId }) {
  const { t, i18n } = useTranslation();
  const page: PublicBusinessPage = {
    campaignId: 'sample', merchantId: 'sample', slug: 'sample', businessName: 'Luna Coffee',
    offerTitle: t('site.looks.offer', { defaultValue: 'a free coffee' }), maxStamps: 8,
    logoImage: null, logoMode: null, customIcon: null, primaryColor: null, cardColor: null, cardTextColor: null,
    about: t('site.looks.about', { defaultValue: 'Specialty coffee, homemade cakes and a cosy spot to sit. Breakfast is served all morning.' }),
    links: {}, approved: true, available: true, selfServe: true, orderingOpen: true, locations: [],
    look: null,
    stories: [
      { file: 'baker-oven', label: t('site.looks.sNew', { defaultValue: 'Fresh' }) },
      { file: 'woman-pizza', label: t('site.looks.sLunch', { defaultValue: 'Lunch' }) },
      { file: 'friends-phone', label: t('site.looks.sGuests', { defaultValue: 'Guests' }) },
      { file: 'chef', label: t('site.looks.sTeam', { defaultValue: 'Team' }) },
    ].map(({ file, label }) => ({ id: file, kind: 'photo', mediaUrl: `${P}/${file}.webp`, posterUrl: `${P}/${file}.webp`, label, durationMs: null, hasSound: false })),
    wifi: { ssid: 'Luna-Guests', password: null }, feedbackOn: true, gameOn: true, enabled: true,
    coverImage: `${P}/barista.webp`, avatarImage: `${P}/owner-serving.webp`,
  };
  return (
    <ThemedPage look={look} page={page} preview join="#" onJoin={stop} onStamp={() => {}}
      order={{ href: '#', onClick: stop }} tableLabel={null} branch={null}
      tiles={[
        { key: 'review', icon: Star, label: t('cust.page.tileReviewShort', { defaultValue: 'Google review' }), href: '#' },
        { key: 'wifi', icon: Wifi, label: t('cust.page.tileWifi', { defaultValue: 'Wi-Fi' }), sub: 'Luna-Guests', onClick: () => {} },
        { key: 'feedback', icon: MessageSquareHeart, label: t('cust.page.tileFeedback', { defaultValue: 'Give feedback' }), sub: t('cust.page.tileFeedbackSub', { defaultValue: 'Anonymous' }), onClick: () => {} },
        { key: 'game', icon: Gamepad2, label: t('cust.page.tileGame', { defaultValue: 'Play a game' }), sub: t('cust.page.tileGameSub', { defaultValue: 'While you wait' }), onClick: () => {} },
      ]}
      links={[{ key: 'website', icon: Globe, label: t('cust.page.linkWebsite', { defaultValue: 'Website' }), href: '#' }]}
      socials={[
        { key: 'instagram', icon: Instagram, label: 'Instagram', href: '#' },
        { key: 'facebook', icon: Facebook, label: 'Facebook', href: '#' },
        { key: 'tiktok', icon: Music2, label: 'TikTok', href: '#' },
      ]}
      block={stop} onOpenStory={() => {}} labelLang={i18n.language} />
  );
}
