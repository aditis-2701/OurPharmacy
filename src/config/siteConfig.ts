export const SITE_CONFIG = {
  /** True for demonstration deployments; set VITE_DEMO_MODE=false for paying client stores. */
  isDemoMode: (import.meta.env.VITE_DEMO_MODE as string | undefined) !== 'false',
  /** Default display brand name before the store owner saves a custom name to Firestore. */
  defaultStoreName: (import.meta.env.VITE_STORE_NAME as string | undefined)?.trim() || 'OurPharma',
  /** Optional custom domain configured for QR standee generation. */
  defaultDomain: (import.meta.env.VITE_STORE_DOMAIN as string | undefined)?.trim() || '',
  /** Default pharmacy mode until updated in the admin dashboard. */
  defaultPharmacyType:
    import.meta.env.VITE_PHARMACY_TYPE === 'hospital' ? ('hospital' as const) : ('retail' as const),
  /** Primary approved color tokens matching the OurPharma design system. */
  colors: {
    primary: '#114B38',
    primaryDeep: '#0B3527',
    fresh: '#8DBD42',
    cream: '#FDF2E4',
    orange: '#F8BC4A',
    coral: '#F38A70',
    white: '#FFFFFF',
  },
} as const;
