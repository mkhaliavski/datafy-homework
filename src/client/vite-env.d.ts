interface ViteTypeOptions {
  strictImportMetaEnv: unknown;
}

interface ImportMetaEnv {
  /** The API's origin, when it is not the page's own. Written into the page at build time. */
  readonly VITE_API_URL?: string;
}
