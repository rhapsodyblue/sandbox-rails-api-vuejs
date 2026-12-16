import { createApp } from 'vue'

import App from './App.vue'
import { negotiateLocale, setLocale } from './i18n/locale'
import { initSidebar } from './lib/sidebar'
import { initTheme } from './lib/theme'
import { router } from './router'
import './styles/app.css'

setLocale(negotiateLocale(navigator.languages))
initTheme()
initSidebar()
createApp(App).use(router).mount('#app')
