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
  landingLabel: '2.5D Tour' | 'Interactive Demo';
}

export const LINK_MODE: LinkMode = 'draft';

export const KOPAI_CONSULTING_URL = 'https://kopai.netlify.app/';

export const UNIFIED_STUDIO_URLS: Record<LinkMode, string> = {
  draft: 'https://6b1a27b0871d485aca453b95--mikedominic-showcase-26.netlify.app/',
  prod: 'https://mikedominic-showcase-26.netlify.app/',
};

export const FLAGSHIP_LINKS: Record<FlagshipSlug, FlagshipLinkEntry> = {
  resolvegraph: {
    app: {
      draft: 'https://6b1a2d200188a3a29a194f90--resolvegraph-flagship-26.netlify.app/',
      prod: 'https://resolvegraph-flagship-26.netlify.app/',
    },
    landing: {
      draft: 'https://6b1a2d35fae94ea7c519463e--resolvegraph-landing-26.netlify.app/',
      prod: 'https://resolvegraph-landing-26.netlify.app/',
    },
    landingLabel: 'Interactive Demo',
  },
  onboardbridge: {
    app: {
      draft: 'https://6b1a2ae9f625ce50dcfa0100--onboardbridge-flagship-26.netlify.app/',
      prod: 'https://onboardbridge-flagship-26.netlify.app/',
    },
    landing: {
      draft: 'https://6b1a2d3dd636376a4ec5528a--onboardbridge-landing-26.netlify.app/',
      prod: 'https://onboardbridge-landing-26.netlify.app/',
    },
    landingLabel: 'Interactive Demo',
  },
  aegisjit: {
    app: {
      draft: 'https://6b1a2db5797af46b59f9fc36--aegisjit-flagship-26.netlify.app/',
      prod: 'https://aegisjit-flagship-26.netlify.app/',
    },
    landing: {
      draft: 'https://6b1a2d440bf08aa556f9fb7a--aegisjit-landing-26.netlify.app/',
      prod: 'https://aegisjit-landing-26.netlify.app/',
    },
    landingLabel: 'Interactive Demo',
  },
  guardflow: {
    app: {
      draft: 'https://6b1a2ccba7774f35b414ba77--guardflow-ops-preview.netlify.app/',
      prod: 'https://guardflow-ops-preview.netlify.app/',
    },
    landing: {
      draft: 'https://6b1a2cb561ddef4e9214b47c--guardflow-landing-26.netlify.app/',
      prod: 'https://guardflow-landing-26.netlify.app/',
    },
    landingLabel: '2.5D Tour',
  },
  vendorauditai: {
    app: {
      draft: 'https://6b1a2d2889823d66217e4f6b--vendorauditai-flagship-26.netlify.app/',
      prod: 'https://vendorauditai-flagship-26.netlify.app/',
    },
    landing: {
      draft: 'https://6b1a2cbdba03f4c7d178082b--vendorauditai-landing-26.netlify.app/',
      prod: 'https://vendorauditai-landing-26.netlify.app/',
    },
    landingLabel: 'Interactive Demo',
  },
  gatewaypulse: {
    app: {
      draft: 'https://6b1a2e9a20871651c28592ef--gatewaypulse-eval-observatory.netlify.app/',
      prod: 'https://gatewaypulse-eval-observatory.netlify.app/',
    },
    landing: {
      draft: 'https://6b1a2d4c55f6a6d2e8db3374--gatewaypulse-landing-26.netlify.app/',
      prod: 'https://gatewaypulse-landing-26.netlify.app/',
    },
    landingLabel: 'Interactive Demo',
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
  ) as Record<FlagshipSlug, { app: string; landing: string; landingLabel: '2.5D Tour' | 'Interactive Demo' }>;
  return {
    mode,
    unifiedStudio: UNIFIED_STUDIO_URLS[mode],
    kopaiConsulting: KOPAI_CONSULTING_URL,
    flagships,
  };
}
