import { defineConfig } from 'vite'

export default defineConfig({
    appType: 'spa',             //sirve index.html para cualquier ruta (SPA fallback)
    test: {
        globals: true,
        environment: 'jsdom',
        setupFiles: ['./vitest.setup.js'],
        coverage : {
            provider: 'v8',
            include:[
                'src/store/**',
                'src/services/**',
                'src/route/**',
                'src/utils/**',
            ],
            exclude: ['src/**/*.test.js'],
            reporter: ['text', 'html'],
        },
    },
});
