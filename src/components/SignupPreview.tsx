import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { PREVIEW_FRAME, PREVIEW_NEW_TAB } from '../lib/signupPreview';

/** The setup steps and the first dashboard, as a new shop gets them (founders only). Closing it throws everything away. */
export function SignupPreview({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const [newTab, setNewTab] = useState(false);
  useEffect(() => {
    const onMessage = (e: MessageEvent) => { if (e.origin === window.location.origin && e.data === PREVIEW_NEW_TAB) setNewTab(true); };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);
  return createPortal(
    <div className="fixed inset-0 z-[120] flex flex-col bg-white" role="dialog" aria-modal="true" data-signup-preview>
      <div className="flex items-center gap-3 bg-[#37352F] pl-4 pr-2 py-1.5 text-sm text-white">
        <p className="flex-1 min-w-0" role="status">
          {newTab ? t('dash.signupPreview.newTab', { defaultValue: 'Not possible in the preview' })
            : t('dash.signupPreview.bar', { defaultValue: 'Preview, nothing is saved' })}
        </p>
        <button type="button" onClick={onClose} data-signup-preview-close className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium hover:bg-white/10">
          <X className="w-4 h-4" />{t('dash.tour.close', { defaultValue: 'Close' })}
        </button>
      </div>
      <iframe name={PREVIEW_FRAME} src="/scan" allow="camera; geolocation" className="flex-1 w-full border-0" title={t('dash.signupPreview.open', { defaultValue: 'See the onboarding as a new shop' })} />
    </div>,
    document.body,
  );
}
