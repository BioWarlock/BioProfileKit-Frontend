import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import { bpkMock } from './mock/vite-plugin-bpk-mock.ts'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
    // `npm run dev:mock` → no Keycloak, no backend (see mock/README.md)
    const mock = mode === 'mock'

    return {
        plugins: [
            vue(),
            vueDevTools(),
            ...(mock ? [bpkMock()] : []),
        ],
        resolve: {
            alias: {
                '@': fileURLToPath(new URL('./src', import.meta.url))
            },
        },
        server: {
            host: '0.0.0.0',
            port: 8080,
            proxy: mock ? undefined : {
                '/api': {
                    target: 'http://localhost:8000',
                    changeOrigin: true
                }
            }
        },

        preview: {
            host: '0.0.0.0',
            port: 80,
        },
    }
})
