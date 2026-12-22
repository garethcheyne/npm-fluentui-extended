import { defineConfig, type Options } from 'tsup';

// Every peerDependency must be external. Anything omitted here is inlined into the
// bundle, so consumers ship it twice - once from their own install and once from
// ours - and end up with two copies of the same Fluent components at runtime.
const external = [
  'react',
  'react-dom',
  '@fluentui/react-components',
  '@fluentui/react-icons',
  '@fluentui/react-datepicker-compat',
  '@fluentui/react-calendar-compat',
  '@tanstack/react-table',
  '@tanstack/react-virtual',
  '@dnd-kit/core',
  '@dnd-kit/sortable',
  '@dnd-kit/utilities',
];

const shared: Options = {
  external,
  sourcemap: true,
  treeshake: true,
  esbuildOptions(options) {
    // Use classic JSX transform for React 16 compatibility
    options.jsx = 'transform';
    options.jsxFactory = 'React.createElement';
    options.jsxFragment = 'React.Fragment';
  },
};

export default defineConfig([
  // ESM: one file per component, with shared code in chunks. Together with
  // "sideEffects": false in package.json, a consumer's bundler drops every
  // component it does not import. A single-file build cannot be trimmed: Griffel
  // creates styles when the module loads, so a bundler keeps all of it.
  {
    ...shared,
    entry: ['src/index.ts', 'src/address-lookup.ts', 'src/components/*/index.ts'],
    format: ['esm'],
    splitting: true,
    clean: true,
    dts: { entry: { index: 'src/index.ts', 'address-lookup': 'src/address-lookup.ts' } },
  },
  // CommonJS: one self-contained file per public entry, as before. address-lookup
  // never pulls in the root bundle's other peers - see src/address-lookup.ts
  {
    ...shared,
    entry: { index: 'src/index.ts', 'address-lookup': 'src/address-lookup.ts' },
    format: ['cjs'],
    splitting: false,
    clean: false,
    // index.d.ts / address-lookup.d.ts, which "types" and "require" point at
    dts: true,
  },
]);
