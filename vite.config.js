import { defineConfig } from 'vitest/config'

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
                'src/router/**',
                'src/utils/**',
                'src/components/**',
            ],
            exclude: ['src/**/*.test.js'],
            reporter: ['text', 'html'],
            thresholds: {
                lines: 70,
                functions: 70,
                branches: 70,
                statements: 70,
            },
        },
    },
});
