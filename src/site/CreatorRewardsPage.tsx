import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SiteShell, Marks } from './SiteShell';

/**
 * /creator-rewards: creators post a short video about Stampfix on their own account and earn a
 * cash reward set by the views it reaches, up to 100 euros. English is in the defaults here, German in
 * locales/de.ts under `creators`. Amounts and rules live only in this file (TIERS, RULES).
 */

export const CREATOR_EMAIL = 'hello@stampfix.app';

/** Views reached -> reward. Each video is paid once, at the highest tier it reaches. */
const TIERS = [
  { views: 5000, reward: 10 },
  { views: 10000, reward: 20 },
  { views: 25000, reward: 35 },
  { views: 50000, reward: 60 },
  { views: 100000, reward: 100 },
] as const;

const RULES = [
  ['own', 'Your account, your video', 'Post it on your own account. We may ask for a short screen recording of you logged in, to show it is yours. Nothing hateful, illegal or misleading.'],
  ['days', 'Public for 14 days', 'Keep the post up and public for at least 14 days after you claim.'],
  ['screen', 'Stampfix on screen', 'Stampfix is on screen for at least 10 seconds, and in use for at least 5 of them: the scan, the Business page, an order, a review.'],
  ['real', 'Real views only', 'At least 1 like for every 20 views. Bought, botted or swapped views and likes rule a video out.'],
  ['tag', 'Tag us', 'Tag @stampfix.app on Instagram or send us a collab invite. On TikTok or YouTube, name Stampfix in the caption.'],
  ['link', 'Point people to us', 'Put stampfix.app in your caption, description or bio while the post is live.'],
] as const;

/** The video we want: a guest at a table, and the whole Business page behind one QR code. */
const IDEAS = [
  ['s1', 'One QR code on the table', 'Start where the guest sits. One scan, and the whole business opens on their phone. No app.'],
  ['s2', 'See the food first', 'Swipe through the stories and photos of the dishes before choosing. Show how good it looks.'],
  ['s3', 'Order from the table', 'Pick from the menu, add to the order, send it. No waving for the waiter.'],
  ['s4', 'Wi-Fi in one tap', 'Connected without asking for the password.'],
  ['s5', 'Leave a Google review', 'From the same page, in a few taps, while the meal is still fresh.'],
  ['s6', 'One code, the whole business', 'End on the owner’s side: a digital Business page with one QR code, set up in minutes at stampfix.app.'],
] as const;

const FORMATS = [
  ['f1', 'Guest at the table POV'], ['f2', 'Owner shows their page'], ['f3', 'Paper menu vs Stampfix page'], ['f4', 'Set it up in 5 minutes'],
  ['f5', 'Date night, no waiter needed'], ['f6', 'Skit'], ['f7', 'Tools for small businesses'], ['f8', 'Tutorial'],
] as const;

const FAQ = [
  ['who', 'Who can join?', 'Anyone 18 or older with a public Instagram, TikTok or YouTube account. There is no application and no follower minimum. Shop owners, baristas, students and small business creators are all welcome.'],
  ['where', 'Which platforms count?', 'Public Instagram Reels, TikTok videos and YouTube Shorts.'],
  ['many', 'Can I send more than one video?', 'Yes, as many as you like. Each video is checked and paid on its own, once, at the highest tier it reaches.'],
  ['shop', 'Do I need to run a shop?', 'No. Film at a café or restaurant that uses Stampfix, in your own shop, or show a Business page on your phone. Setting up a free Stampfix account to film it takes a few minutes.'],
  ['pay', 'How and when am I paid?', 'In euros, by PayPal or bank transfer, usually within 5 working days after we have checked your video.'],
  ['when', 'When should I claim?', 'Whenever your video has reached a tier. Claim once per video, so waiting until the views settle gets you the most.'],
  ['fine', 'The small print', 'Rewards depend on us checking the video against the rules on this page. We may change or end the program at any time; videos claimed before that are still paid. This program is run by Stampfix and is not sponsored by or connected to Instagram, TikTok or YouTube.'],
] as const;

function mailto(subject: string, body: string) {
  return `mailto:${CREATOR_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function CreatorRewardsPage() {
  const { t, i18n } = useTranslation();
  const de = i18n.language.startsWith('de');
  const num = (n: number) => n.toLocaleString(de ? 'de-DE' : 'en-US');
  const eur = (n: number) => (de ? `${n} €` : `€${n}`);
  const [copied, setCopied] = useState(false);
  const k = (key: string, en: string, opts?: Record<string, unknown>) => t(`creators.${key}`, { defaultValue: en, ...opts });
  const subject = k('claim.subject', 'Creator rewards claim');
  const body = k('claim.body', 'Video link:\nPlatform:\nViews today:\nLikes today:\nPayPal email or IBAN:\n\n(Please attach a short screen recording that shows you logged in to the account.)');
  const copy = () => {
    navigator.clipboard?.writeText(CREATOR_EMAIL).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }, () => {});
  };

  return (
    <SiteShell active="/creator-rewards" band="tomato" button="b-ink">
      {/* Hero */}
      <section className="band tomato">
        <div className="wrap cr-hero">
          <div>
            <span className="eyebrow">{k('eyebrow', 'Creator rewards')}</span>
            <h1 className="display h1">{k('h1a', 'Film Stampfix.')}<br /><span className="c-cream">{k('h1b', 'Your views set the pay.')}</span></h1>
            <p className="lead mt" style={{ maxWidth: 600 }}>
              {k('sub', 'Post a Reel, TikTok or Short that shows how easy one Stampfix QR code makes it to order, review and connect at a local business. The more people watch it, the more you earn, up to {{max}} a video. No application, no follower minimum.', { max: eur(TIERS[TIERS.length - 1].reward) })}
            </p>
            <div className="btns mt">
              <a className="btn b-ink" href="#rules">{k('ctaRules', 'See the rules')}</a>
              <a className="btn b-line" href="#claim">{k('ctaClaim', 'Already posted? Claim it')}</a>
            </div>
          </div>
          <div className="cr-ladder" aria-label={k('ladderAlt', 'Reward tiers by views')}>
            <div className="cr-ladder-top">
              <Marks size={12} gap={5} />
              <span>{k('ladderTitle', 'Your video')}</span>
              <small>{k('ladderDay', 'Day 4 of 14')}</small>
            </div>
            {TIERS.map((tier, i) => (
              <div key={tier.views} className={`cr-rung${i < 3 ? ' on' : ''}${i === 2 ? ' now' : ''}`}>
                <span>{k('views', '{{n}} views', { n: num(tier.views) })}</span>
                <b>{eur(tier.reward)}</b>
              </div>
            ))}
            <p className="cr-ladder-note">{k('ladderNote', '31,800 views so far. Claim now for {{r}}, or wait for the next tier.', { r: eur(TIERS[2].reward) })}</p>
          </div>
        </div>
      </section>

      {/* Tiers */}
      <section className="band butter pad" id="tiers">
        <div className="wrap">
          <h2 className="display h2">{k('tiersH2', 'What a video earns')}</h2>
          <p className="lead mt-s" style={{ maxWidth: 720 }}>{k('tiersSub', 'Each video is paid once, at the highest tier its real views reach. Post as many videos as you like.')}</p>
          <div className="cr-tiers mt-l">
            {TIERS.map((tier, i) => (
              <div key={tier.views} className={`card ${i === TIERS.length - 1 ? 'ink' : 'white'}`}>
                <div className="cr-amt display">{eur(tier.reward)}</div>
                <p><b>{k('viewsPlus', '{{n}}+ views', { n: num(tier.views) })}</b></p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* What works */}
      <section className="band plum pad">
        <div className="wrap">
          <h2 className="display h2 c-butter">{k('ideasH2', 'A video that works')}</h2>
          <p className="lead mt-s" style={{ maxWidth: 760, opacity: 0.9 }}>{k('ideasSub', 'Show how easy it is for a business to have a digital Business page behind one QR code. Short, real, in a real place. The story we want, in six beats:')}</p>
          <div className="grid3 mt-l">
            {IDEAS.map(([key, h, p], i) => (
              <div key={key} className="card cr-idea">
                <span className="cr-n">{i + 1}</span>
                <div className="h4">{k(`ideas.${key}h`, h)}</div>
                <p>{k(`ideas.${key}p`, p)}</p>
              </div>
            ))}
          </div>
          <p className="mt" style={{ opacity: 0.9, fontWeight: 500, maxWidth: 820 }}>
            {k('more', 'Show any other part of the page too: the loyalty card in Apple or Google Wallet, prices and services, links and socials, private feedback, or the game guests play while they wait.')}
          </p>
          <p className="h4 mt-l c-butter">{k('formatsH', 'Other formats that count')}</p>
          <div className="chips mt" style={{ justifyContent: 'flex-start' }}>
            {FORMATS.map(([key, en]) => <span key={key}>{k(`formats.${key}`, en)}</span>)}
          </div>
          <p className="mt" style={{ opacity: 0.85, fontWeight: 500 }}>
            {k('footage', 'Film your own footage, or use clips from our Instagram, @stampfix.app.')}
          </p>
        </div>
      </section>

      {/* Rules */}
      <section className="band cream pad" id="rules">
        <div className="wrap">
          <h2 className="display h2">{k('rulesH2', 'Six rules, all on your post')}</h2>
          <p className="lead mt-s" style={{ maxWidth: 720 }}>{k('rulesSub', 'We only check the post itself. The idea, the hook and the edit are up to you.')}</p>
          <div className="grid3 mt-l">
            {RULES.map(([key, h, p], i) => (
              <div key={key} className={`card ${['mint', 'pink', 'sky'][i % 3]}`}>
                <div className="h4">{k(`rules.${key}h`, h)}</div>
                <p>{k(`rules.${key}p`, p)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Claim */}
      <section className="band mint pad" id="claim">
        <div className="wrap narrow">
          <h2 className="display h2">{k('claimH2', 'Claim it with one email')}</h2>
          <p className="lead mt-s">{k('claimSub', 'Once your video reaches a tier, email us. We check the numbers on the post and pay the highest tier it reached.')}</p>
          <ul className="ticks mt">
            <li>{k('claim.i1', 'The link to your video, and the platform')}</li>
            <li>{k('claim.i2', 'Its views and likes today')}</li>
            <li>{k('claim.i3', 'A short screen recording of you logged in to the account')}</li>
            <li>{k('claim.i4', 'Your PayPal email or bank details (IBAN)')}</li>
          </ul>
          <div className="btns mt-l">
            <a className="btn b-ink" href={mailto(subject, body)}>{k('claim.cta', 'Write the claim email')}</a>
            <button type="button" className="btn b-line" onClick={copy}>{copied ? k('claim.copied', 'Copied') : CREATOR_EMAIL}</button>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="band plum pad">
        <div className="wrap narrow">
          <h2 className="display h2 c-butter center" style={{ marginBottom: 48 }}>{k('faqH2', 'Questions')}</h2>
          <div className="qa">
            {FAQ.map(([key, q, a]) => (
              <details key={key}>
                <summary><span>{k(`faq.${key}q`, q)}</span><i aria-hidden="true" /></summary>
                <p className="a">{k(`faq.${key}a`, a)}</p>
              </details>
            ))}
          </div>
          <p className="center mt" style={{ opacity: 0.85 }}>
            {k('faqMore', 'Anything else? Write to')} <a href={`mailto:${CREATOR_EMAIL}`} style={{ textDecoration: 'underline', color: 'inherit' }}>{CREATOR_EMAIL}</a>
          </p>
        </div>
      </section>
    </SiteShell>
  );
}
