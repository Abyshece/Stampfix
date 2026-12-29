import { AvatarGroup, PopNumber, TableSkeleton } from '../lib/motion';
import { Fragment, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard, Users, UserCircle, MessageSquare, Mail, Search, Tag, Activity,
  LogOut, Loader2, Shield, ChevronRight, Menu, X,
  Ban, Snowflake, Trash2, RotateCcw, ArrowUpCircle, ArrowDownCircle, AlertCircle, CheckCircle2, Filter, FileText, Bell, Pencil, KeyRound,
  Download, Eye, Megaphone, Utensils, Send, MonitorSmartphone, MailPlus, Gift, BarChart3, CircleDot, BadgePercent, UserPlus, Wallet, Handshake,
} from 'lucide-react';
import { useAuth, signOut } from '../lib/auth';
import { BlogAdmin } from './BlogAdmin';
import { NotificationsAdmin } from './NotificationsAdmin';
import { CustomerActivityLog } from './CustomerActivityLog';
import { adminDeleteCustomer, adminFreezeCustomer, adminUnfreezeCustomer, adminEditCustomer, setRecoveryCode } from '../lib/db';
import {
  checkIsAdmin, fetchRangedKPIs, listMerchants, listCustomers, listMerchantApprovals, fetchStripeMrr,
  listTickets, listContactMessages,
  setMerchantStatus, setMerchantPlan, setMerchantNotes, setTicketStatus, setContactMessageStatus,
  type RangedKPIs, type KPIBlock, type MerchantRow, type CustomerRow, type TicketRow,
  type ContactMessage, type MerchantStatus, type StripeMrr,
  fetchActivityLog, fetchWalletErrors, fetchRecentSignups, fetchJobRuns,
  type ActivityLogRow, type WalletErrorRow, type SignupRow, type JobRunRow,
  isReadOnlyAdminEmail, isStuckMerchant, listDeletedMerchants, setShopFeature,
} from '../services/admin';
import { AdminAuditLog } from './AdminAuditLog';
import { DigestSettingsPanel } from './DigestSettingsPanel';
import { MerchantSnapshotModal } from './MerchantSnapshotModal';
import { DeletedMerchantsList } from './DeletedMerchantsList';
import { toCsv, downloadCsv } from '../lib/csv';
import { OffersTab } from './OffersTab';
import { MerchantBannersTab } from './MerchantBannersTab';
import { MenuUploadsAdmin } from './MenuUploadsAdmin';
import { PageStoriesAdmin } from './PageStoriesAdmin';
import { DealsAdmin } from './DealsAdmin';
import { OutreachAdmin } from './outreach/OutreachAdmin';
import { DemoPagesAdmin } from './DemoPagesAdmin';
import { ShopEmailsAdmin } from './ShopEmailsAdmin';
import { ReferralsAdmin } from './ReferralsAdmin';
import { PartnersAdmin } from './PartnersAdmin';
import { adminListMenuUploads } from '../lib/ordering';
import { setMerchantApproval, getMerchantApproval, setRejectionReason, getMerchantRejectionReason, getMerchantActivity, type MerchantActivityRow } from '../lib/db';
import { fetchExtendedKPIs, type ExtendedKPIs } from '../lib/db';
import { markAdminBrowser } from '../lib/siteInsights';
import { SiteInsightsAdmin } from './SiteInsightsAdmin';
import { SignupDropoffsAdmin } from './SignupDropoffsAdmin';
import { FinancesAdmin } from './FinancesAdmin';
import { Switch } from './addonsUi';
import { DASH_FEATURES, PAGE_FEATURES, getAdminShopFeatures, type AdminShopFeatures, type FeatureInfo, type ShopFeature } from '../lib/pageFeatures';

type AdminTab = 'OVERVIEW' | 'FINANCES' | 'INSIGHTS' | 'SIGNUPS' | 'B2B' | 'B2B2C' | 'B2B_REPORTS' | 'B2B2C_REPORTS' | 'CONTACT' | 'MENUS' | 'STORIES' | 'DEALS' | 'OUTREACH' | 'DEMOS' | 'SHOP_EMAILS' | 'REFERRALS' | 'PARTNERS' | 'OFFERS' | 'MERCHANT_BANNERS' | 'LOGS' | 'FUNNEL' | 'BLOG' | 'NOTIFY';

export function AdminPanel({ onExit }: { onExit: () => void }) {
  const { user, loading: authLoading } = useAuth();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [tab, setTab] = useState<AdminTab>('OVERVIEW');
  // Mobile drawer state. Declared up here (before any early-returns)
  // so hook order is stable on every render — React error #310 fires
  // if a hook moves from "called" to "not called" across renders.
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  // Menus uploaded by shops that still need adding (badge in the sidebar).
  const [newMenus, setNewMenus] = useState(0);
  useEffect(() => { markAdminBrowser(); }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { setIsAdmin(false); return; }
    checkIsAdmin().then(setIsAdmin);
  }, [user, authLoading]);
  useEffect(() => {
    if (!isAdmin) return;
    adminListMenuUploads().then((l) => setNewMenus(l.filter((u) => u.status === 'new').length)).catch(() => { /* badge only */ });
  }, [isAdmin]);

  if (authLoading || isAdmin === null) {
    return <FullPageLoader />;
  }
  if (!user) return <NotLoggedIn />;
  if (!isAdmin) return <NotAuthorized email={user.email ?? null} />;

  const readOnly = isReadOnlyAdminEmail(user.email);

  const setTabAndCloseNav = (newTab: AdminTab) => {
    setTab(newTab);
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FBFBFA]">
      {readOnly && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-800 text-xs sm:text-sm px-4 py-2 text-center">
          View-only access — you can browse everything, but changes are disabled.
        </div>
      )}
      {/* Mobile top bar — hamburger + title. Hidden on md+ where the
          fixed sidebar provides navigation. */}
      <div className="md:hidden sticky top-0 z-30 bg-white border-b notion-border px-4 py-3 flex items-center justify-between">
        <button
          onClick={() => setMobileNavOpen(true)}
          className="p-1.5 -ml-1.5 hover:bg-[#F7F7F5] rounded transition"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-1.5">
          <Shield className="w-3.5 h-3.5 text-amber-600" />
          <span className="text-xs font-bold uppercase tracking-widest text-amber-700">Admin</span>
        </div>
        <div className="w-7" /> {/* spacer to center the title */}
      </div>

      {/* Mobile drawer backdrop */}
      {mobileNavOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/40 z-40 backdrop-blur-sm"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Sidebar — fixed on desktop, drawer on mobile */}
      <aside className={`
        w-60 bg-[#F7F7F5] border-r notion-border fixed inset-y-0 left-0 z-50 flex flex-col
        transition-transform duration-300
        ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="p-5 border-b notion-border flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Shield className="w-4 h-4 text-amber-600" />
              <span className="text-xs font-bold uppercase tracking-widest text-amber-700">Admin</span>
            </div>
            <div className="text-sm font-semibold">Stampfix Platform</div>
          </div>
          {/* Close button (mobile only) */}
          <button
            onClick={() => setMobileNavOpen(false)}
            className="md:hidden p-1 -mr-1 hover:bg-white rounded transition"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4 text-gray-400" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto">
          {([
            ['OVERVIEW', LayoutDashboard, 'Overview'],
            ['FINANCES', Wallet, 'Finances'],
            ['INSIGHTS', BarChart3, 'Website insights'],
            ['SIGNUPS', UserPlus, 'Signup drop-offs'],
            ['B2B', Users, 'B2B Clients'],
            ['B2B2C', UserCircle, 'B2B2C Clients'],
            ['B2B_REPORTS', MessageSquare, 'B2B Reports'],
            ['B2B2C_REPORTS', MessageSquare, 'B2B2C Reports'],
            ['CONTACT', Mail, 'Contact Inquiries'],
            ['MENUS', Utensils, 'Menus'],
            ['STORIES', CircleDot, 'Stories'],
            ['DEALS', BadgePercent, 'Deals'],
            ['OUTREACH', Send, 'Outreach'],
            ['DEMOS', MonitorSmartphone, 'Demo pages'],
            ['SHOP_EMAILS', MailPlus, 'Email shops'],
            ['REFERRALS', Gift, 'Referrals'],
            ['PARTNERS', Handshake, 'Partners'],
            ['OFFERS', Tag, 'Offers'],
            ['MERCHANT_BANNERS', Megaphone, 'Merchant Banners'],
            ['LOGS', Activity, 'Logs'],
            ['FUNNEL', Filter, 'Funnel'],
            ['BLOG', FileText, 'Blog'],
            ['NOTIFY', Bell, 'Notifications'],
          ] as const).map(([id, Icon, label]) => (
            <button
              key={id}
              onClick={() => setTabAndCloseNav(id)}
              className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-sm transition ${
                tab === id ? 'bg-white text-[#37352F] shadow-sm font-medium' : 'text-gray-600 hover:bg-white/50'
              }`}
            >
              <Icon className="w-4 h-4" /> {label}
              {id === 'MENUS' && newMenus > 0 && (
                <span className="ml-auto text-[10px] font-bold bg-blue-600 text-white min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center">{newMenus}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="p-3 border-t notion-border space-y-1.5">
          <a
            href="https://dashboard.stripe.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center gap-2 px-2.5 py-2 mb-1 rounded-md text-sm font-medium bg-[#635BFF] text-white hover:bg-[#5248e6] transition shadow-sm"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
            Stripe Dashboard
          </a>
          <button onClick={onExit} className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-xs text-gray-500 hover:text-[#37352F]">
            <ChevronRight className="w-3 h-3" /> Back to main app
          </button>
          <button
            onClick={() => signOut().then(() => { window.location.href = '/'; })}
            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-sm hover:bg-red-50 text-gray-600 hover:text-red-600"
          >
            <LogOut className="w-4 h-4" /> Sign out
          </button>
        </div>
      </aside>

      {/* Main — no left margin on mobile, 240px on desktop. Reduced
          padding on mobile so tables get more room. */}
      <main className="md:ml-60 p-4 md:p-8 max-w-7xl">
        {tab === 'OVERVIEW' && <OverviewTab />}
        {tab === 'FINANCES' && <FinancesAdmin readOnly={readOnly} />}
        {tab === 'INSIGHTS' && <SiteInsightsAdmin />}
        {tab === 'SIGNUPS' && <SignupDropoffsAdmin />}
        {tab === 'B2B' && <B2BTab readOnly={readOnly} />}
        {tab === 'B2B2C' && <B2B2CTab readOnly={readOnly} />}
        {tab === 'B2B_REPORTS' && <ReportsTab source="merchant" title="B2B Reports" subtitle="Tickets submitted by merchants." />}
        {tab === 'B2B2C_REPORTS' && <ReportsTab source="customer" title="B2B2C Reports" subtitle="Tickets submitted by end-customers." />}
        {tab === 'CONTACT' && <ContactTab />}
        {tab === 'MENUS' && <MenuUploadsAdmin readOnly={readOnly} onNewCount={setNewMenus} />}
        {tab === 'STORIES' && <PageStoriesAdmin readOnly={readOnly} />}
        {tab === 'DEALS' && <DealsAdmin readOnly={readOnly} />}
        {tab === 'OUTREACH' && <OutreachAdmin readOnly={readOnly} />}
        {tab === 'DEMOS' && <DemoPagesAdmin readOnly={readOnly} />}
        {tab === 'SHOP_EMAILS' && <ShopEmailsAdmin readOnly={readOnly} />}
        {tab === 'REFERRALS' && <ReferralsAdmin readOnly={readOnly} />}
        {tab === 'PARTNERS' && <PartnersAdmin readOnly={readOnly} />}
        {tab === 'LOGS' && <LogsTab readOnly={readOnly} />}
        {tab === 'FUNNEL' && <FunnelTab />}
        {tab === 'OFFERS' && <OffersTab />}
        {tab === 'MERCHANT_BANNERS' && <MerchantBannersTab readOnly={readOnly} />}
        {tab === 'BLOG' && <BlogAdmin />}
        {tab === 'NOTIFY' && <NotificationsAdmin />}
      </main>
    </div>
  );
}

// =====================================================================
// OVERVIEW
// =====================================================================

type RangePreset = 'today' | 'yesterday' | '7d' | '30d' | 'this_month' | 'last_month' | 'custom';

function OverviewTab() {
  const [preset, setPreset] = useState<RangePreset>('30d');
  const [customFrom, setCustomFrom] = useState<string>('');
  const [customTo, setCustomTo] = useState<string>('');
  const [data, setData] = useState<RangedKPIs | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const [merchantSearch, setMerchantSearch] = useState('');
  const [appliedMerchant, setAppliedMerchant] = useState<string | null>(null);
  const [ext, setExt] = useState<ExtendedKPIs | null>(null);
  const [extErr, setExtErr] = useState<string | null>(null);

  // Resolve the chosen preset into actual from/to dates.
  const { fromDate, toDate, label } = useMemo(() => {
    return resolveRange(preset, customFrom, customTo);
  }, [preset, customFrom, customTo]);

  useEffect(() => {
    setLoading(true);
    setLoadErr(null);
    fetchRangedKPIs(fromDate, toDate)
      .then(setData)
      .catch((e) => { console.error(e); setLoadErr(e?.message ? String(e.message) : 'Could not load KPIs'); })
      .finally(() => setLoading(false));
  }, [fromDate, toDate, retryTick]);

  useEffect(() => {
    setExt(null); setExtErr(null);
    fetchExtendedKPIs(fromDate, toDate, appliedMerchant)
      .then((d) => { setExt(d); setExtErr(null); })
      .catch((e) => setExtErr(e?.message ? String(e.message) : String(e)));
  }, [fromDate, toDate, appliedMerchant]);

  const applyMerchantSearch = async () => {
    const q = merchantSearch.trim();
    if (!q) { setAppliedMerchant(null); return; }
    // Already a UUID? use it directly.
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(q)) { setAppliedMerchant(q); return; }
    // Otherwise resolve the merchant code / email / name to a UUID.
    try {
      const matches = await listMerchants(q);
      const exact = matches.find((m) => (m.merchant_code ?? '').toLowerCase() === q.toLowerCase()) ?? matches[0];
      if (exact) { setAppliedMerchant(exact.id); }
      else { setExt(null); setExtErr(`No merchant found for "${q}". Try their code (e.g. STF-0031), email, or name.`); }
    } catch (e) { setExt(null); setExtErr(e instanceof Error ? e.message : 'Search failed'); }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-serif-display font-semibold mb-1">Overview</h1>
        <p className="text-gray-500 text-sm">Platform KPIs for {label}.</p>
      </header>

      {/* Date range picker — single source of truth for everything below */}
      <div className="bg-white border notion-border rounded-lg p-4 space-y-3 md:sticky md:top-0 z-10">
        <div className="flex flex-wrap gap-2 items-center">
          {([
            ['today', 'Today'],
            ['yesterday', 'Yesterday'],
            ['7d', 'Last 7 days'],
            ['30d', 'Last 30 days'],
            ['this_month', 'This month'],
            ['last_month', 'Last month'],
            ['custom', 'Custom'],
          ] as const).map(([id, lbl]) => (
            <button
              key={id}
              onClick={() => setPreset(id)}
              className={`text-xs px-3 py-1.5 rounded-md border transition ${
                preset === id ? 'bg-[#37352F] text-white border-[#37352F]' : 'bg-white notion-border hover:bg-[#F7F7F5]'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
        {preset === 'custom' && (
          <div className="flex items-center gap-2 text-sm pt-2 border-t notion-border">
            <label className="text-xs text-gray-500">From:</label>
            <input
              type="date" value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              max={customTo || undefined}
              className="bg-[#F7F7F5] border notion-border rounded px-2 py-1 text-xs"
            />
            <label className="text-xs text-gray-500 ml-2">To:</label>
            <input
              type="date" value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              min={customFrom || undefined}
              className="bg-[#F7F7F5] border notion-border rounded px-2 py-1 text-xs"
            />
          </div>
        )}
        <div className="text-[11px] text-gray-400">
          Showing data from <strong className="text-[#37352F]">{fromDate.toLocaleDateString()}</strong> to <strong className="text-[#37352F]">{toDate.toLocaleDateString()}</strong>
          {data && ` · ${data.range_days} day${data.range_days === 1 ? '' : 's'}`}
        </div>
      </div>

      {loadErr && !loading ? (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-4 flex items-center justify-between gap-3">
          <span>Couldn&rsquo;t load KPIs: {loadErr}</span>
          <button onClick={() => setRetryTick((n) => n + 1)} className="text-xs px-3 py-1.5 rounded-md border border-red-200 bg-white hover:bg-red-50">Try again</button>
        </div>
      ) : loading || !data ? <Loader /> : (
        <>
          {/* Open-work banner */}
          {(data.open_tickets > 0 || data.new_contact_messages > 0) && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0" />
              <div className="flex-1 text-sm">
                <strong>You have unfinished work.</strong>
                {data.open_tickets > 0 && ` ${data.open_tickets} open ticket${data.open_tickets === 1 ? '' : 's'}.`}
                {data.new_contact_messages > 0 && ` ${data.new_contact_messages} new contact inquir${data.new_contact_messages === 1 ? 'y' : 'ies'}.`}
              </div>
            </div>
          )}

          <div className="grid md:grid-cols-2 gap-4">
            <KPIContainer title="Merchant signups" block={data.signups} accent="bg-blue-50 text-blue-700" />
            <KPIContainer title="New customer cards" block={data.customers} accent="bg-purple-50 text-purple-700" />
            <KPIContainer title="Stamping activity" block={data.activity} accent="bg-orange-50 text-orange-700" />
            <KPIContainer title="Rewards redeemed" block={data.rewards} accent="bg-green-50 text-green-700" />
          </div>

          {/* Detailed KPIs + per-merchant search (isolated add-on) */}
          <div className="bg-white border notion-border rounded-lg p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h2 className="text-lg font-semibold m-0">
                Detailed KPIs
                {appliedMerchant && <span className="text-xs font-normal text-gray-400"> · merchant {appliedMerchant.slice(0, 8)}…</span>}
              </h2>
              <div className="flex items-center gap-2">
                <input
                  value={merchantSearch}
                  onChange={(e) => setMerchantSearch(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') void applyMerchantSearch(); }}
                  placeholder="Merchant code (e.g. STF-0031), email or name — blank = all"
                  className="bg-[#F7F7F5] border notion-border rounded px-2 py-1.5 text-xs w-full sm:w-64"
                />
                <button onClick={() => void applyMerchantSearch()}
                  className="text-xs px-3 py-1.5 rounded-md bg-[#37352F] text-white">Search</button>
                {appliedMerchant && (
                  <button onClick={() => { setMerchantSearch(''); setAppliedMerchant(null); }}
                    className="text-xs px-3 py-1.5 rounded-md border notion-border hover:bg-[#F7F7F5]">Clear</button>
                )}
              </div>
            </div>
            {extErr ? (
              <div className="text-sm text-red-500">Couldn&rsquo;t load KPIs: {extErr}. If it says the function does not exist, run admin-extended-kpis.sql in Supabase.</div>
            ) : !ext ? <div className="text-sm text-gray-400">Loading…</div> : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <StatCard label="New merchants" value={ext.new_merchants} />
                <StatCard label="Active merchants" value={ext.active_merchants} />
                <StatCard label="Inactive merchants" value={ext.inactive_merchants} />
                <StatCard label="Active campaigns" value={ext.active_campaigns} />
                <StatCard label="New customers" value={ext.new_customers} />
                <StatCard label="Active customers" value={ext.active_customers} />
                <StatCard label="Inactive customers" value={ext.inactive_customers} />
                <StatCard label="Apple Wallet passes" value={ext.apple_passes} />
                <StatCard label="Rewards redeemed" value={ext.rewards_redeemed} />
                <StatCard label="Redemption rate" value={`${ext.redemption_rate}%`} />
                <StatCard label="Total merchants" value={ext.total_merchants} />
                <StatCard label="Total customers" value={ext.total_customers} />
              </div>
            )}
            <p className="text-[11px] text-gray-400 m-0">
              “Active” = touched in the selected window (a card enrolled or stamped). Wallet passes shown are Apple; Google installs and pass deletions aren’t tracked yet.
            </p>
          </div>
        </>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="bg-[#F7F7F5] border notion-border rounded-lg p-3">
      <div className="text-[10px] uppercase tracking-widest font-bold text-gray-400">{label}</div>
      <div className="text-2xl font-bold mt-1"><PopNumber value={typeof value === 'number' ? value.toLocaleString() : value} /></div>
    </div>
  );
}

/** A KPI tile: total + delta vs prior window + daily distribution chart. */
function KPIContainer({ title, block, accent }: { title: string; block: KPIBlock; accent: string }) {
  let deltaPct: number | null = null;
  if (block.prev === 0 && block.total === 0) deltaPct = null;
  else if (block.prev === 0) deltaPct = 100;
  else deltaPct = ((block.total - block.prev) / block.prev) * 100;

  const max = Math.max(1, ...block.daily.map((d) => d.count));

  return (
    <div className="bg-white border notion-border rounded-lg p-5 space-y-3">
      <div className="flex items-start justify-between">
        <div>
          <div className={`inline-block text-[10px] uppercase tracking-widest font-bold px-1.5 py-0.5 rounded ${accent}`}>{title}</div>
          <div className="text-3xl font-bold mt-2"><PopNumber value={block.total.toLocaleString()} /></div>
        </div>
        {deltaPct !== null && (
          <div className={`text-xs font-medium ${
            deltaPct >= 5 ? 'text-green-600'
              : deltaPct <= -5 ? 'text-red-600'
              : 'text-gray-400'
          }`}>
            {deltaPct >= 0 ? '+' : ''}{deltaPct.toFixed(0)}% vs prior
          </div>
        )}
      </div>
      <div>
        <div className="flex items-end gap-0.5 h-16">
          {block.daily.map((d, i) => (
            <div key={i} className="flex-1 flex flex-col justify-end" title={`${d.date}: ${d.count}`}>
              <div
                className="bg-[#37352F] rounded-t opacity-80 hover:opacity-100 transition-all"
                style={{ height: `${(d.count / max) * 100}%`, minHeight: d.count > 0 ? '2px' : '0' }}
              />
            </div>
          ))}
        </div>
        <div className="flex justify-between text-[9px] text-gray-400 font-medium mt-1">
          <span>{block.daily[0] ? dayLabel(block.daily[0].date) : ''}</span>
          <span>{block.daily[block.daily.length - 1] ? dayLabel(block.daily[block.daily.length - 1].date) : ''}</span>
        </div>
      </div>
      <div className="text-xs text-gray-500 pt-2 border-t notion-border">
        Prior period: <strong className="text-[#37352F]">{block.prev.toLocaleString()}</strong>
      </div>
    </div>
  );
}

/** "2026-09-28" -> "Sep 28". A bare date string would otherwise be read as
 *  UTC midnight and show the previous day west of UTC. */
function dayLabel(date: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(date);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/** Resolves a preset (or custom from/to) into actual Date objects. */
function resolveRange(preset: RangePreset, customFrom: string, customTo: string): { fromDate: Date; toDate: Date; label: string } {
  const now = new Date();
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  switch (preset) {
    case 'today':
      return { fromDate: startOfToday, toDate: endOfToday, label: 'today' };
    case 'yesterday': {
      const start = new Date(startOfToday); start.setDate(start.getDate() - 1);
      const end = new Date(start); end.setHours(23, 59, 59, 999);
      return { fromDate: start, toDate: end, label: 'yesterday' };
    }
    case '7d': {
      const start = new Date(startOfToday); start.setDate(start.getDate() - 6);
      return { fromDate: start, toDate: endOfToday, label: 'the last 7 days' };
    }
    case '30d': {
      const start = new Date(startOfToday); start.setDate(start.getDate() - 29);
      return { fromDate: start, toDate: endOfToday, label: 'the last 30 days' };
    }
    case 'this_month': {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      return { fromDate: start, toDate: endOfToday, label: 'this month' };
    }
    case 'last_month': {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
      return { fromDate: start, toDate: end, label: 'last month' };
    }
    case 'custom': {
      const start = customFrom ? new Date(customFrom + 'T00:00:00') : (() => { const d = new Date(startOfToday); d.setDate(d.getDate() - 29); return d; })();
      const end = customTo ? new Date(customTo + 'T23:59:59') : endOfToday;
      return { fromDate: start, toDate: end, label: 'the selected range' };
    }
  }
}

// =====================================================================
// B2B CLIENTS (merchants)
// =====================================================================

function B2BTab({ readOnly }: { readOnly: boolean }) {
  const [rows, setRows] = useState<MerchantRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [stripeMrr, setStripeMrr] = useState<StripeMrr | null>(null);
  const [pill, setPill] = useState<'all' | 'new' | 'pending' | 'active' | 'blocked' | 'pro' | 'free' | 'stuck' | 'deleted'>('all');
  const [approvalMap, setApprovalMap] = useState<Record<string, string>>({});
  const [deletedCount, setDeletedCount] = useState(0);
  const [viewAsId, setViewAsId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const refreshDeletedCount = () => { listDeletedMerchants().then((r) => setDeletedCount(r.length)).catch(() => {}); };

  const load = async (s = '') => {
    setLoading(true);
    try { setRows(await listMerchants(s, 200)); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(''); fetchStripeMrr().then(setStripeMrr).catch(() => {}); listMerchantApprovals().then(setApprovalMap).catch(() => {}); refreshDeletedCount(); }, []);

  // What each shop really pays, from Stripe (first-50 price, promo codes, yearly plans).
  const paid = stripeMrr?.merchants ?? {};

  const NEW_MS = 7 * 24 * 60 * 60 * 1000;
  const isNew = (m: MerchantRow) => Date.now() - new Date(m.created_at).getTime() < NEW_MS;
  const counts = {
    all: rows.length,
    new: rows.filter(isNew).length,
    pending: rows.filter((m) => approvalMap[m.id] === 'pending').length,
    active: rows.filter((m) => m.status === 'active').length,
    blocked: rows.filter((m) => m.status === 'blocked').length,
    pro: rows.filter((m) => m.plan === 'pro').length,
    free: rows.filter((m) => m.plan === 'free').length,
    stuck: rows.filter(isStuckMerchant).length,
    deleted: deletedCount,
  };
  const shown = rows.filter((m) =>
    pill === 'new' ? isNew(m) :
    pill === 'pending' ? approvalMap[m.id] === 'pending' :
    pill === 'active' ? m.status === 'active' :
    pill === 'blocked' ? m.status === 'blocked' :
    pill === 'pro' ? m.plan === 'pro' :
    pill === 'free' ? m.plan === 'free' :
    pill === 'stuck' ? isStuckMerchant(m) : true,
  );

  const handleStatus = async (m: MerchantRow, target: MerchantStatus) => {
    const question = target === 'deleted'
      ? `Delete ${m.merchant_code} (${m.email})?\n\nTheir account is closed and their customers' cards are blocked. You can bring it back from "Recently deleted" for 30 days; after that it is erased for good.`
      : `Set ${m.merchant_code} (${m.email}) to "${target}"?`;
    if (!confirm(question)) return;
    setBusyId(m.id);
    try { await setMerchantStatus(m.id, target); await load(search); if (target === 'deleted') refreshDeletedCount(); }
    catch (e) { alert(e instanceof Error ? e.message : 'Failed'); }
    finally { setBusyId(null); }
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      const all = await listMerchants('', 10000);
      const csv = toCsv(
        ['Code', 'Business', 'Registered company', 'Email', 'Phone', 'Country', 'Plan', 'Comped', 'Status', 'Approval',
          'Active customers', 'Activity (7 days)', 'Joined', 'Last login', 'First stamp', 'MRR', 'Admin notes'],
        all.map((m) => [
          m.merchant_code, m.business_name, m.registered_company_name, m.email, m.phone, m.country, m.plan,
          m.is_comped ? 'yes' : 'no', m.status, approvalMap[m.id] ?? '', m.card_count, m.recent_activity_count,
          m.created_at?.slice(0, 10), m.last_login_at?.slice(0, 10) ?? '', m.first_stamp_at?.slice(0, 10) ?? '',
          paid[m.id]?.mrr_cents ? (paid[m.id].mrr_cents / 100).toFixed(2) : '', m.admin_notes,
        ]),
      );
      downloadCsv(`stampfix-merchants-${new Date().toISOString().slice(0, 10)}.csv`, csv);
    } catch (e) { alert(e instanceof Error ? e.message : 'Export failed'); }
    finally { setExporting(false); }
  };

  const handlePlanToggle = async (m: MerchantRow) => {
    const newPlan = m.plan === 'pro' ? 'free' : 'pro';
    if (!confirm(`Switch ${m.merchant_code} to ${newPlan.toUpperCase()}?`)) return;
    setBusyId(m.id);
    try { await setMerchantPlan(m.id, newPlan); await load(search); }
    catch (e) { alert(e instanceof Error ? e.message : 'Failed'); }
    finally { setBusyId(null); }
  };

  return (
    <div className="space-y-6">
      <header>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <h1 className="text-3xl font-serif-display font-semibold mb-1">B2B Clients</h1>
          {rows.length > 0 && (
            <div className="flex items-center gap-2 text-xs text-gray-500" data-newest-shops>
              <span>Newest shops</span>
              <AvatarGroup names={[...rows].sort((a, b) => b.created_at.localeCompare(a.created_at)).map((m) => m.business_name || m.merchant_code)} />
            </div>
          )}
        </div>
        <p className="text-gray-500 text-sm">All merchants. Click any row for full detail and admin notes.</p>
      </header>

      {stripeMrr && (
        <div className="bg-white border notion-border rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-gray-400 font-bold mb-0.5">Live MRR · from Stripe</div>
            <div className="text-2xl font-bold text-gray-900">
              {((stripeMrr.currency || 'cad').toUpperCase() === 'EUR' ? '€' : 'CA$')}{(stripeMrr.mrr_cents / 100).toFixed(2)}
              <span className="text-sm font-normal text-gray-400"> /mo</span>
            </div>
            <div className="text-[11px] text-gray-400 mt-0.5">Exact, from active Stripe subscriptions (excludes comped merchants).</div>
          </div>
          <div className="text-right">
            <div className="text-[11px] uppercase tracking-widest text-gray-400 font-bold mb-0.5">Active subs</div>
            <div className="text-2xl font-bold text-gray-900">{stripeMrr.active_subscriptions}</div>
          </div>
        </div>
      )}

      <form onSubmit={(e) => { e.preventDefault(); load(search.trim()); }} className="flex gap-2">
        <div className="flex-1 min-w-0 flex items-center bg-white border notion-border rounded-md px-3">
          <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
          <input
            type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="STF-0001, email, business name, or registered company..."
            className="flex-1 min-w-0 px-2 py-2 bg-transparent outline-none text-sm"
          />
        </div>
        <button type="submit" className="bg-[#37352F] text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-opacity-90">
          Search
        </button>
        <button type="button" onClick={() => void exportCsv()} disabled={exporting} title="Download all merchants as a spreadsheet (CSV)"
          className="inline-flex items-center gap-1.5 border notion-border bg-white px-3 py-2 rounded-md text-sm hover:bg-[#F7F7F5] disabled:opacity-50">
          {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} CSV
        </button>
      </form>

      <div className="flex flex-wrap gap-2 mb-4">
        {(([['all','All'],['new','New'],['pending','Pending approval'],['active','Active'],['blocked','Blocked'],['pro','Pro'],['free','Free'],['stuck','Stuck (no stamps yet)'],['deleted','Recently deleted']]) as const).map(([k,label]) => (
          <button key={k} onClick={() => setPill(k)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition ${pill===k ? 'bg-[#37352F] text-white border-[#37352F]' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}>
            {label}<span className={`text-[10px] px-1.5 py-0.5 rounded-full ${pill===k ? 'bg-white/25' : (k==='new' && counts.new>0 ? 'bg-red-100 text-red-700' : (k==='pending' || k==='stuck') && counts[k]>0 ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-500')}`}>{counts[k]}</span>
          </button>
        ))}
      </div>

      {pill === 'stuck' && !loading && shown.length > 0 && (
        <p className="text-xs text-gray-500 -mt-2">Active merchants who have never given a stamp. Worth a call or an email: most need a hand printing the QR poster or trying the first scan.</p>
      )}
      {pill === 'deleted' ? (
        <DeletedMerchantsList readOnly={readOnly} onRestored={() => { void load(search); refreshDeletedCount(); }} />
      ) : loading ? <Loader /> : shown.length === 0 ? <Empty msg="No merchants match this filter." /> : (
        <div className="bg-white border notion-border rounded-lg overflow-x-auto">
          <table className="w-full md:min-w-[1100px] text-sm">
            <thead className="bg-[#F7F7F5] text-xs uppercase tracking-wider text-gray-500">
              <tr>
                <th className="hidden md:table-cell px-3 py-2 text-left">Code</th>
                <th className="px-3 py-2 text-left">Business / contact</th>
                <th className="hidden md:table-cell px-2 py-2 text-left">Country</th>
                <th className="hidden md:table-cell px-2 py-2 text-left">Plan</th>
                <th className="hidden md:table-cell px-2 py-2 text-left">Status</th>
                <th className="hidden md:table-cell px-2 py-2 text-right">Customers</th>
                <th className="hidden md:table-cell px-2 py-2 text-right">MRR</th>
                <th className="hidden md:table-cell px-2 py-2 text-right">Total</th>
                <th className="hidden md:table-cell px-2 py-2 text-left">Joined on</th>
                <th className="hidden md:table-cell px-2 py-2 text-left">Last login</th>
                <th className="px-2 py-2 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((m) => {
                const isOpen = expandedId === m.id;
                return (
                  <Fragment key={m.id}>
                    <tr
                      onClick={() => setExpandedId(isOpen ? null : m.id)}
                      className="border-t notion-border hover:bg-[#FBFBFA] align-top cursor-pointer"
                    >
                      <td className="hidden md:table-cell px-3 py-3 font-mono text-xs whitespace-nowrap">{m.merchant_code}</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <div className="min-w-0">
                            <div className="md:hidden font-mono text-[10px] text-gray-400">{m.merchant_code}</div>
                            <div className="font-medium truncate max-w-[190px] md:max-w-[220px]">{m.business_name || '—'}</div>
                            <div className="text-xs text-gray-500 truncate max-w-[190px] md:max-w-[220px]">{m.email}</div>
                            {m.phone && <div className="text-xs text-gray-500 truncate max-w-[190px] md:max-w-[220px]">📞 {m.phone}</div>}
                            {m.registered_company_name && (
                              <div className="text-[10px] text-gray-400 truncate max-w-[220px]" title={m.registered_company_name}>
                                {m.registered_company_name}
                              </div>
                            )}
                          </div>
                          {(Date.now() - new Date(m.created_at).getTime()) < 7 * 24 * 60 * 60 * 1000 && <span className="text-[10px] font-bold uppercase bg-red-100 text-red-700 px-1.5 py-0.5 rounded">New</span>}
                          {m.is_platform_admin && <span className="text-[10px] font-bold uppercase bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded">Admin</span>}
                          {isStuckMerchant(m) && (
                            <span className="text-[10px] font-bold uppercase bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded" title="Has never given a stamp">
                              No stamps · {Math.max(0, Math.floor((Date.now() - new Date(m.created_at).getTime()) / 864e5))}d
                            </span>
                          )}
                          {m.admin_notes && <span title={m.admin_notes} className="text-[10px] text-gray-400">📝</span>}
                        </div>
                        {/* Phones: the columns hidden on small screens, in one line */}
                        <div className="md:hidden mt-1.5 flex items-center gap-1.5 flex-wrap text-[11px] text-gray-500">
                          <span className={`font-semibold px-1.5 py-0.5 rounded ${m.plan === 'pro' ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-600'}`}>{m.plan.toUpperCase()}</span>
                          {m.is_comped && <span className="font-semibold text-purple-700">COMPED</span>}
                          <StatusBadge status={m.status} />
                          <span>· {m.card_count} customer{m.card_count === 1 ? '' : 's'}</span>
                          <span>· {m.country ?? '—'}</span>
                          <span>· login {m.last_login_at ? relativeTime(new Date(m.last_login_at)) : 'never'}</span>
                        </div>
                      </td>
                      <td className="hidden md:table-cell px-2 py-3 text-gray-500 text-xs">{m.country ?? '—'}</td>
                      <td className="hidden md:table-cell px-2 py-3">
                        <span className={`text-[11px] font-semibold px-1.5 py-0.5 rounded ${
                          m.plan === 'pro' ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-600'
                        }`}>{m.plan.toUpperCase()}</span>
                        {m.is_comped && <div className="text-[10px] font-semibold text-purple-700 mt-1" title="Pro without a Stripe subscription">COMPED</div>}
                      </td>
                      <td className="hidden md:table-cell px-2 py-3"><StatusBadge status={m.status} /></td>
                      <td className="hidden md:table-cell px-2 py-3 text-right font-medium text-sm">{m.card_count}</td>
                      <td className="hidden md:table-cell px-2 py-3 text-right text-xs text-gray-600">{m.is_comped ? <span className="text-purple-700">Comped</span> : formatCents(paid[m.id]?.mrr_cents, paid[m.id]?.currency)}</td>
                      <td className="hidden md:table-cell px-2 py-3 text-right text-xs text-gray-600">{formatCents(paid[m.id]?.paid_cents, paid[m.id]?.currency)}</td>
                      <td className="hidden md:table-cell px-2 py-3 text-xs text-gray-500 whitespace-nowrap">{new Date(m.created_at).toLocaleDateString()}</td>
                      <td className="hidden md:table-cell px-2 py-3 text-xs text-gray-500 whitespace-nowrap">
                        {m.last_login_at ? relativeTime(new Date(m.last_login_at)) : 'Never'}
                      </td>
                      <td className="px-2 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                        <div className="grid grid-cols-2 md:inline-flex items-center gap-0.5">
                          {busyId === m.id ? <Loader2 className="w-4 h-4 animate-spin" /> : (
                            <>
                              <IconButton
                                title={m.plan === 'pro' ? 'Downgrade to Free' : 'Comp Pro'}
                                onClick={() => handlePlanToggle(m)}
                              >
                                {m.plan === 'pro' ? <ArrowDownCircle className="w-4 h-4 text-gray-500" /> : <ArrowUpCircle className="w-4 h-4 text-amber-600" />}
                              </IconButton>
                              {m.status !== 'frozen' && (
                                <IconButton title="Freeze (stop stamping)" onClick={() => handleStatus(m, 'frozen')}>
                                  <Snowflake className="w-4 h-4 text-blue-500" />
                                </IconButton>
                              )}
                              {m.status !== 'blocked' && (
                                <IconButton title="Block (account disabled)" onClick={() => handleStatus(m, 'blocked')}>
                                  <Ban className="w-4 h-4 text-red-500" />
                                </IconButton>
                              )}
                              {m.status !== 'active' && (
                                <IconButton title="Reactivate" onClick={() => handleStatus(m, 'active')}>
                                  <RotateCcw className="w-4 h-4 text-green-600" />
                                </IconButton>
                              )}
                              <IconButton title="Delete account" onClick={() => handleStatus(m, 'deleted')}>
                                <Trash2 className="w-4 h-4 text-red-600" />
                              </IconButton>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className="bg-[#F7F7F5]">
                        <td colSpan={11} className="px-3 md:px-4 py-4">
                          <MerchantDetailPanel merchant={m} stripe={paid[m.id]} onChanged={() => load(search)} onViewAs={() => setViewAsId(m.id)} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {viewAsId && <MerchantSnapshotModal merchantId={viewAsId} onClose={() => setViewAsId(null)} />}
    </div>
  );
}

/** What this shop sees. Off here: gone from its dashboard and its page. Nothing is deleted. */
function ShopFeatureSwitches({ merchantId }: { merchantId: string }) {
  const [state, setState] = useState<AdminShopFeatures | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => { getAdminShopFeatures(merchantId).then(setState).catch(() => setError("Couldn't load the switches.")); }, [merchantId]);
  const flip = async (key: ShopFeature, on: boolean) => {
    setBusy(key); setError('');
    try { const hidden = await setShopFeature(merchantId, key, on); setState((s) => s && { ...s, hidden }); }
    catch (e) { setError(e instanceof Error ? e.message : 'Save failed'); }
    finally { setBusy(null); }
  };
  // One tap for a shop that only wants the stamp card, and back.
  const all: ShopFeature[] = [...PAGE_FEATURES.map((f) => f.key), ...DASH_FEATURES.map((f) => f.key)];
  const preset = async (shown: ShopFeature[]) => {
    setBusy('preset'); setError('');
    try {
      let hidden = state!.hidden;
      for (const key of all) if (hidden.includes(key) === shown.includes(key)) hidden = await setShopFeature(merchantId, key, shown.includes(key));
      setState((s) => s && { ...s, hidden });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed');
      getAdminShopFeatures(merchantId).then(setState).catch(() => {});
    } finally { setBusy(null); }
  };
  const list = (title: string, items: FeatureInfo<ShopFeature>[], ownSwitch: boolean) => (
    <div className="min-w-0">
      <div className="text-sm font-semibold mb-1.5">{title}</div>
      <div className="border notion-border rounded-lg divide-y divide-[#EFEEEC]">
        {items.map((f) => {
          const on = !state!.hidden.includes(f.key);
          return (
            <div key={f.key} className="flex items-center gap-2.5 px-3 py-2" data-shop-feature={f.key} data-on={on ? '1' : '0'}>
              <f.icon className="w-4 h-4 shrink-0" style={{ color: on ? f.tint : '#9B9A97' }} />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium">{f.label}</div>
                {(!on || ownSwitch) && <div className="text-xs text-gray-500">{!on ? 'Hidden from this shop' : state!.shopOff.includes(f.key) ? 'Shop has it off' : 'Shop has it on'}</div>}
              </div>
              <Switch on={on} label={f.label} disabled={busy !== null} onChange={() => void flip(f.key, !on)} />
            </div>
          );
        })}
      </div>
    </div>
  );
  return (
    <div className="bg-white border notion-border rounded p-3 space-y-3 md:col-span-3" data-shop-features>
      <div>
        <div className="text-[10px] uppercase tracking-widest font-bold text-gray-400">What this shop sees</div>
        <p className="text-xs text-gray-500 mt-1">Switch off what they don't need and it disappears from their dashboard and their page. Nothing is deleted, and offers they already scheduled still go out.</p>
      </div>
      {state && (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" disabled={busy !== null} onClick={() => void preset(['card', 'numbers', 'offers'])} data-shop-only-card
            className="bg-[#37352F] text-white text-xs px-3 py-1.5 rounded hover:bg-opacity-90 disabled:opacity-40">Only the stamp card</button>
          <button type="button" disabled={busy !== null} onClick={() => void preset(all)} data-shop-everything
            className="border notion-border text-xs px-3 py-1.5 rounded hover:bg-gray-50 disabled:opacity-40">Show everything</button>
          {busy === 'preset' && <Loader2 className="w-4 h-4 animate-spin text-gray-400" />}
          <span className="text-xs text-gray-500">"Only the stamp card" keeps the card, Numbers and Send an offer.</span>
        </div>
      )}
      {error && <p className="text-xs text-red-600" role="alert">{error}</p>}
      {!state && !error && <Loader2 className="w-4 h-4 animate-spin text-gray-400" />}
      {state && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          {list('On their page', PAGE_FEATURES, true)}
          <div className="space-y-2">
            {list('In their dashboard', DASH_FEATURES, false)}
            <p className="text-xs text-gray-500">Always there: Give a stamp, Customers, Settings, Help.</p>
          </div>
        </div>
      )}
    </div>
  );
}

/** Expanded detail panel showing comprehensive info + editable admin notes. */
function MerchantDetailPanel({ merchant, stripe, onChanged, onViewAs }: { merchant: MerchantRow; stripe?: NonNullable<StripeMrr['merchants']>[string]; onChanged: () => void; onViewAs: () => void }) {
  const [notes, setNotes] = useState(merchant.admin_notes ?? '');
  const [approval, setApproval] = useState<'pending' | 'approved' | 'rejected' | null>(null);
  const [approvalBusy, setApprovalBusy] = useState(false);
  const [rejReason, setRejReason] = useState<string | null>(null);
  const [activity, setActivity] = useState<MerchantActivityRow[]>([]);
  useEffect(() => { getMerchantActivity(merchant.id).then(setActivity).catch(() => setActivity([])); }, [merchant.id]);
  useEffect(() => { getMerchantApproval(merchant.id).then(setApproval).catch(() => {}); getMerchantRejectionReason(merchant.id).then(setRejReason).catch(() => {}); }, [merchant.id]);
  const changeApproval = async (status: 'pending' | 'approved' | 'rejected') => {
    let reason = '';
    if (status === 'rejected') {
      const r = prompt('Reason for rejection (the merchant sees this in their notification):', rejReason ?? '');
      if (r === null) return;
      reason = r.trim();
    }
    setApprovalBusy(true);
    try {
      if (status === 'rejected') { await setRejectionReason(merchant.id, reason); setRejReason(reason); }
      await setMerchantApproval(merchant.id, status); setApproval(status); onChanged();
    }
    catch (e) { alert(e instanceof Error ? e.message : 'Failed to update approval'); }
    finally { setApprovalBusy(false); }
  };
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  const save = async () => {
    setSaving(true);
    try {
      await setMerchantNotes(merchant.id, notes.trim());
      setSavedAt(Date.now());
      onChanged();
      setTimeout(() => setSavedAt(null), 2000);
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Save failed');
    } finally { setSaving(false); }
  };

  const ob = merchant.onboarding_state ?? {};
  const steps: Array<[boolean, string]> = [
    [!!ob.wizard_dismissed, 'Finished the setup wizard'],
    [!!ob.poster_downloaded, 'Downloaded the QR poster'],
    [!!ob.test_signup_done, 'Tried the customer sign-up'],
    [!!ob.first_stamp_given || !!merchant.first_stamp_at, merchant.first_stamp_at ? `First stamp ${new Date(merchant.first_stamp_at).toLocaleDateString()}` : 'Gave a first stamp'],
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
      <div className="md:col-span-3 flex items-center justify-between gap-2 flex-wrap">
        <div className="text-gray-500">
          {isStuckMerchant(merchant) && <span className="text-amber-700 font-medium">No stamps yet — {steps.filter(([d]) => d).length} of 4 setup steps done. </span>}
        </div>
        <button onClick={onViewAs} className="inline-flex items-center gap-1.5 bg-white border notion-border px-3 py-1.5 rounded text-xs font-medium hover:bg-[#F7F7F5]">
          <Eye className="w-3.5 h-3.5" /> View as merchant
        </button>
      </div>
      {/* Identity */}
      <div className="bg-white border notion-border rounded p-3 space-y-1.5">
        <div className="text-[10px] uppercase tracking-widest font-bold text-gray-400">Identity</div>
        <DetailRow label="Code" value={<span className="font-mono">{merchant.merchant_code}</span>} />
        <DetailRow label="Business" value={merchant.business_name || '—'} />
        <DetailRow label="Registered" value={merchant.registered_company_name || <span className="text-gray-400 italic">Not set</span>} />
        <DetailRow label="Email" value={merchant.email} />
        <DetailRow label="Phone" value={merchant.phone || <span className="text-gray-400 italic">Not provided</span>} />
        <DetailRow label="Country" value={merchant.country ?? '—'} />
      </div>
      {/* Activity */}
      <div className="bg-white border notion-border rounded p-3 space-y-1.5">
        <div className="text-[10px] uppercase tracking-widest font-bold text-gray-400">Activity</div>
        <DetailRow label="Joined" value={new Date(merchant.created_at).toLocaleString()} />
        <DetailRow label="Active since" value={
          merchant.first_activity_at
            ? new Date(merchant.first_activity_at).toLocaleString()
            : <span className="text-gray-400 italic">No customer activity yet</span>
        } />
        <DetailRow label="Last login" value={
          merchant.last_login_at
            ? new Date(merchant.last_login_at).toLocaleString()
            : <span className="text-gray-400 italic">Never</span>
        } />
        <DetailRow label="Customers (active)" value={merchant.card_count.toString()} />
        <DetailRow label="Activity (7d)" value={merchant.recent_activity_count.toString()} />
      </div>
      {/* Account approval */}
      <div className="bg-white border notion-border rounded p-3 space-y-2 md:col-span-3">
        <div className="flex items-center justify-between">
          <div className="text-[10px] uppercase tracking-widest font-bold text-gray-400">Account approval</div>
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
            approval === 'approved' ? 'bg-green-100 text-green-700'
              : approval === 'rejected' ? 'bg-red-100 text-red-700'
              : 'bg-amber-100 text-amber-700'
          }`}>{approval ?? 'pending'}</span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={() => changeApproval('approved')} disabled={approvalBusy || approval === 'approved'}
            className="bg-green-600 text-white text-xs px-3 py-1.5 rounded hover:bg-green-700 disabled:opacity-40">Approve</button>
          <button onClick={() => changeApproval('rejected')} disabled={approvalBusy || approval === 'rejected'}
            className="bg-red-600 text-white text-xs px-3 py-1.5 rounded hover:bg-red-700 disabled:opacity-40">Reject</button>
          {approval && approval !== 'pending' && (
            <button onClick={() => changeApproval('pending')} disabled={approvalBusy}
              className="border notion-border text-xs px-3 py-1.5 rounded hover:bg-gray-50">Reset to pending</button>
          )}
          {approval === 'rejected' && rejReason && (
            <div className="w-full text-xs text-red-700 bg-red-50 border border-red-100 rounded px-2 py-1.5 mt-1">Rejection reason: {rejReason}</div>
          )}
        </div>
      </div>
      <ShopFeatureSwitches merchantId={merchant.id} />
      {/* Billing */}
      <div className="bg-white border notion-border rounded p-3 space-y-1.5">
        <div className="text-[10px] uppercase tracking-widest font-bold text-gray-400">Billing</div>
        <DetailRow label="Plan" value={
          <span className={`font-semibold ${merchant.plan === 'pro' ? 'text-amber-700' : 'text-gray-600'}`}>
            {merchant.plan.toUpperCase()}
          </span>
        } />
        <DetailRow label="Plan started" value={
          merchant.plan_started_at
            ? new Date(merchant.plan_started_at).toLocaleDateString()
            : <span className="text-gray-400 italic">—</span>
        } />
        <DetailRow label="MRR" value={formatCents(stripe?.mrr_cents, stripe?.currency)} />
        <DetailRow label="Total paid" value={formatCents(stripe?.paid_cents, stripe?.currency)} />
        <div className="pt-1 border-t notion-border text-[10px] text-gray-400 italic">
          From Stripe: what this shop pays now, and has paid so far minus refunds.
        </div>
      </div>
      {/* Admin notes */}
      <div className="bg-white border notion-border rounded p-3 space-y-2 md:col-span-3">
        <div className="flex items-center justify-between">
          <div className="text-[10px] uppercase tracking-widest font-bold text-gray-400">Admin notes (internal only)</div>
          <div className="flex items-center gap-2">
            {savedAt && <span className="text-[10px] text-green-600">✓ Saved</span>}
            <button
              onClick={save}
              disabled={saving}
              className="bg-[#37352F] text-white text-xs px-3 py-1 rounded hover:bg-opacity-90 disabled:opacity-50 flex items-center gap-1"
            >
              {saving && <Loader2 className="w-3 h-3 animate-spin" />}
              Save notes
            </button>
          </div>
        </div>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="Internal notes — only platform admins can see this. e.g. 'Called Tuesday, follow up Thursday' or 'Comp Pro for 3 months, ends June 1'"
          className="w-full bg-[#F7F7F5] border notion-border rounded px-2 py-2 text-xs resize-none focus:outline-none focus:ring-1 focus:ring-[#37352F]/20"
        />
      </div>
      {/* Getting started */}
      <div className="bg-white border notion-border rounded p-3 space-y-1.5">
        <div className="text-[10px] uppercase tracking-widest font-bold text-gray-400">Getting started</div>
        {steps.map(([done, label]) => (
          <div key={label} className={`flex items-center gap-2 ${done ? 'text-gray-800' : 'text-gray-400'}`}>
            <span className={`inline-block w-3.5 text-center ${done ? 'text-green-600' : ''}`}>{done ? '✓' : '–'}</span>{label}
          </div>
        ))}
      </div>
      {/* Changes admins made to this account */}
      <div className="bg-white border notion-border rounded p-3 md:col-span-2">
        <div className="text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">Admin history</div>
        <AdminAuditLog targetId={merchant.id} compact />
      </div>
      {/* Dashboard activity log */}
      <div className="bg-white border notion-border rounded p-3 md:col-span-3">
        <div className="text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-2">Dashboard activity</div>
        {activity.length === 0 ? (
          <div className="text-xs text-gray-400 italic">No dashboard activity recorded yet.</div>
        ) : (
          <ul className="space-y-1.5 max-h-64 overflow-y-auto">
            {activity.map((a) => (
              <li key={a.id} className="flex items-start justify-between gap-3 text-xs border-b notion-border pb-1.5 last:border-0">
                <span className="text-[#37352F]">{formatMerchantActivity(a)}</span>
                <span className="text-gray-400 whitespace-nowrap">{new Date(a.created_at).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function formatMerchantActivity(a: MerchantActivityRow): string {
  const d = (a.detail ?? {}) as Record<string, unknown>;
  switch (a.action) {
    case 'email_changed': return `Changed email: ${d.from ?? '?'} → ${d.to ?? '?'}`;
    case 'plan_changed': return `Plan changed: ${d.from ?? '?'} → ${d.to ?? '?'}`;
    case 'campaign_updated': return `Updated loyalty card${Array.isArray(d.changed) && (d.changed as unknown[]).length ? ' (' + (d.changed as string[]).join(', ') + ')' : ''}`;
    case 'staff_added': return `Added staff${d.name ? ': ' + String(d.name) : ''}`;
    case 'staff_removed': return `Removed staff${d.name ? ': ' + String(d.name) : ''}`;
    case 'login': return 'Logged in';
    case 'poster_downloaded': return `Downloaded a poster${(d.size || d.type) ? ' (' + String(d.size ?? d.type) + ')' : ''}`;
    default: return String(a.action).replace(/_/g, ' ');
  }
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-gray-500 whitespace-nowrap">{label}</span>
      <span className="text-gray-900 text-right truncate min-w-0">{value}</span>
    </div>
  );
}

/** Format cents in the currency Stripe charged. */
function formatCents(cents: number | null | undefined, currency = 'cad'): string {
  if (!cents) return '—';
  const amount = cents / 100;
  const shown = Number.isInteger(amount) ? amount.toFixed(0) : amount.toFixed(2);
  return currency === 'eur' ? `€${shown}` : `CA$${shown}`;
}

function B2B2CTab({ readOnly }: { readOnly: boolean }) {
  const [rows, setRows] = useState<CustomerRow[]>([]);
  const [merchants, setMerchants] = useState<MerchantRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [merchantFilter, setMerchantFilter] = useState<string>('');
  const [c2pill, setC2pill] = useState<'all' | 'new' | 'deletion'>('all');
  const [delBusy, setDelBusy] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', phone: '' });
  const [editBusy, setEditBusy] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const exportCsv = async () => {
    setExporting(true);
    try {
      const all = await listCustomers(undefined, merchantFilter || null, 10000);
      const csv = toCsv(
        ['Customer ID', 'Name', 'Email', 'Phone', 'Joined', 'Cards', 'Stamps', 'Rewards', 'Last stamp', 'Last stamp at',
          'Last login', 'Shops', 'In Apple Wallet', 'Deletion pending'],
        all.map((c) => [
          c.customer_code, c.customer_name, c.email, c.phone, c.active_since?.slice(0, 10), c.cards_in_wallet, c.total_stamps,
          c.total_rewards_redeemed, c.last_stamp_at?.slice(0, 10) ?? '', c.last_stamp_merchant ?? '', c.last_login_at?.slice(0, 10) ?? '',
          c.merchants_list, (c.cards_detail ?? []).some((d) => d.in_apple_wallet) ? 'yes' : 'no', c.any_deletion_pending ? 'yes' : 'no',
        ]),
      );
      const shop = merchantFilter ? `-${(merchants.find((m) => m.id === merchantFilter)?.merchant_code ?? 'shop').toLowerCase()}` : '';
      downloadCsv(`stampfix-customers${shop}-${new Date().toISOString().slice(0, 10)}.csv`, csv);
    } catch (e) { alert(e instanceof Error ? e.message : 'Export failed'); }
    finally { setExporting(false); }
  };

  const load = async () => {
    setLoading(true);
    try {
      setRows(await listCustomers(search.trim() || undefined, merchantFilter || null, 200));
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    listMerchants('', 500).then(setMerchants).catch(console.error);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const C2_NEW_MS = 7 * 24 * 60 * 60 * 1000;
  const c2isNew = (c: CustomerRow) => Date.now() - new Date(c.active_since).getTime() < C2_NEW_MS;
  const c2counts = {
    all: rows.length,
    new: rows.filter(c2isNew).length,
    deletion: rows.filter((c) => c.any_deletion_pending).length,
  };
  const c2shown = rows.filter((c) =>
    c2pill === 'new' ? c2isNew(c) :
    c2pill === 'deletion' ? c.any_deletion_pending : true,
  );
  const handleDeleteCustomer = async (id: string) => {
    if (!confirm('Delete this customer? All their cards will be scheduled for deletion with a 24-hour grace period — the same as a customer-initiated deletion.')) return;
    setDelBusy(id);
    try { await adminDeleteCustomer(id); await load(); }
    catch (e) { alert(e instanceof Error ? e.message : 'Failed to delete customer'); }
    finally { setDelBusy(null); }
  };
  const handleFreeze = async (id: string) => {
    if (!confirm('Freeze this customer? Their active cards will be blocked (no new stamps) until you unfreeze. They are NOT deleted.')) return;
    setDelBusy(id);
    try { await adminFreezeCustomer(id); await load(); }
    catch (e) { alert(e instanceof Error ? e.message : 'Failed to freeze customer'); }
    finally { setDelBusy(null); }
  };
  const handleUnfreeze = async (id: string) => {
    setDelBusy(id);
    try { await adminUnfreezeCustomer(id); await load(); }
    catch (e) { alert(e instanceof Error ? e.message : 'Failed to unfreeze customer'); }
    finally { setDelBusy(null); }
  };
  const handleResetCode = async (id: string) => {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    if (!confirm('Reset this customer\u2019s 6-digit recovery code? A new code will be generated for you to give them \u2014 it replaces their old one.')) return;
    setDelBusy(id);
    try {
      await setRecoveryCode(code, id);
      alert('New recovery code: ' + code + '\n\nGive this to the customer. They use it with their email to recover their card. Their old code no longer works.');
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Could not reset the code');
    } finally { setDelBusy(null); }
  };
  const startEdit = (c: CustomerRow) => { setEditingId(c.customer_id); setEditForm({ name: c.customer_name ?? '', email: c.email ?? '', phone: c.phone ?? '' }); };
  const saveEdit = async (id: string) => {
    setEditBusy(true);
    try { await adminEditCustomer(id, editForm.name.trim(), editForm.email.trim(), editForm.phone.trim()); setEditingId(null); await load(); }
    catch (e) { alert(e instanceof Error ? e.message : 'Failed to save profile'); }
    finally { setEditBusy(false); }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [merchantFilter]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-serif-display font-semibold mb-1">B2B2C Clients</h1>
        <p className="text-gray-500 text-sm">Customers across the platform. Click a row to see card-by-card detail.</p>
      </header>

      <div className="flex gap-2 flex-wrap">
        <form onSubmit={(e) => { e.preventDefault(); load(); }} className="w-full sm:w-auto sm:flex-1 flex gap-2 min-w-0">
          <div className="flex-1 min-w-0 flex items-center bg-white border notion-border rounded-md px-3">
            <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
            <input
              type="text" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="SF00001, email, or name..."
              className="flex-1 min-w-0 px-2 py-2 bg-transparent outline-none text-sm"
            />
          </div>
          <button type="submit" className="bg-[#37352F] text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-opacity-90">
            Search
          </button>
        </form>
        <button type="button" onClick={() => void exportCsv()} disabled={exporting}
          title={merchantFilter ? 'Download this shop’s customers as a spreadsheet (CSV)' : 'Download all customers as a spreadsheet (CSV)'}
          className="inline-flex items-center gap-1.5 border notion-border bg-white px-3 py-2 rounded-md text-sm hover:bg-[#F7F7F5] disabled:opacity-50">
          {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} CSV
        </button>
        <select
          value={merchantFilter} onChange={(e) => setMerchantFilter(e.target.value)}
          className="flex-1 sm:flex-none min-w-0 bg-white border notion-border rounded-md px-3 py-2 text-sm"
        >
          <option value="">All merchants</option>
          {merchants.map((m) => (
            <option key={m.id} value={m.id}>{m.merchant_code} · {m.business_name}</option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {(([['all','All'],['new','New'],['deletion','Deletion pending']]) as const).map(([k,label]) => (
          <button key={k} onClick={() => setC2pill(k)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition ${c2pill===k ? 'bg-[#37352F] text-white border-[#37352F]' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}>
            {label}<span className={`text-[10px] px-1.5 py-0.5 rounded-full ${c2pill===k ? 'bg-white/25' : (k==='new' && c2counts.new>0 ? 'bg-red-100 text-red-700' : k==='deletion' && c2counts.deletion>0 ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-500')}`}>{c2counts[k]}</span>
          </button>
        ))}
      </div>

      {loading ? <Loader /> : c2shown.length === 0 ? <Empty msg="No customers match this filter." /> : (
        <div className="bg-white border notion-border rounded-lg overflow-x-auto">
          <table className="w-full md:min-w-[1100px] text-sm">
            <thead className="bg-[#F7F7F5] text-xs uppercase tracking-wider text-gray-500">
              <tr>
                <th className="hidden md:table-cell px-3 py-2 text-left">ID</th>
                <th className="px-3 py-2 text-left">Name</th>
                <th className="hidden md:table-cell px-3 py-2 text-left">Email</th>
                <th className="hidden md:table-cell px-2 py-2 text-left">Joined on</th>
                <th className="hidden md:table-cell px-2 py-2 text-right">Cards</th>
                <th className="hidden md:table-cell px-3 py-2 text-left">Current campaigns</th>
                <th className="hidden md:table-cell px-2 py-2 text-right">Stamps</th>
                <th className="hidden md:table-cell px-2 py-2 text-right">Rewards</th>
                <th className="hidden md:table-cell px-2 py-2 text-left">Last stamp</th>
                <th className="hidden md:table-cell px-2 py-2 text-left">Last login</th>
              </tr>
            </thead>
            <tbody>
              {c2shown.map((c) => {
                const isOpen = expandedId === c.customer_id;
                return (
                  <Fragment key={c.customer_id}>
                    <tr
                      onClick={() => setExpandedId(isOpen ? null : c.customer_id)}
                      className="border-t notion-border hover:bg-[#FBFBFA] align-top cursor-pointer"
                    >
                      <td className="hidden md:table-cell px-3 py-3 font-mono text-xs whitespace-nowrap">
                        {c.customer_code}
                        {c.any_deletion_pending && (
                          <span className="ml-1 inline-block w-1.5 h-1.5 bg-red-500 rounded-full align-middle" title="Deletion pending on at least one card" />
                        )}
                      </td>
                      <td className="px-3 py-3 font-medium text-sm">
                        <div className="md:hidden font-mono text-[10px] font-normal text-gray-400">
                          {c.customer_code}
                          {c.any_deletion_pending && <span className="ml-1.5 text-amber-700">· deletion pending</span>}
                        </div>
                        {c.customer_name || '—'}
                        {/* Phones: the columns hidden on small screens */}
                        <div className="md:hidden font-normal text-xs text-gray-600 break-all">
                          {c.email || '—'}
                          {c.phone && <div className="text-gray-400">📞 {c.phone}</div>}
                        </div>
                        <div className="md:hidden mt-1 font-normal text-[11px] text-gray-500">
                          {c.cards_in_wallet} card{c.cards_in_wallet === 1 ? '' : 's'} · {c.total_stamps} stamp{c.total_stamps === 1 ? '' : 's'} · {c.total_rewards_redeemed} reward{c.total_rewards_redeemed === 1 ? '' : 's'}
                          {' · '}last stamp {c.last_stamp_at ? relativeTime(new Date(c.last_stamp_at)) : 'never'}
                        </div>
                      </td>
                      <td className="hidden md:table-cell px-3 py-3 text-xs text-gray-600">
                        {c.email || '—'}
                        {c.phone && <div className="text-gray-400">📞 {c.phone}</div>}
                      </td>
                      <td className="hidden md:table-cell px-2 py-3 text-xs text-gray-500 whitespace-nowrap">
                        {new Date(c.active_since).toLocaleDateString()}
                      </td>
                      <td className="hidden md:table-cell px-2 py-3 text-right font-medium text-sm">{c.cards_in_wallet}</td>
                      <td className="hidden md:table-cell px-3 py-3 text-xs text-gray-600">
                        {(c.cards_detail ?? []).slice(0, 2).map((d, i) => (
                          <div key={i} className="truncate max-w-[220px]" title={`${d.merchant_name}: ${d.current_offer} (${d.current_stamps}/${d.max_stamps ?? '?'})`}>
                            <span className="font-medium">{d.merchant_name}:</span>{' '}
                            <span className="text-gray-500">{d.current_stamps}/{d.max_stamps ?? '?'}</span>
                          </div>
                        ))}
                        {(c.cards_detail ?? []).length > 2 && (
                          <div className="text-[10px] text-gray-400">+ {(c.cards_detail ?? []).length - 2} more</div>
                        )}
                      </td>
                      <td className="hidden md:table-cell px-2 py-3 text-right text-gray-500 text-sm">{c.total_stamps}</td>
                      <td className="hidden md:table-cell px-2 py-3 text-right text-gray-500 text-sm">{c.total_rewards_redeemed}</td>
                      <td className="hidden md:table-cell px-2 py-3 text-xs text-gray-500 whitespace-nowrap">
                        {c.last_stamp_at ? (
                          <div>
                            <div>{relativeTime(new Date(c.last_stamp_at))}</div>
                            {c.last_stamp_merchant && <div className="text-[10px] text-gray-400 truncate max-w-[140px]">at {c.last_stamp_merchant}</div>}
                          </div>
                        ) : '—'}
                      </td>
                      <td className="hidden md:table-cell px-2 py-3 text-xs text-gray-500 whitespace-nowrap">
                        {c.last_login_at ? relativeTime(new Date(c.last_login_at)) : 'Never'}
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className="bg-[#F7F7F5]">
                        <td colSpan={10} className="px-3 md:px-4 py-4">
                          <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
                            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Card-by-card detail</div>
                            {!readOnly && (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <button onClick={() => startEdit(c)} disabled={delBusy === c.customer_id}
                                  className="inline-flex items-center gap-1 text-xs text-gray-700 border border-gray-200 px-2.5 py-1 rounded hover:bg-gray-50 disabled:opacity-40">
                                  <Pencil className="w-3.5 h-3.5" /> Edit
                                </button>
                                <button onClick={() => handleFreeze(c.customer_id)} disabled={delBusy === c.customer_id}
                                  className="inline-flex items-center gap-1 text-xs text-amber-700 border border-amber-200 px-2.5 py-1 rounded hover:bg-amber-50 disabled:opacity-40">
                                  <Snowflake className="w-3.5 h-3.5" /> Freeze
                                </button>
                                <button onClick={() => handleUnfreeze(c.customer_id)} disabled={delBusy === c.customer_id}
                                  className="inline-flex items-center gap-1 text-xs text-green-700 border border-green-200 px-2.5 py-1 rounded hover:bg-green-50 disabled:opacity-40">
                                  <RotateCcw className="w-3.5 h-3.5" /> Unfreeze
                                </button>
                                <button onClick={() => handleResetCode(c.customer_id)} disabled={delBusy === c.customer_id}
                                  className="inline-flex items-center gap-1 text-xs text-gray-600 border notion-border px-2.5 py-1 rounded hover:bg-[#F7F7F5] disabled:opacity-40">
                                  <KeyRound className="w-3.5 h-3.5" /> Reset code
                                </button>
                                <button onClick={() => handleDeleteCustomer(c.customer_id)} disabled={delBusy === c.customer_id}
                                  className="inline-flex items-center gap-1 text-xs text-red-600 border border-red-200 px-2.5 py-1 rounded hover:bg-red-50 disabled:opacity-40">
                                  <Trash2 className="w-3.5 h-3.5" /> {delBusy === c.customer_id ? '…' : 'Delete'}
                                </button>
                              </div>
                            )}
                          </div>
                          {editingId === c.customer_id && (
                            <div className="mb-3 p-3 border notion-border rounded bg-[#FAFAF9] space-y-2">
                              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Edit profile</div>
                              <input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} placeholder="Name" className="w-full bg-white border notion-border rounded px-2 py-1.5 text-sm" />
                              <input value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} placeholder="Email" className="w-full bg-white border notion-border rounded px-2 py-1.5 text-sm" />
                              <input value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} placeholder="Phone" className="w-full bg-white border notion-border rounded px-2 py-1.5 text-sm" />
                              <div className="flex gap-2">
                                <button onClick={() => saveEdit(c.customer_id)} disabled={editBusy} className="text-xs bg-[#37352F] text-white px-3 py-1.5 rounded disabled:opacity-40">{editBusy ? 'Saving…' : 'Save'}</button>
                                <button onClick={() => setEditingId(null)} className="text-xs border notion-border px-3 py-1.5 rounded">Cancel</button>
                              </div>
                            </div>
                          )}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {(c.cards_detail ?? []).map((d) => (
                              <div key={d.card_id} className="bg-white border notion-border rounded p-3 text-xs space-y-1">
                                <div className="flex items-center justify-between">
                                  <span className="font-semibold">{d.merchant_name}</span>
                                  {d.deletion_pending && <span className="bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded text-[10px] uppercase">Pending deletion</span>}
                                </div>
                                <div className="text-gray-700">{d.current_offer}</div>
                                {d.campaign_offer && d.campaign_offer !== d.current_offer && (
                                  <div className="text-[10px] text-amber-600 italic" title="Merchant changed the offer since this customer joined. Auto-migrates on next reward redemption.">
                                    Shop&rsquo;s current offer: &ldquo;{d.campaign_offer}&rdquo;
                                  </div>
                                )}
                                <div className="flex items-center gap-2 pt-1">
                                  <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                    <div className="h-full bg-[#37352F]" style={{ width: `${d.max_stamps ? (d.current_stamps / d.max_stamps) * 100 : 0}%` }} />
                                  </div>
                                  <span className="text-gray-500 whitespace-nowrap">{d.current_stamps}/{d.max_stamps ?? '?'}</span>
                                </div>
                                <div className="text-[10px] text-gray-400 pt-1">
                                  {(() => { const jd = d.joined_at ? new Date(d.joined_at) : null; const ok = jd && !Number.isNaN(jd.getTime()); const r = d.rewards_redeemed ?? 0; return `${ok ? `Joined ${jd!.toLocaleDateString()} · ` : ''}${r} reward${r === 1 ? '' : 's'} redeemed`; })()}
                                </div>
                              </div>
                            ))}
                          </div>
                          <div className="text-xs font-semibold text-gray-500 mt-4 mb-2 uppercase tracking-wider">Recent activity</div>
                          <CustomerActivityLog customerId={c.customer_id} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}


function relativeTime(d: Date): string {
  const secs = Math.floor((Date.now() - d.getTime()) / 1000);
  if (secs < 60) return 'just now';
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString();
}

// =====================================================================
// REPORTS (both B2B and B2B2C share the same component)
// =====================================================================

function ReportsTab({ source, title, subtitle }: { source: 'merchant' | 'customer'; title: string; subtitle: string }) {
  const [rows, setRows] = useState<TicketRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('open');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setRows(await listTickets(source, (statusFilter || null) as 'open' | 'in_progress' | 'resolved' | 'dismissed' | null, 200));
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, source]);

  const handleUpdate = async (id: string, newStatus: 'open' | 'in_progress' | 'resolved' | 'dismissed') => {
    try { await setTicketStatus(id, newStatus); await load(); }
    catch (e) { alert(e instanceof Error ? e.message : 'Failed'); }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-serif-display font-semibold mb-1">{title}</h1>
        <p className="text-gray-500 text-sm">{subtitle}</p>
      </header>

      <div className="flex flex-wrap gap-2">
        {(['open', 'in_progress', 'resolved', 'dismissed', ''] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`text-xs px-3 py-1.5 rounded-md border transition ${
              statusFilter === s ? 'bg-[#37352F] text-white border-[#37352F]' : 'bg-white notion-border hover:bg-[#F7F7F5]'
            }`}
          >
            {s === '' ? 'All' : s.replace('_', ' ')}
          </button>
        ))}
      </div>

      {loading ? <Loader /> : rows.length === 0 ? <Empty msg="No reports in this category." /> : (
        <div className="space-y-2">
          {rows.map((t) => {
            const expanded = expandedId === t.id;
            return (
              <div key={t.id} className="bg-white border notion-border rounded-lg overflow-hidden">
                <button
                  onClick={() => setExpandedId(expanded ? null : t.id)}
                  className="w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-[#FBFBFA] transition"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <TicketStatusBadge status={t.status} />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">{t.category}</span>
                      <span className="font-medium text-sm">{t.subject}</span>
                    </div>
                    <div className="text-xs text-gray-500 flex items-center gap-2 flex-wrap">
                      {source === 'merchant' ? (
                        <>
                          <span className="font-mono">{t.merchant_code ?? '—'}</span>
                          <span>·</span>
                          <span>{t.merchant_email}</span>
                        </>
                      ) : (
                        <>
                          <span>{t.customer_name ?? 'Anonymous'}</span>
                          <span>·</span>
                          <span>{t.customer_email}</span>
                          {t.related_business_name && (<><span>·</span><span>about {t.related_business_name}</span></>)}
                        </>
                      )}
                      <span>·</span>
                      <span>{new Date(t.created_at).toLocaleString()}</span>
                    </div>
                  </div>
                  <ChevronRight className={`w-4 h-4 text-gray-400 transition-transform mt-1 ${expanded ? 'rotate-90' : ''}`} />
                </button>
                {expanded && (
                  <div className="border-t notion-border px-4 py-3 space-y-3 bg-[#FBFBFA]">
                    <div className="text-sm whitespace-pre-wrap">{t.body}</div>
                    {t.admin_notes && (
                      <div className="text-xs bg-amber-50 border border-amber-100 p-2 rounded">
                        <strong>Admin notes:</strong> {t.admin_notes}
                      </div>
                    )}
                    <div className="flex gap-2 flex-wrap pt-1">
                      {t.status !== 'in_progress' && (
                        <button onClick={() => handleUpdate(t.id, 'in_progress')} className="text-xs px-2 py-1 rounded border notion-border hover:bg-white">
                          Mark in progress
                        </button>
                      )}
                      {t.status !== 'resolved' && (
                        <button onClick={() => handleUpdate(t.id, 'resolved')} className="text-xs px-2 py-1 rounded border border-green-200 bg-green-50 text-green-700 hover:bg-green-100 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Resolve
                        </button>
                      )}
                      {t.status !== 'dismissed' && (
                        <button onClick={() => handleUpdate(t.id, 'dismissed')} className="text-xs px-2 py-1 rounded border notion-border hover:bg-white text-gray-500">
                          Dismiss
                        </button>
                      )}
                      {t.status !== 'open' && (
                        <button onClick={() => handleUpdate(t.id, 'open')} className="text-xs px-2 py-1 rounded border notion-border hover:bg-white">
                          Reopen
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// =====================================================================
// CONTACT INQUIRIES
// =====================================================================

function ContactTab() {
  const [rows, setRows] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('new');

  const load = async () => {
    setLoading(true);
    try { setRows(await listContactMessages(statusFilter || null, 200)); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [statusFilter]);

  const handleStatus = async (id: string, newStatus: 'new' | 'replied' | 'archived') => {
    try { await setContactMessageStatus(id, newStatus); await load(); }
    catch (e) { alert(e instanceof Error ? e.message : 'Failed'); }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-serif-display font-semibold mb-1">Contact Inquiries</h1>
        <p className="text-gray-500 text-sm">Messages submitted via the public contact form on stampfix.app.</p>
      </header>

      <div className="flex flex-wrap gap-2">
        {(['new', 'replied', 'archived', ''] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`text-xs px-3 py-1.5 rounded-md border transition ${
              statusFilter === s ? 'bg-[#37352F] text-white border-[#37352F]' : 'bg-white notion-border hover:bg-[#F7F7F5]'
            }`}
          >
            {s === '' ? 'All' : s}
          </button>
        ))}
      </div>

      {loading ? <Loader /> : rows.length === 0 ? <Empty msg="No inquiries here." /> : (
        <div className="space-y-3">
          {rows.map((m) => (
            <div key={m.id} className="bg-white border notion-border rounded-lg p-4 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="font-semibold">{m.name}</span>
                    <span className="text-xs text-gray-500">{m.email}</span>
                    {m.business_name && <span className="text-xs text-gray-500">· {m.business_name}</span>}
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
                      {m.inquiry_type.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="text-xs text-gray-400">{new Date(m.created_at).toLocaleString()}</div>
                </div>
                <ContactStatusBadge status={m.status} />
              </div>
              <div className="text-sm whitespace-pre-wrap pt-1">{m.message}</div>
              <div className="flex gap-2 pt-2 border-t notion-border flex-wrap">
                <a
                  href={`mailto:${m.email}?subject=Re: Your inquiry to Stampfix`}
                  className="text-xs px-2 py-1 rounded border notion-border hover:bg-[#F7F7F5] inline-flex items-center gap-1"
                >
                  <Mail className="w-3 h-3" /> Reply via email
                </a>
                {m.status !== 'replied' && (
                  <button onClick={() => handleStatus(m.id, 'replied')} className="text-xs px-2 py-1 rounded border border-green-200 bg-green-50 text-green-700 hover:bg-green-100">
                    Mark replied
                  </button>
                )}
                {m.status !== 'archived' && (
                  <button onClick={() => handleStatus(m.id, 'archived')} className="text-xs px-2 py-1 rounded border notion-border hover:bg-white text-gray-500">
                    Archive
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// =====================================================================
// Reusable
// =====================================================================

function IconButton({ onClick, title, children }: { onClick: () => void; title: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} title={title} className="p-1.5 hover:bg-[#F7F7F5] rounded transition">
      {children}
    </button>
  );
}

function StatusBadge({ status }: { status: MerchantStatus }) {
  const map: Record<MerchantStatus, string> = {
    active: 'bg-green-100 text-green-700',
    frozen: 'bg-blue-100 text-blue-700',
    blocked: 'bg-red-100 text-red-700',
    deleted: 'bg-gray-200 text-gray-600',
  };
  return <span className={`text-[11px] font-semibold px-1.5 py-0.5 rounded ${map[status]}`}>{status.toUpperCase()}</span>;
}

function TicketStatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    open: 'bg-amber-100 text-amber-700',
    in_progress: 'bg-blue-100 text-blue-700',
    resolved: 'bg-green-100 text-green-700',
    dismissed: 'bg-gray-200 text-gray-600',
  };
  return <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${map[status] ?? ''}`}>{status.replace('_', ' ').toUpperCase()}</span>;
}

function ContactStatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    new: 'bg-amber-100 text-amber-700',
    replied: 'bg-green-100 text-green-700',
    archived: 'bg-gray-200 text-gray-600',
  };
  return <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded whitespace-nowrap ${map[status] ?? ''}`}>{status.toUpperCase()}</span>;
}

function Loader() {
  return <TableSkeleton />;
}

function Empty({ msg }: { msg: string }) {
  return <div className="text-sm text-gray-500 bg-white border notion-border rounded-lg p-8 text-center">{msg}</div>;
}

function FullPageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
    </div>
  );
}

function NotLoggedIn() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white px-4">
      <div className="max-w-sm text-center space-y-4">
        <Shield className="w-12 h-12 text-gray-300 mx-auto" />
        <h1 className="text-2xl font-serif-display font-semibold">Sign in required</h1>
        <p className="text-sm text-gray-500">The admin panel is only accessible to authorized platform admins.</p>
        <a href="/" className="inline-block bg-[#37352F] text-white px-4 py-2 rounded-md text-sm font-medium">Go to main site</a>
      </div>
    </div>
  );
}

function NotAuthorized({ email }: { email: string | null }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-white px-4">
      <div className="max-w-sm text-center space-y-4">
        <Shield className="w-12 h-12 text-red-300 mx-auto" />
        <h1 className="text-2xl font-serif-display font-semibold">Not authorized</h1>
        <p className="text-sm text-gray-500">You're signed in as <strong className="text-[#37352F]">{email}</strong> but this account isn't a platform admin.</p>
        <a href="/" className="inline-block bg-[#37352F] text-white px-4 py-2 rounded-md text-sm font-medium">Back to main site</a>
      </div>
    </div>
  );
}

// ============================================================
// Logs — read-only monitoring across activity, wallet errors,
// signups and scheduled-job runs. All data comes from existing
// tables via admin RPCs (see stampfix_admin_logs.sql).
// ============================================================
type LogSub = 'ACTIVITY' | 'WALLET' | 'SIGNUPS' | 'JOBS' | 'ADMIN' | 'DIGEST';

const ACTIVITY_TYPES = ['', 'STAMP', 'REDEEM', 'JOIN', 'BLOCK', 'UNBLOCK'] as const;

function typeBadge(type: string): string {
  switch (type) {
    case 'STAMP': return 'bg-green-50 text-green-700 border-green-200';
    case 'REDEEM': return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'JOIN': return 'bg-purple-50 text-purple-700 border-purple-200';
    case 'BLOCK': return 'bg-red-50 text-red-700 border-red-200';
    default: return 'bg-gray-50 text-gray-600 border-gray-200';
  }
}

function fmtTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString();
}

function LogsTab({ readOnly }: { readOnly: boolean }) {
  const [sub, setSub] = useState<LogSub>('ACTIVITY');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [refreshTick, setRefreshTick] = useState(0);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [activity, setActivity] = useState<ActivityLogRow[]>([]);
  const [walletErrors, setWalletErrors] = useState<WalletErrorRow[]>([]);
  const [signups, setSignups] = useState<SignupRow[]>([]);
  const [jobs, setJobs] = useState<JobRunRow[]>([]);

  useEffect(() => {
    let cancelled = false;
    // The admin log and the digest settings load themselves.
    if (sub === 'ADMIN' || sub === 'DIGEST') { setLoading(false); setErr(null); return; }
    (async () => {
      setLoading(true);
      setErr(null);
      try {
        if (sub === 'ACTIVITY') { const d = await fetchActivityLog(200, typeFilter || null); if (!cancelled) setActivity(d); }
        else if (sub === 'WALLET') { const d = await fetchWalletErrors(150); if (!cancelled) setWalletErrors(d); }
        else if (sub === 'SIGNUPS') { const d = await fetchRecentSignups(150); if (!cancelled) setSignups(d); }
        else { const d = await fetchJobRuns(80); if (!cancelled) setJobs(d); }
      } catch (e) {
        if (!cancelled) setErr(e instanceof Error ? e.message : 'Failed to load');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [sub, typeFilter, refreshTick]);

  const SUBS: [LogSub, string][] = [
    ['ACTIVITY', 'Activity'],
    ['WALLET', 'Wallet errors'],
    ['SIGNUPS', 'New signups'],
    ['JOBS', 'System jobs'],
    ['ADMIN', 'Admin actions'],
    ['DIGEST', 'Email digest'],
  ];

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-1">
        <h1 className="text-2xl font-serif-display font-semibold">Logs</h1>
        <button
          onClick={() => setRefreshTick((t) => t + 1)}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#37352F] border notion-border rounded-md px-3 py-1.5 transition"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>
      <p className="text-sm text-gray-500 mb-5">Everything worth watching, in one place.</p>

      {/* sub-tabs */}
      <div className="flex flex-wrap gap-1.5 mb-4 border-b notion-border">
        {SUBS.map(([id, label]) => (
          <button
            key={id}
            onClick={() => setSub(id)}
            className={`px-3 py-2 text-sm rounded-t-md -mb-px border-b-2 transition ${
              sub === id ? 'border-[#37352F] text-[#37352F] font-medium' : 'border-transparent text-gray-500 hover:text-[#37352F]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* activity type filter */}
      {sub === 'ACTIVITY' && (
        <div className="flex flex-wrap gap-1.5 mb-4">
          {ACTIVITY_TYPES.map((t) => (
            <button
              key={t || 'ALL'}
              onClick={() => setTypeFilter(t)}
              className={`text-xs px-2.5 py-1 rounded-full border transition ${
                typeFilter === t ? 'bg-[#37352F] text-white border-[#37352F]' : 'bg-white text-gray-600 notion-border hover:border-[#37352F]'
              }`}
            >
              {t || 'All'}
            </button>
          ))}
        </div>
      )}

      {err && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-md px-4 py-3 mb-4">{err}</div>
      )}

      {sub === 'ADMIN' ? (
        <AdminAuditLog key={refreshTick} />
      ) : sub === 'DIGEST' ? (
        <DigestSettingsPanel key={refreshTick} readOnly={readOnly} />
      ) : loading ? (
        <div className="flex items-center gap-2 text-gray-400 text-sm py-10 justify-center">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading…
        </div>
      ) : (
        <div className="border notion-border rounded-lg overflow-x-auto">
          {sub === 'ACTIVITY' && (
            <table className="w-full text-sm">
              <thead className="bg-[#F7F7F5] text-gray-500 text-left text-xs uppercase tracking-wider">
                <tr><th className="px-3 py-2">Time</th><th className="px-3 py-2">Type</th><th className="px-3 py-2">Customer</th><th className="px-3 py-2">Business</th><th className="px-3 py-2">Source</th></tr>
              </thead>
              <tbody className="divide-y notion-border">
                {activity.length === 0 && <tr><td colSpan={5} className="px-3 py-8 text-center text-gray-400">No activity yet.</td></tr>}
                {activity.map((r, i) => (
                  <tr key={i} className="hover:bg-[#FBFBFA]">
                    <td className="px-3 py-2 whitespace-nowrap text-gray-500">{fmtTime(r.created_at)}</td>
                    <td className="px-3 py-2"><span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${typeBadge(r.type)}`}>{r.type}</span></td>
                    <td className="px-3 py-2">{r.customer_name ?? '—'}</td>
                    <td className="px-3 py-2 text-gray-600">{r.business_name ?? '—'}</td>
                    <td className="px-3 py-2 text-gray-400">{r.source ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {sub === 'WALLET' && (
            <table className="w-full text-sm">
              <thead className="bg-[#F7F7F5] text-gray-500 text-left text-xs uppercase tracking-wider">
                <tr><th className="px-3 py-2">Time</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Detail</th></tr>
              </thead>
              <tbody className="divide-y notion-border">
                {walletErrors.length === 0 && <tr><td colSpan={3} className="px-3 py-8 text-center text-gray-400">No wallet/edge errors in the recent window. 🎉</td></tr>}
                {walletErrors.map((r, i) => (
                  <tr key={i} className="hover:bg-[#FBFBFA]">
                    <td className="px-3 py-2 whitespace-nowrap text-gray-500">{fmtTime(r.created)}</td>
                    <td className="px-3 py-2"><span className="text-[11px] font-medium px-2 py-0.5 rounded-full border bg-red-50 text-red-700 border-red-200">{r.status_code ?? 'ERR'}</span></td>
                    <td className="px-3 py-2 font-mono text-xs text-gray-600 break-all">{r.detail ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {sub === 'SIGNUPS' && (
            <table className="w-full text-sm">
              <thead className="bg-[#F7F7F5] text-gray-500 text-left text-xs uppercase tracking-wider">
                <tr><th className="px-3 py-2">Joined</th><th className="px-3 py-2">Business</th><th className="px-3 py-2">Email</th><th className="px-3 py-2">Plan</th></tr>
              </thead>
              <tbody className="divide-y notion-border">
                {signups.length === 0 && <tr><td colSpan={4} className="px-3 py-8 text-center text-gray-400">No signups yet.</td></tr>}
                {signups.map((r, i) => (
                  <tr key={i} className="hover:bg-[#FBFBFA]">
                    <td className="px-3 py-2 whitespace-nowrap text-gray-500">{fmtTime(r.created_at)}</td>
                    <td className="px-3 py-2">{r.business_name ?? '—'}</td>
                    <td className="px-3 py-2 text-gray-600">{r.email ?? '—'}</td>
                    <td className="px-3 py-2"><span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${r.plan === 'pro' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-gray-50 text-gray-600 border-gray-200'}`}>{r.plan}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {sub === 'JOBS' && (
            <table className="w-full text-sm">
              <thead className="bg-[#F7F7F5] text-gray-500 text-left text-xs uppercase tracking-wider">
                <tr><th className="px-3 py-2">Time</th><th className="px-3 py-2">Job</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Result</th></tr>
              </thead>
              <tbody className="divide-y notion-border">
                {jobs.length === 0 && <tr><td colSpan={4} className="px-3 py-8 text-center text-gray-400">No job runs yet (or pg_cron not enabled).</td></tr>}
                {jobs.map((r, i) => (
                  <tr key={i} className="hover:bg-[#FBFBFA]">
                    <td className="px-3 py-2 whitespace-nowrap text-gray-500">{fmtTime(r.start_time)}</td>
                    <td className="px-3 py-2 font-mono text-xs">{r.jobname ?? '—'}</td>
                    <td className="px-3 py-2"><span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${r.status === 'succeeded' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>{r.status ?? '—'}</span></td>
                    <td className="px-3 py-2 text-gray-500 text-xs break-all">{r.return_message ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

// =====================================================================
// FUNNEL — where merchants (B2B) and customers (B2B2C) drop off
// =====================================================================

function FunnelTab() {
  const [view, setView] = useState<'b2b' | 'b2b2c'>('b2b');
  const [merchants, setMerchants] = useState<MerchantRow[] | null>(null);
  const [customers, setCustomers] = useState<CustomerRow[] | null>(null);
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  useEffect(() => {
    listMerchants(undefined, 1000).then(setMerchants).catch(() => setMerchants([]));
    listCustomers(undefined, undefined, 1000).then(setCustomers).catch(() => setCustomers([]));
  }, []);

  const loading = merchants === null || customers === null;
  const now = Date.now();
  const D30 = 30 * 864e5;
  const mAll = (merchants ?? []).filter((x) => x.status !== 'deleted');
  const cAll = customers ?? [];

  const b2b = [
    { label: 'Signed up', hint: 'Created a merchant account', n: mAll.length },
    { label: 'Activated', hint: 'Logged in at least once', n: mAll.filter((x) => x.last_login_at).length },
    { label: 'Upgraded to Pro', hint: 'On a paid plan', n: mAll.filter((x) => x.plan === 'pro').length },
  ];
  const b2b2c = [
    { label: 'Joined', hint: 'Customer record created', n: cAll.length },
    { label: 'Added to Wallet', hint: 'Has a card installed in Apple Wallet (Google isn\u2019t tracked)', n: cAll.filter((x) => (x.cards_detail ?? []).some((d) => d.in_apple_wallet)).length },
    { label: 'Earned a stamp', hint: 'Collected at least one stamp', n: cAll.filter((x) => x.last_stamp_at).length },
    { label: 'Active (30d)', hint: 'Stamped in the last 30 days', n: cAll.filter((x) => x.last_stamp_at && now - new Date(x.last_stamp_at).getTime() < D30).length },
  ];

  const stages = view === 'b2b' ? b2b : b2b2c;
  const top = stages[0]?.n || 0;
  const COLORS = ['#1132F5', '#510AF5', '#EA33B6', '#EA3323', '#F0A479'];

  let lastW = 100;
  const rows = stages.map((s, i) => {
    const pct = top ? (s.n / top) * 100 : 0;
    let w = 34 + (pct / 100) * 66;
    w = Math.min(w, lastW);
    lastW = w;
    const prev = i > 0 ? stages[i - 1].n : s.n;
    const stepPct = prev ? Math.min(100, (s.n / prev) * 100) : 100;
    return { ...s, pct, w, stepPct, dropped: Math.max(0, prev - s.n) };
  });

  return (
    <div>
      <h1 className="text-3xl font-serif-display font-semibold mb-1">Funnel</h1>
      <p className="text-gray-500 text-sm mb-6">Where people move forward, and where they drop off. Click any stage for detail.</p>

      <div className="inline-flex rounded-lg border notion-border overflow-hidden mb-8">
        {(['b2b', 'b2b2c'] as const).map((v) => (
          <button key={v} onClick={() => { setView(v); setOpenIdx(null); }}
            className={`px-4 py-2 text-sm font-medium transition ${view === v ? 'bg-[#37352F] text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>
            {v === 'b2b' ? 'B2B \u00b7 Merchants' : 'B2B2C \u00b7 Customers'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-gray-400 text-sm"><Loader2 className="w-4 h-4 animate-spin" /> Loading&hellip;</div>
      ) : top === 0 ? (
        <div className="text-gray-400 text-sm">No data yet.</div>
      ) : (
        <div className="max-w-2xl">
          <div className="text-[11px] text-gray-400 mb-4">Website visits and registration clicks aren&rsquo;t tracked server-side, so this funnel starts at account creation.</div>
          {rows.map((r, i) => {
            const isOpen = openIdx === i;
            return (
              <div key={i}>
                {i > 0 && (
                  <div className="text-center text-[11px] py-1.5 text-gray-400">
                    {r.stepPct.toFixed(0)}% continued
                    {r.dropped > 0 && <span className="text-red-400"> &middot; {r.dropped.toLocaleString()} dropped off</span>}
                  </div>
                )}
                <button onClick={() => setOpenIdx(isOpen ? null : i)} className="block mx-auto text-left" style={{ width: `${r.w}%` }}>
                  <div className="rounded-xl px-5 py-4 text-white shadow-sm flex items-center justify-between transition hover:brightness-110" style={{ background: COLORS[i % COLORS.length] }}>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm truncate">{r.label}</div>
                      <div className="text-[11px] text-white/70 truncate">{r.hint}</div>
                    </div>
                    <div className="text-right pl-3">
                      <div className="text-2xl font-bold tabular-nums leading-none">{r.n.toLocaleString()}</div>
                      <div className="text-[11px] text-white/70">{r.pct.toFixed(0)}% of top</div>
                    </div>
                  </div>
                </button>
                {isOpen && (
                  <div className="mx-auto mt-1.5 mb-1 rounded-lg bg-[#F7F7F5] border notion-border p-4" style={{ width: `${r.w}%` }}>
                    <div className="grid grid-cols-3 gap-2 text-center text-sm">
                      <div><div className="text-[11px] text-gray-400">Reached</div><div className="font-bold tabular-nums">{r.n.toLocaleString()}</div></div>
                      <div><div className="text-[11px] text-gray-400">From previous</div><div className="font-bold tabular-nums">{i === 0 ? '100%' : `${r.stepPct.toFixed(0)}%`}</div></div>
                      <div><div className="text-[11px] text-gray-400">Dropped here</div><div className="font-bold tabular-nums text-red-500">{i === 0 ? '\u2014' : r.dropped.toLocaleString()}</div></div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
