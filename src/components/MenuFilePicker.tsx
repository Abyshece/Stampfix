import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Camera, FileText, X } from 'lucide-react';
import { MENU_UPLOAD_MAX_BYTES, MENU_UPLOAD_MAX_FILES, isPreviewableImage, menuFileType, uploadMenu, type MenuUploadError } from '../lib/ordering';

// Photos or a PDF of the menu, which Stampfix types in for the shop. Used on
// the menu page and in the setup steps.

export function useMenuFiles(campaignId: string) {
  const { t } = useTranslation();
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const sending = progress !== null;

  const add = (list: FileList | File[] | null) => {
    if (!list) return;
    const next = [...files];
    let badType = false; let tooBig = false; let tooMany = false;
    for (const f of Array.from(list)) {
      if (!menuFileType(f)) { badType = true; continue; }
      if (f.size > MENU_UPLOAD_MAX_BYTES) { tooBig = true; continue; }
      if (next.some((x) => x.name === f.name && x.size === f.size)) continue;
      if (next.length >= MENU_UPLOAD_MAX_FILES) { tooMany = true; continue; }
      next.push(f);
    }
    setFiles(next);
    setError(badType ? t('dash.addons.upBadType', { defaultValue: 'Only photos (JPG, PNG, HEIC) and PDF files work.' })
      : tooBig ? t('dash.addons.upTooBig', { defaultValue: 'Each file can be up to 15 MB.' })
      : tooMany ? t('dash.addons.upTooMany', { defaultValue: 'You can send up to 15 files at once.' })
      : null);
  };

  /** False when it failed; `error` says why. */
  const send = async (note: string): Promise<boolean> => {
    if (files.length === 0 || sending) return false;
    setError(null);
    setProgress({ done: 0, total: files.length });
    try {
      await uploadMenu(campaignId, files, note, (done, total) => setProgress({ done, total }));
      setFiles([]);
      return true;
    } catch (e) {
      const code = (e as { code?: MenuUploadError }).code ?? 'unknown';
      setError(code === 'too_many_uploads'
        ? t('dash.addons.upErrTooMany', { defaultValue: 'You’ve sent a lot of uploads today. Please try again tomorrow.' })
        : t('dash.addons.upErr', { defaultValue: 'Couldn’t send your menu. Please check your connection and try again.' }));
      return false;
    } finally {
      setProgress(null);
    }
  };

  return { files, add, remove: (i: number) => setFiles(files.filter((_, j) => j !== i)), send, sending, progress, error };
}

export function MenuFilePicker({ menu: { files, add, remove, sending, error } }: { menu: ReturnType<typeof useMenuFiles> }) {
  const { t } = useTranslation();
  const [dragging, setDragging] = useState(false);
  // Small previews of the chosen photos (PDF and HEIC show a file icon).
  const previews = useMemo(() => files.map((f) => (isPreviewableImage(menuFileType(f)) ? URL.createObjectURL(f) : null)), [files]);
  useEffect(() => () => previews.forEach((u) => { if (u) URL.revokeObjectURL(u); }), [previews]);

  return (
    <>
      <label
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); if (!sending) add(e.dataTransfer.files); }}
        className={`flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center cursor-pointer transition ${
          dragging ? 'border-[#373942] bg-[#F4F5F9]' : 'border-[#E0E0DD] hover:bg-[#FBFBFD]'
        } ${sending ? 'pointer-events-none opacity-60' : ''}`}>
        <Camera className="w-6 h-6 text-[#373942]" />
        <span className="text-[15px] font-medium text-[#373942]">{t('dash.addons.upPick', { defaultValue: 'Choose photos or a PDF' })}</span>
        <input type="file" multiple accept="image/*,.heic,.heif,application/pdf" className="sr-only" disabled={sending}
          onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
      </label>

      {files.length > 0 && (
        <ul className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {files.map((f, i) => (
            <li key={`${f.name}-${f.size}`} className="relative rounded-lg border notion-border bg-white overflow-hidden">
              <div className="aspect-square bg-[#F4F5F9] flex items-center justify-center">
                {previews[i] ? <img src={previews[i]!} alt="" className="w-full h-full object-cover" /> : <FileText className="w-6 h-6 text-gray-400" />}
              </div>
              <div className="px-1.5 py-1 text-[11px] text-gray-600 truncate">{f.name}</div>
              {!sending && (
                <button type="button" onClick={() => remove(i)}
                  aria-label={t('dash.addons.removeFile', { defaultValue: 'Remove file' })}
                  className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-black/70">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
    </>
  );
}
