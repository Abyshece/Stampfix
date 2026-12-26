import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronRight, ShoppingBag } from 'lucide-react';
import type { PublicBusinessPage } from '../lib/businessPage';
import { fetchOrderStatus, isOldOrder, orderUrl, savedOrderToken, ORDER_POLL_MS, type GuestOrderStatus } from '../lib/ordering';

/** Bar at the bottom of the screen that leads back to the guest's order. */
export function OrderBar({ number, status, accent, href, onClick }: {
  number: number; status: string; accent: { bg: string; ink: string }; href: string; onClick?: (e: React.MouseEvent) => void;
}) {
  const { t } = useTranslation();
  return (
    <>
      {/* Room below the page, so the bar never covers its last lines. */}
      <div className="order-room h-24" aria-hidden />
      <div className="fixed bottom-0 inset-x-0 z-40 px-4 pb-4 pointer-events-none">
        <a href={href} onClick={onClick} data-order-bar
          className="pointer-events-auto w-full max-w-md mx-auto flex items-center gap-3 rounded-2xl px-4 py-3.5 shadow-lg shadow-black/25 ring-1 ring-white/25 active:scale-[0.99] transition"
          style={{ background: accent.bg, color: accent.ink }}>
          <ShoppingBag className="w-6 h-6 shrink-0" />
          <span className="flex-1 min-w-0 text-left leading-tight">
            <span className="block font-semibold">{t('order.barTitle', { number, defaultValue: 'Your order #{{number}}' })}</span>
            <span className="block text-sm opacity-85 mt-0.5" aria-live="polite">{status}</span>
          </span>
          <span className="shrink-0 inline-flex items-center gap-0.5 text-sm font-semibold">{t('order.barView', { defaultValue: 'View' })}<ChevronRight className="w-5 h-5" /></span>
        </a>
      </div>
    </>
  );
}

/** On the shop's page: the order this phone sent, until it has been served. */
export function ActiveOrderBar({ page, locationId, table, accent }: {
  page: PublicBusinessPage; locationId: string | null; table: string | null; accent: { bg: string; ink: string };
}) {
  const { t } = useTranslation();
  const [order, setOrder] = useState<GuestOrderStatus | null>(null);

  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const again = (ms: number) => { clearTimeout(timer); timer = setTimeout(check, ms); };
    const check = () => {
      const token = savedOrderToken(page.campaignId);
      if (!token) { setOrder(null); return; }
      fetchOrderStatus(token)
        .then((o) => {
          if (!live) return;
          setOrder(o && o.status !== 'completed' && !isOldOrder(o) ? o : null);
          if (o && !isOldOrder(o) && (o.status === 'new' || o.status === 'accepted' || o.status === 'ready')) again(ORDER_POLL_MS);
        })
        .catch(() => { if (live) again(ORDER_POLL_MS * 2); });
    };
    check();
    // Back from the menu can show this page as it was left, before the order was sent.
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) check(); };
    window.addEventListener('pageshow', onShow);
    return () => { live = false; clearTimeout(timer); window.removeEventListener('pageshow', onShow); };
  }, [page.campaignId]);

  if (!order) return null;
  const status = {
    new: t('order.stReceived', { defaultValue: 'Received' }),
    accepted: t('order.stPreparing', { defaultValue: 'Being prepared' }),
    ready: t('order.hReady', { defaultValue: 'Your order is ready!' }),
    rejected: t('order.hRejected', { defaultValue: 'Sorry, the shop couldn’t accept this order.' }),
    completed: '',
  }[order.status];
  return <OrderBar number={order.number} status={status} accent={accent}
    href={orderUrl(page.campaignId, table, page.locations.length > 1 ? locationId : null, '')} />;
}
