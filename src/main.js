// main.js (Vue 3)
import { createApp } from 'vue'
import App from './App.vue'

// ---------- Pinia ----------
import { createPinia } from "pinia";
import piniaPluginPersistedstate from "pinia-plugin-persistedstate";

// ---------- Vuetify ----------
import 'vuetify/styles'
import { createVuetify } from 'vuetify'
import { aliases, mdi } from 'vuetify/iconsets/mdi'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import '@mdi/font/css/materialdesignicons.css'

// ---------- Plugins ----------
import VueTheMask from "vue-the-mask"
import "./plugins/validation"

// ---------- i18n ----------
import { i18n } from "./i18n"

// ---------- Auth0 ----------
import { createAuth0 } from '@auth0/auth0-vue'

// ---------- Vue Router ----------
import { createRouter, createWebHistory } from 'vue-router'

// ---------- Components ----------
import Awards from './components/Awards.vue'
import AddTeam from './components/AddTeam.vue'
import NominateTeam from './components/NominateTeam.vue'
import ListTeams from './components/ListTeams.vue'
import Home from './components/Home.vue'
import AddUser from './components/AddUser.vue'
import Login from './components/Login.vue'
import BulkAddTeam from './components/BulkAddTeam.vue'
import NonNominated from './components/NonNominated.vue'
import Visits from './components/Visits.vue'
import AddPicture from './components/AddPicture.vue'
import Dashboard           from './components/Dashboard.vue'
import Day2Briefing        from './components/Day2Briefing.vue'
import Scripts             from './components/Scripts.vue'
import ImpactScheduleView      from './components/ImpactScheduleView.vue'
import LeadershipScheduleView  from './components/LeadershipScheduleView.vue'
import FTCLeadership           from './components/FTCLeadership.vue'

// ---------- Vuetify instance ----------
const vuetify = createVuetify({
  components,
  directives,
  icons: {
    defaultSet: 'mdi',
    aliases,
    sets: { mdi },
  },
})

// ---------- Routes ----------
const routes = [
  { path: '/login',         name: 'Login',        component: Login },
  { path: '/home',          name: 'Home',          component: Home },
  { path: '/visits',        name: 'Visits',        component: Visits },
  { path: '/non-nominated', name: 'NonNominated',  component: NonNominated },
  { path: '/addTeams',      name: 'AddTeams',      component: BulkAddTeam },
  { path: '/awards',        name: 'Awards',        component: Awards },
  { path: '/addTeam',       name: 'AddTeam',       component: AddTeam },
  { path: '/nominateteam',  name: 'NominateTeam',  component: NominateTeam },
  { path: '/listTeams',     name: 'ListTeams',     component: ListTeams },
  { path: '/adicionar-foto',name: 'AddPhoto',      component: AddPicture },
  { path: '/dashboard',     name: 'Dashboard',     component: Dashboard },
  { path: '/day2',          name: 'Day2Briefing',  component: Day2Briefing },
  { path: '/scripts',          name: 'Scripts',            component: Scripts },
  { path: '/impact-schedule',      name: 'ImpactScheduleView',      component: ImpactScheduleView },
  { path: '/leadership-schedule',  name: 'LeadershipScheduleView',  component: LeadershipScheduleView },
  { path: '/ftc-leadership',       name: 'FTCLeadership',           component: FTCLeadership },
  { path: '/adduser',          name: 'AddUser',            component: AddUser },
  { path: '/:pathMatch(.*)*', redirect: '/listTeams' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// ---------- Pinia ----------
const pinia = createPinia()
pinia.use(piniaPluginPersistedstate)

// ---------- App ----------
const app = createApp(App)
app.use(vuetify)
app.use(VueTheMask)
app.use(router)
app.use(pinia)
app.use(i18n)

// ---------- Auth0 ----------
app.use(createAuth0({
  domain:    process.env.VUE_APP_OAUTH_DOMAIN,
  clientId:  process.env.VUE_APP_OAUTH_CLIENT_ID,
  authorizationParams: {
    redirect_uri: window.location.origin,
  },
}))

// ---------- Auth guard + last-route restore ----------
const SKIP_SAVE = new Set(['Login', 'AddUser']);

router.beforeEach(async (to, from, next) => {
  const auth = app.config.globalProperties.$auth0
  const requiresAuth = !['Login', 'AddUser'].includes(to.name)

  while (auth && auth.isLoading.value) {
    await new Promise(resolve => setTimeout(resolve, 50))
  }

  const isLogged = auth?.isAuthenticated?.value
  if (requiresAuth && !isLogged) return next('/login')

  // After Auth0 callback the app lands on '/' which redirects to /listTeams.
  // If we have a saved route, go there instead.
  if (to.path === '/listTeams' && from.path === '/') {
    const saved = localStorage.getItem('lastRoute')
    if (saved && saved !== '/listTeams' && saved !== '/login') return next(saved)
  }

  next()
})

router.afterEach((to) => {
  if (!SKIP_SAVE.has(to.name)) {
    localStorage.setItem('lastRoute', to.path)
  }
})

// ---------- Mount ----------
router.isReady().then(() => app.mount('#app'))
