interface ImportMetaEnv {
  readonly VITE_USE_MOCK?: string
  readonly VITE_API_BASE_URL?: string
  /** The one Pro price, exactly as it should read, e.g. "$29 a year". Unset: Pro shows as not on sale. */
  readonly VITE_PRO_PRICE?: string
  /** Where the Pro button goes (a Stripe Payment Link, a pre-order form). Unset: no button. */
  readonly VITE_PRO_CHECKOUT_URL?: string
  /** "true" locks the paid features behind Pro. Leave unset until the free/paid split and the unlock are decided. */
  readonly VITE_PRO_GATING?: string
  readonly DEV: boolean
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
