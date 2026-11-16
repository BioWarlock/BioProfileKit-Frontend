import './assets/main.css'

import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import auth from './auth'
import { registerClickOutside} from "./directives/clickOutside.ts";
import { initAnalytics, trackLoginCompletion } from './analytics'

const app = createApp(App)
app.use(router)
registerClickOutside(app)

// Initialize authentication before mounting.
// Analytics starts after auth so the first pageview has the right logged_in prop.
auth.initAuth().then(() => {
    initAnalytics()
    trackLoginCompletion()
    app.mount('#app')
})
