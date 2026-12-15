import { createApp } from 'vue'

import App from './App.vue'
import { negotiateLocale, setLocale } from './i18n/locale'
import { router } from './router'
import './styles/app.css'

setLocale(negotiateLocale(navigator.languages))
createApp(App).use(router).mount('#app')
