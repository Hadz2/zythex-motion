import { LIVE_SITE_SNAPSHOT, type Reward } from './rewards';

/** Official promotional information — editable in the studio, never invented. */
export type PromotionInfo = {
  /** 'draft' until the live reward configuration and official terms match the ad. */
  status: 'draft' | 'approved';
  officialRules: string;
  eligibility: string;
  entryMethod: string;
  prizeDisclosure: string;
  restrictions: string;
};

export const DEFAULT_PROMOTION: PromotionInfo = {
  status: 'draft',
  officialRules: '',
  eligibility: '',
  entryMethod: '',
  prizeDisclosure: '',
  restrictions: '',
};

export type ValidationIssue = { level: 'warning' | 'error'; message: string };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9$%+]/g, '');

/** Checks the ad's promotional claims against its own data and the live-site snapshot. */
export function validateLaunchPromotion(p: { rewards: Reward[]; claimsBogoGuaranteed: boolean; promotion: PromotionInfo; termsText: string }): ValidationIssue[] {
  const out: ValidationIssue[] = [];
  if (p.claimsBogoGuaranteed) {
    p.rewards.forEach((r, i) => {
      if (!r.includesBogo) out.push({ level: 'error', message: `Reward ${i + 1} ("${r.title}") does not include BOGO, but the ad claims every case includes BOGO.` });
    });
  }
  p.rewards.forEach((r, i) => {
    const live = LIVE_SITE_SNAPSHOT.rewards[i];
    if (!live) out.push({ level: 'warning', message: `Reward ${i + 1} ("${r.title}") has no counterpart on the live site.` });
    else if (norm(live.title) !== norm(r.title))
      out.push({ level: 'warning', message: `Reward ${i + 1} differs from the live website: ad shows "${r.title}", live site (${LIVE_SITE_SNAPSHOT.capturedOn}) shows "${live.title}".` });
  });
  if (p.claimsBogoGuaranteed && LIVE_SITE_SNAPSHOT.rewards.some((r) => !r.includesBogo))
    out.push({ level: 'warning', message: 'On the live website not every reward includes BOGO. Update the live configuration before publishing a "BOGO guaranteed" ad.' });
  if (!p.promotion.officialRules.trim()) out.push({ level: 'warning', message: 'Official rules are empty.' });
  if (!p.promotion.prizeDisclosure.trim()) out.push({ level: 'warning', message: 'Prize disclosure is empty.' });
  if (!p.termsText.trim()) out.push({ level: 'warning', message: 'The on-screen terms area is empty.' });
  if (p.promotion.status !== 'approved') out.push({ level: 'warning', message: 'Promotion is in DRAFT mode — do not publish until the live configuration and official terms match.' });
  return out;
}
