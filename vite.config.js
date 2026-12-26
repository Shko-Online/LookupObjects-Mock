import { defineConfig } from 'vite';

// React is inside of the package, so that it doesn't meet the React of the control
export default defineConfig({
    define: { 'process.env.NODE_ENV': '"production"' },
    build: {
        target: 'es2020',
        outDir: 'lib',
        copyPublicDir: false,
        license: { fileName: 'third-party-licenses.md' },
        lib: { entry: 'src/index.tsx', formats: ['es', 'cjs'], fileName: 'index' },
        rolldownOptions: { output: { exports: 'named' } },
    },
});
