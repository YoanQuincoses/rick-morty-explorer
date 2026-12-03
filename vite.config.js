import { defineConfig } from 'vite'

export default defineConfig({
    appType: 'spa',             //sirve index.html para cualquier ruta (SPA fallback)
    test: {
        globals: true,
        enviroment: 'jsdom',
        coverage : {
            provider: 'v8',
        },
    },
});
