import type { ReactNode } from 'react';
import { NEW_SITE } from './siteDesign';
import './site.css';

/** Sign up, sign in and the "check your email" screens in the new brand. Classic site: unchanged. */
export function SignupFrame({ children }: { children: ReactNode }) {
  if (!NEW_SITE) return <>{children}</>;
  return <div className="sf sf-signup">{children}</div>;
}
