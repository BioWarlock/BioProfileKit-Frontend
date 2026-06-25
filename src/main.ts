import './assets/main.css'

import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import auth from './auth'
import { registerClickOutside} from "./directives/clickOutside.ts";

const app = createApp(App)
app.use(router)
registerClickOutside(app)

// Initialize authentication before mounting
auth.initAuth().then(() => {
    app.mount('#app')
})
