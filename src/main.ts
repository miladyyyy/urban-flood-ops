import { createApp } from 'vue'
import { createPinia } from 'pinia'
import 'ol/ol.css'
import './styles/global.css'
import App from './App.vue'

const app = createApp(App)

app.use(createPinia())

app.mount('#app')
