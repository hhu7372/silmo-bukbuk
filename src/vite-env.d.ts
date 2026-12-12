/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 공개된 가이드 글이 있으면 '1' (vite.config.ts 에서 주입) */
  readonly VITE_HAS_GUIDES: string;
  /** 소개 페이지가 공개되어 있으면 '1' */
  readonly VITE_HAS_ABOUT: string;
  /** 공개된 가이드 목록 JSON: [{ slug, title }] */
  readonly VITE_GUIDE_LIST: string;
}
