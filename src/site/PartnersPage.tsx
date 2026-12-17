import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { SiteShell, Marks } from './SiteShell';
import { applyAsPartner, PARTNER_KINDS, PARTNER_PCT, type PartnerKind } from '../lib/partners';

/**
 * /partners: people who already visit shops (POS installers, web designers, accountants, roasters...)
 * apply here, get their own link, and earn PARTNER_PCT of what every shop they bring pays, for as long
 * as it pays. English is in the defaults here, German in locales/de.ts under `partners`.
 */

const EMAIL = 'hello@stampfix.app';

/** About what one Pro shop earns a partner a month: 30% of CA$29.99, or of €19.99 without German VAT. */
const PER_SHOP = { en: 9, de: 5 } as const;

const WHO = [
  ['pos', 'POS and payment installers', 'You already set up the till. Add a loyalty card and a Business page in the same visit.'],
  ['web', 'Web designers and agencies', 'Your clients want more regulars, not just a website. Stampfix is the part a website can’t do.'],
  ['accounting', 'Accountants and tax advisers', 'You know which shops want to grow. Point them to a tool that pays for itself.'],
  ['roaster', 'Coffee roasters and suppliers', 'You deliver to cafés every week. Give them a reason to order more beans.'],
  ['print', 'Print and sign shops', 'You print their menus and stickers. Put a QR code on them that does something.'],
  ['consult', 'Consultants and local networks', 'Business clubs, chambers, coaches: bring a simple tool to the shops you advise.'],
] as const;

const STEPS = [
  ['a', 'Apply', 'Fill in the short form below. It takes two minutes.'],
  ['b', 'Get your link', 'We look at every application and send your own link and code, usually within two working days.'],
  ['c', 'Shops sign up', 'Shops start free through your link. You earn from the first payment once they go Pro.'],
  ['d', 'Get paid monthly', 'Every month, by PayPal or bank transfer, after a 30-day refund window.'],
] as const;

const TERMS = [
  ['rate', '{{pct}}% for life', 'Of everything a shop you brought pays us, without tax, for as long as it stays on Pro.'],
  ['window', '90 days to sign up', 'A shop that opens your link counts as yours if it signs up on that device within 90 days.'],
  ['kit', 'Ready to show', 'Demo pages for 10 kinds of business, counter posters and stickers you can show on your phone.'],
  ['free', 'Free to join', 'No fee, no target, no contract. Bring one shop or a hundred.'],
] as const;

const FAQ = [
  ['sell', 'Do I have to do sales?', 'No. Mention Stampfix where it fits, share your link, and we take it from there. Shops can set themselves up in minutes, and we help them by email.'],
  ['price', 'What do shops pay?', 'Stampfix is free for up to 50 customers. Pro is CA$29.99 a month in Canada and €19.99 a month in Germany (or less on a yearly plan). Your share comes from what the shop really pays.'],
  ['when', 'When and how am I paid?', 'Once a month, by PayPal or bank transfer. Each payment is held for 30 days first, in case the shop asks for its money back.'],
  ['mine', 'Which shops count as mine?', 'Shops that sign up through your link, on the same device within 90 days. If a shop signed up another way, tell us within 30 days and we add it to you.'],
  ['shop', 'I run a shop on Stampfix. Can I join?', 'Shops already have “give a month, get a month”: invite another shop and both get a free month of Pro. The partner program is for people who bring several shops and want cash instead.'],
  ['fine', 'The small print', 'You can’t earn on your own shop or on shops that are the same business. Money a shop gets back is taken off your next payment. You handle your own taxes. We may change or end the program; what you earned before that is still paid.'],
] as const;

const SHOPS = ['1-10', '10-50', '50+'] as const;

export function PartnersPage() {
  const { t, i18n } = useTranslation();
  const de = i18n.language.startsWith('de');
  const k = (key: string, en: string, opts?: Record<string, unknown>) => t(`partners.${key}`, { defaultValue: en, ...opts });
  const money = (n: number) => (de ? `${n.toLocaleString('de-DE')} €` : `CA$${n.toLocaleString('en-US')}`);
  const [shops, setShops] = useState(10);
  const monthly = shops * (de ? PER_SHOP.de : PER_SHOP.en);

  const [form, setForm] = useState({ name: '', email: '', company: '', kind: 'pos' as PartnerKind, country: de ? 'Deutschland' : 'Canada', city: '', website: '', shops: '', message: '', trap: '' });
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);
  const set = (f: keyof typeof form) => (e: { target: { value: string } }) => setForm((s) => ({ ...s, [f]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.trap) { setState('sent'); return; } // a bot filled the hidden field
    if (!form.name.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) {
      setError(k('form.errRequired', 'Please add your name and a valid email.'));
      return;
    }
    setState('sending');
    try {
      await applyAsPartner({ ...form, lang: de ? 'de' : 'en' });
      setState('sent');
    } catch (err) {
      setState('idle');
      const m = err instanceof Error ? err.message : '';
      setError(/busy/.test(m)
        ? k('form.errBusy', 'Lots of applications right now. Please try again in an hour, or email {{email}}.', { email: EMAIL })
        : k('form.errSend', 'That didn’t go through. Please try again, or email {{email}}.', { email: EMAIL }));
    }
  };

  return (
    <SiteShell active="/partners" band="sky" button="b-ink">
      {/* Hero */}
      <section className="band sky">
        <div className="wrap cr-hero">
          <div>
            <span className="eyebrow">{k('eyebrow', 'Partner program')}</span>
            <h1 className="display h1">{k('h1a', 'Bring shops to Stampfix.')}<br /><span className="c-tomato">{k('h1b', 'Earn {{pct}}% for life.', { pct: PARTNER_PCT })}</span></h1>
            <p className="lead mt" style={{ maxWidth: 600 }}>
              {k('sub', 'You already visit cafés, restaurants, salons and shops. Tell them about Stampfix, and earn {{pct}}% of what each one pays us, every month, for as long as it stays.', { pct: PARTNER_PCT })}
            </p>
            <div className="btns mt">
              <a className="btn b-ink" href="#apply">{k('ctaApply', 'Apply now')}</a>
              <a className="btn b-line" href="#how">{k('ctaHow', 'How it works')}</a>
            </div>
          </div>
          <div className="cr-ladder" aria-label={k('calcAlt', 'What you could earn')}>
            <div className="cr-ladder-top">
              <Marks size={12} gap={5} />
              <span>{k('calcTitle', 'What you could earn')}</span>
            </div>
            <label className="pt-calc">
              <span>{k('calcShops', '{{n}} shops on Pro', { n: shops })}</span>
              <input type="range" min={1} max={50} value={shops} onChange={(e) => setShops(Number(e.target.value))} />
            </label>
            <div className="cr-rung now"><span>{k('calcMonth', 'Every month')}</span><b>{money(monthly)}</b></div>
            <div className="cr-rung on"><span>{k('calcYear', 'Every year')}</span><b>{money(monthly * 12)}</b></div>
            <p className="cr-ladder-note">{k('calcNote', 'About {{m}} a month for each shop on Pro. Your real share is {{pct}}% of what each shop pays, without tax.', { m: money(de ? PER_SHOP.de : PER_SHOP.en), pct: PARTNER_PCT })}</p>
          </div>
        </div>
      </section>

      {/* Who */}
      <section className="band butter pad">
        <div className="wrap">
          <h2 className="display h2">{k('whoH2', 'Made for people who already know the shops')}</h2>
          <p className="lead mt-s" style={{ maxWidth: 720 }}>{k('whoSub', 'If local businesses trust you, you can help them keep their customers coming back.')}</p>
          <div className="grid3 mt-l">
            {WHO.map(([key, h, p], i) => (
              <div key={key} className={`card ${['white', 'mint', 'pink'][i % 3]}`}>
                <div className="h4">{k(`who.${key}h`, h)}</div>
                <p>{k(`who.${key}p`, p)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How */}
      <section className="band plum pad" id="how">
        <div className="wrap">
          <h2 className="display h2 c-butter">{k('howH2', 'How it works')}</h2>
          <div className="pt-steps mt-l">
            {STEPS.map(([key, h, p], i) => (
              <div key={key} className="card cr-idea">
                <span className="cr-n">{i + 1}</span>
                <div className="h4">{k(`steps.${key}h`, h)}</div>
                <p>{k(`steps.${key}p`, p)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Terms */}
      <section className="band cream pad">
        <div className="wrap">
          <h2 className="display h2">{k('termsH2', 'The deal')}</h2>
          <div className="pt-steps mt-l">
            {TERMS.map(([key, h, p], i) => (
              <div key={key} className={`card ${i === 0 ? 'ink' : ['sky', 'mint', 'pink'][(i - 1) % 3]}`}>
                <div className={`h4${i === 0 ? ' c-butter' : ''}`}>{k(`terms.${key}h`, h, { pct: PARTNER_PCT })}</div>
                <p>{k(`terms.${key}p`, p)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Apply */}
      <section className="band mint pad" id="apply">
        <div className="wrap narrow">
          <h2 className="display h2">{k('applyH2', 'Apply to be a partner')}</h2>
          {state === 'sent' ? (
            <div className="card white mt-l" role="status">
              <div className="h4">{k('form.sentH', 'Thanks, we have your application.')}</div>
              <p>{k('form.sentP', 'We reply within two working days with your link, or with a question. Check your inbox, and your spam folder just in case.')}</p>
            </div>
          ) : (
            <form className="pt-form mt-l" onSubmit={submit} noValidate>
              <label className="field"><span>{k('form.name', 'Your name')} *</span><input className="input" value={form.name} onChange={set('name')} autoComplete="name" maxLength={120} required /></label>
              <label className="field"><span>{k('form.email', 'Email')} *</span><input className="input" type="email" value={form.email} onChange={set('email')} autoComplete="email" maxLength={200} required /></label>
              <label className="field"><span>{k('form.company', 'Company')}</span><input className="input" value={form.company} onChange={set('company')} autoComplete="organization" maxLength={160} /></label>
              <label className="field"><span>{k('form.kind', 'What do you do?')}</span>
                <select className="input" value={form.kind} onChange={set('kind')}>
                  {PARTNER_KINDS.map((x) => <option key={x} value={x}>{k(`kinds.${x}`, KIND_EN[x])}</option>)}
                </select>
              </label>
              <label className="field"><span>{k('form.country', 'Country')}</span><input className="input" value={form.country} onChange={set('country')} autoComplete="country-name" maxLength={60} /></label>
              <label className="field"><span>{k('form.city', 'City or region')}</span><input className="input" value={form.city} onChange={set('city')} maxLength={120} /></label>
              <label className="field"><span>{k('form.website', 'Website or LinkedIn')}</span><input className="input" value={form.website} onChange={set('website')} inputMode="url" maxLength={300} /></label>
              <label className="field"><span>{k('form.shops', 'How many shops do you work with?')}</span>
                <select className="input" value={form.shops} onChange={set('shops')}>
                  <option value="">{k('form.shopsPick', 'Choose')}</option>
                  {SHOPS.map((x) => <option key={x} value={x}>{x}</option>)}
                </select>
              </label>
              <label className="field pt-wide"><span>{k('form.message', 'Anything you’d like us to know?')}</span><textarea className="input" value={form.message} onChange={set('message')} maxLength={2000} /></label>
              <input className="pt-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.trap} onChange={set('trap')} />
              <div className="pt-wide">
                {error && <p className="pt-error" role="alert">{error}</p>}
                <button type="submit" className="btn b-ink" disabled={state === 'sending'}>{state === 'sending' ? k('form.sending', 'Sending…') : k('form.submit', 'Send application')}</button>
                <p className="pt-small">{k('form.privacy', 'We only use these details to look at your application and reply to you.')} <a href="/privacy">{k('form.privacyLink', 'Privacy')}</a></p>
              </div>
            </form>
          )}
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
            {k('faqMore', 'Anything else? Write to')} <a href={`mailto:${EMAIL}`} style={{ textDecoration: 'underline', color: 'inherit' }}>{EMAIL}</a>
          </p>
        </div>
      </section>
    </SiteShell>
  );
}

const KIND_EN: Record<PartnerKind, string> = {
  pos: 'POS or payment installer', web: 'Web designer or agency', accounting: 'Accountant or tax adviser',
  roaster: 'Coffee roaster', supplier: 'Supplier or wholesaler', agency: 'Marketing or print', other: 'Something else',
};
