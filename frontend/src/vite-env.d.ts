/// <reference types="vite/client" />

declare const __BUILD_TIME__: string;

interface Window {
  __STARTUPS_PROMISE__?: Promise<unknown>;
}
