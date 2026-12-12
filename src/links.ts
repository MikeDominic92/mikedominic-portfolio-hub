// Flagship app, bespoke landing, unified studio, and consulting URLs.
// Flip LINK_MODE from 'draft' to 'prod' before merging to main for canonical production domains.

export type LinkMode = 'draft' | 'prod';

export type FlagshipSlug =
  | 'resolvegraph'
  | 'onboardbridge'
  | 'aegisjit'
  | 'guardflow'
  | 'vendorauditai'
  | 'gatewaypulse';

export interface FlagshipLinkEntry {
  app: Record<LinkMode, string>;
  landing: Record<LinkMode, string>;
  landingLabel: '2.5D Tour' | 'Interactive Demo' | 'Live Console';
}

export const LINK_MODE: LinkMode = 'prod';

export const KOPAI_CONSULTING_URL = 'https://kopai.netlify.app/';

export const UNIFIED_STUDIO_URLS: Record<LinkMode, string> = {
  draft: 'https://6b1a27b0871d485aca453b95--mikedominic-showcase-26.netlify.app/',
  prod: 'https://mikedominic-showcase-26.netlify.app/',
};

export const FLAGSHIP_LINKS: Record<FlagshipSlug, FlagshipLinkEntry> = {
  resolvegraph: {
    app: {
      draft: 'https://6b1db8efd186f0591c157f71--resolvegraph-flagship-26.netlify.app/',
      prod: 'https://resolvegraph-flagship-26.netlify.app/',
    },
    landing: {
      draft: 'https://6b1db8efd186f0591c157f71--resolvegraph-flagship-26.netlify.app/console',
      prod: 'https://resolvegraph-flagship-26.netlify.app/console',
    },
    landingLabel: 'Live Console',
  },
  onboardbridge: {
    app: {
      draft: 'https://6b1dbfbce1d47d6edfb79dbd--onboardbridge-flagship-26.netlify.app/',
      prod: 'https://onboardbridge-flagship-26.netlify.app/',
    },
    landing: {
      draft: 'https://6b1dbfbce1d47d6edfb79dbd--onboardbridge-flagship-26.netlify.app/console',
      prod: 'https://onboardbridge-flagship-26.netlify.app/console',
    },
    landingLabel: 'Live Console',
  },
  aegisjit: {
    app: {
      draft: 'https://6b1dbbf8cbd216f54e14d912--aegisjit-flagship-26.netlify.app/',
      prod: 'https://aegisjit-flagship-26.netlify.app/',
    },
    landing: {
      draft: 'https://6b1dbbf8cbd216f54e14d912--aegisjit-flagship-26.netlify.app/console',
      prod: 'https://aegisjit-flagship-26.netlify.app/console',
    },
    landingLabel: 'Live Console',
  },
  guardflow: {
    app: {
      draft: 'https://6b1dba2daa368515f7e6fde8--guardflow-flagship-26.netlify.app/',
      prod: 'https://guardflow-flagship-26.netlify.app/',
    },
    landing: {
      draft: 'https://6b1dba2daa368515f7e6fde8--guardflow-flagship-26.netlify.app/console',
      prod: 'https://guardflow-flagship-26.netlify.app/console',
    },
    landingLabel: 'Live Console',
  },
  vendorauditai: {
    app: {
      draft: 'https://6b1db45ccebb95d5d76992f3--vendorauditai-flagship-26.netlify.app/',
      prod: 'https://vendorauditai-flagship-26.netlify.app/',
    },
    landing: {
      draft: 'https://6b1db45ccebb95d5d76992f3--vendorauditai-flagship-26.netlify.app/console',
      prod: 'https://vendorauditai-flagship-26.netlify.app/console',
    },
    landingLabel: 'Live Console',
  },
  gatewaypulse: {
    app: {
      draft: 'https://6b1dc03343b0cfeb3240e7ae--gatewaypulse-eval-observatory.netlify.app/',
      prod: 'https://gatewaypulse-eval-observatory.netlify.app/',
    },
    landing: {
      draft: 'https://6b1dc03343b0cfeb3240e7ae--gatewaypulse-eval-observatory.netlify.app/console',
      prod: 'https://gatewaypulse-eval-observatory.netlify.app/console',
    },
    landingLabel: 'Live Console',
  },
};

export function resolveLinkMode(override?: string): LinkMode {
  return override === 'prod' || override === 'draft' ? override : LINK_MODE;
}

export function resolveLinks(mode: LinkMode = LINK_MODE) {
  const flagships = Object.fromEntries(
    (Object.keys(FLAGSHIP_LINKS) as FlagshipSlug[]).map((slug) => [
      slug,
      {
        app: FLAGSHIP_LINKS[slug].app[mode],
        landing: FLAGSHIP_LINKS[slug].landing[mode],
        landingLabel: FLAGSHIP_LINKS[slug].landingLabel,
      },
    ]),
  ) as Record<FlagshipSlug, { app: string; landing: string; landingLabel: '2.5D Tour' | 'Interactive Demo' | 'Live Console' }>;
  return {
    mode,
    unifiedStudio: UNIFIED_STUDIO_URLS[mode],
    kopaiConsulting: KOPAI_CONSULTING_URL,
    flagships,
  };
}
