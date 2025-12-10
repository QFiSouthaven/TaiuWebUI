// Manually define ImportMetaEnv since vite/client reference is unavailable
interface ImportMetaEnv {
  readonly API_KEY: string;
  readonly VITE_GEMINI_API_KEY: string;
  [key: string]: string | undefined;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

// Fix "Cannot redeclare block-scoped variable 'process'"
// We assume 'process' is already declared (e.g. by @types/node) and augment the namespace.
declare namespace NodeJS {
  interface ProcessEnv {
    API_KEY: string;
    VITE_GEMINI_API_KEY?: string;
    [key: string]: string | undefined;
  }
}
