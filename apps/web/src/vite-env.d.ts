/// <reference types="vite/client" />

declare module 'virtual:mailwoman-admin-manual' {
  export type ManualNode = string | {
    tag: string;
    attrs?: Readonly<Record<string, string>>;
    children?: readonly ManualNode[];
  };
  export const adminManualPages: readonly {
    slug: string;
    title: string;
    section: string;
    headings: readonly string[];
  }[];
  export function loadAdminManualPage(slug: string): Promise<readonly ManualNode[]>;
}
