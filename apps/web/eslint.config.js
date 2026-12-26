import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import solid from 'eslint-plugin-solid/configs/typescript';

// `mw/no-global-fetch` — every request the web client makes goes through
// `apiFetch` (`src/api/http.ts`), which is what puts the CSRF token on a write. A
// direct `fetch` sends none, and a server running `MW_CSRF_STRICT=true` (the
// `deploy.sh` default) answers such a write 403.
//
// Reports every reference to the global `fetch`: a call, an alias
// (`const f = fetch`), a default (`fetcher = fetch`). Not reported: a local
// binding that shadows it, a property named `fetch`, and `typeof fetch`, which
// asks whether the global exists and sends nothing. `window.fetch`,
// `globalThis.fetch` and `self.fetch` are covered by `no-restricted-properties`
// beside it.
const noGlobalFetch = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      direct:
        'Call apiFetch from src/api/http.ts instead of fetch: a direct fetch sends no X-CSRF-Token, and the server refuses the write when MW_CSRF_STRICT is on.',
    },
  },
  create(context) {
    return {
      'Program:exit'(program) {
        const globalScope = context.sourceCode.getScope(program);
        const declared = globalScope.set.get('fetch')?.references ?? [];
        const seen = new Set();
        for (const ref of [...globalScope.through, ...declared]) {
          const id = ref.identifier;
          if (id.name !== 'fetch' || seen.has(id)) continue;
          seen.add(id);
          const parent = id.parent;
          if (parent?.type === 'UnaryExpression' && parent.operator === 'typeof') continue;
          if (parent?.type === 'TSTypeQuery') continue;
          context.report({ node: id, messageId: 'direct' });
        }
      },
    };
  },
};

const FETCH_PROPERTY_MESSAGE = 'Call apiFetch from src/api/http.ts instead: it adds the CSRF token to a write.';

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      // Other generated bundles, Vite's dependency cache and local benchmark output.
      'dist-shell/**',
      '.vite/**',
      '.orchestration/**',
      'node_modules/**',
      // `e2e/**` is NOT ignored (t24-e13). The Playwright specs gate the product,
      // so leaving them the one unlinted, untypechecked TypeScript in the repo
      // meant the gates themselves had no gate. They are hand-authored source and
      // are cheap to keep clean — bringing them in cost one real fix and two stale
      // `eslint-disable` directives. `tsconfig.json` includes them for the same
      // reason; see the note there for what the typecheck surfaced.
      'coverage/**',
      // Generated Playwright live-E2E output (gitignored; left on disk after a
      // local run). Minified trace bundles — never hand-authored, not shipped.
      'playwright-report/**',
      'test-results/**',
      // Vendored third-party build artifact (self-hosted pdf.js worker, e8).
      'public/pdf.worker.mjs',
      // Unmodified, checksum-verified official PDF.js viewer/codec artifacts.
      // The hand-authored bridge remains linted.
      'public/pdfjs/build/**',
      'public/pdfjs/web/**',
      // Generated wasm-pack bundle (mw-crypto → src/wasm, built by
      // scripts/build-wasm.*; committed but not hand-authored, plan §3 e8).
      'src/wasm/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    ...solid,
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        project: './tsconfig.json',
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    // One caller of `fetch` in the web client (see `noGlobalFetch` above). Outside
    // the rule: `src/api/http.ts` itself, the service-worker code under `src/sw`
    // (it runs where there is no `document.cookie`), and tests, which stub `fetch`.
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/api/http.ts', 'src/api/workerHttp.ts', 'src/sw/**', 'src/**/*.{test,spec}.{ts,tsx}', 'src/test/**'],
    plugins: { mw: { rules: { 'no-global-fetch': noGlobalFetch } } },
    rules: {
      'mw/no-global-fetch': 'error',
      'no-restricted-properties': [
        'error',
        { object: 'window', property: 'fetch', message: FETCH_PROPERTY_MESSAGE },
        { object: 'globalThis', property: 'fetch', message: FETCH_PROPERTY_MESSAGE },
        { object: 'self', property: 'fetch', message: FETCH_PROPERTY_MESSAGE },
      ],
    },
  },
  {
    // t132: UUIDs come from `src/platform/uuid.ts` — `uuidv7()` for ids and keys,
    // `randomUuid()` (version 4) for secrets and values that leave the client.
    // `no-restricted-syntax` rather than `no-restricted-properties`: that rule is
    // configured by the fetch block above, and a second block would replace its
    // options. The selector covers `crypto.randomUUID`, `globalThis.crypto.randomUUID`,
    // `crypto?.randomUUID` and an aliased `c.randomUUID`.
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/platform/uuid.ts', 'src/**/*.{test,spec}.{ts,tsx}', 'src/test/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "MemberExpression[property.name='randomUUID']",
          message: 'Use uuidv7() from src/platform/uuid.ts for ids and keys, or randomUuid() there for secrets and values that leave the client.',
        },
      ],
    },
  },
  {
    files: ['**/*.{test,spec}.{ts,tsx}', 'src/test/**'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },
  {
    // Node build scripts (not shipped) — allow node globals.
    files: ['scripts/**/*.mjs'],
    languageOptions: {
      globals: {
        console: 'readonly',
        process: 'readonly',
        URL: 'readonly',
        Buffer: 'readonly',
        structuredClone: 'readonly',
      },
    },
  },
  {
    // Service Worker (public/sw.js, e5) runs in the ServiceWorkerGlobalScope.
    files: ['public/**/*.js'],
    languageOptions: {
      globals: {
        self: 'readonly',
        caches: 'readonly',
        clients: 'readonly',
        fetch: 'readonly',
        Request: 'readonly',
        Response: 'readonly',
        URL: 'readonly',
        AbortController: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
      },
    },
  },
  {
    // Hand-authored PDF.js bridge modules (public/pdfjs/*.mjs) run in the
    // viewer page; the vendored build/ and web/ trees are ignored above.
    files: ['public/pdfjs/*.mjs'],
    languageOptions: {
      globals: {
        // URL is not listed: bootstrap.mjs declares it in its own
        // `/* global */` comment, which would then be a redeclaration.
        Worker: 'readonly',
        atob: 'readonly',
        btoa: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
      },
    },
  },
  {
    files: ['public/pdfjs/polyfills.mjs'],
    languageOptions: { globals: { URL: 'readonly' } },
  },
);
