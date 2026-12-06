/**
 * Which website design is live. 'new' is the bold brand site in src/site; 'classic' is the
 * previous site (LandingPage, MarketingLayout, LegalPage), kept untouched so we can switch back.
 * To go back to the classic site, change this to 'classic' and redeploy.
 */
export const SITE_DESIGN: 'new' | 'classic' = 'new';
export const NEW_SITE = SITE_DESIGN === 'new';
