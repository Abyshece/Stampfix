import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Camera, Loader2 } from 'lucide-react';
import { setPagePhoto, type MyBusinessPage } from '../lib/businessPage';
import { PHOTO_ERRORS, PagePhotoPrepFailed, preparePagePhoto } from '../lib/pagePhoto';
import { bigLine } from './easyUi';

/** One button for the shop's big photo: at the top of its page, and on its posters. Saves as soon as it is picked. */
export function AddPagePhoto({ campaignId, page, onPageSaved }: { campaignId: string; page: MyBusinessPage; onPageSaved: (p: MyBusinessPage) => void }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pick = async (file: File) => {
    setBusy(true); setError(null);
    let code = '';
    try {
      const r = await setPagePhoto(campaignId, 'cover', await preparePagePhoto(file, 'cover'));
      if (r.ok) onPageSaved({ ...page, coverPath: r.path }); else code = r.error;
    } catch (e) {
      code = e instanceof PagePhotoPrepFailed ? e.code : 'failed';
    }
    setBusy(false);
    if (code) { const [key, en] = PHOTO_ERRORS[code] ?? PHOTO_ERRORS.failed; setError(t(key, { defaultValue: en })); }
  };
  return (
    <>
      <label className={`${bigLine} cursor-pointer ${busy ? 'pointer-events-none opacity-60' : ''}`} data-add-photo>
        {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Camera className="w-5 h-5" />}
        {page.coverPath ? t('dash.loyaltyPoster.changePhoto', { defaultValue: 'Change photo' }) : t('dash.loyaltyPoster.addPhoto', { defaultValue: 'Add your photo' })}
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void pick(f); }} />
      </label>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </>
  );
}
