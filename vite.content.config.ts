import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react()],
    define: {
        'process.env': {}
    },
    build: {
        emptyOutDir: false, // Don't wipe dist/ (popup build does that)
        outDir: 'dist',
        rollupOptions: {
            input: {
                content: resolve(__dirname, 'src/content/index.tsx'),
            },
            output: {
                entryFileNames: 'assets/[name].js',
                // Force IIFE to bundle everything into one file
                format: 'iife',
                name: 'FreelancerVaultContent', // Global variable name for IIFE
                extend: true
            }
        }
    }
})
