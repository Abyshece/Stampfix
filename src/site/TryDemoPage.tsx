import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BatteryFull, Wifi } from 'lucide-react';
import { LiveLogo } from './LiveLogo';
import './site.css';

/** A phone, upright or sideways. Not a tablet, and not a narrow window on a computer. */
const isPhone = () => window.matchMedia('(pointer: coarse) and (max-width: 760px), (pointer: coarse) and (max-height: 500px)').matches;

/** Where a "try the demo" button leads: the sample page itself on a phone, the same page in a drawn iPhone (new tab) elsewhere. */
export const tryDemoLink = (kind: string) => isPhone()
  ? { href: `/demo/${kind}` }
  : { href: `/try/${kind}`, target: '_blank', rel: 'noopener' };

/** The drawn iPhone with its frame, in CSS pixels (its screen is 393 x 852, as on a real one). */
const PHONE = { width: 417, height: 876 };
/** Kept free around it for the logo and the line below. */
const AROUND = 136;
const fit = () => Math.min(1, (window.innerHeight - AROUND) / PHONE.height, (window.innerWidth - 32) / PHONE.width);

/** stampfix.app/try/<kind>: the sample page /demo/<kind> in an iPhone, to click through on a computer. */
export function TryDemoPage({ kind }: { kind: string }) {
  const { t } = useTranslation();
  const [phone] = useState(isPhone);
  const [scale, setScale] = useState(fit);
  const demo = `/demo/${kind}`;

  useEffect(() => {
    // A link to this page opened on a phone.
    if (phone) { window.location.replace(demo); return; }
    document.title = `${t('site.try.title', { defaultValue: 'Live demo' })} | Stampfix`;
    const onResize = () => setScale(fit());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [phone, demo, t]);

  if (phone) return null;
  return (
    <div className="sf try-page">
      <a className="logo" href="/"><LiveLogo />stampfix</a>
      <div className="try-fit" style={{ width: PHONE.width * scale, height: PHONE.height * scale }}>
        <div className="try-phone" style={{ transform: `scale(${scale})` }}>
          <div className="try-screen">
            <div className="try-status" aria-hidden="true"><b>9:41</b><span className="try-island" /><span className="try-icons"><Wifi size={17} strokeWidth={2.6} /><BatteryFull size={25} /></span></div>
            <iframe src={demo} title={t('site.try.frame', { defaultValue: 'Sample business page on a phone' })} />
          </div>
        </div>
      </div>
      <p>{t('site.try.hint', { defaultValue: 'Click around like a customer would. Nothing is really ordered.' })}</p>
    </div>
  );
}
