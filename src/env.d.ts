/// <reference types="vite/client" />

declare module '*.vue' {
    import type { DefineComponent } from 'vue'
    const component: DefineComponent<{}, {}, any>
    export default component
}

interface ImportMetaEnv {
    /** Site domain as registered in Plausible (default: bioprofilekit.computational.bio) */
    readonly VITE_PLAUSIBLE_DOMAIN?: string
    /** Plausible event endpoint, e.g. a same-origin proxy path (default: JLU Plausible instance) */
    readonly VITE_PLAUSIBLE_ENDPOINT?: string
}
