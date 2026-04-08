import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import SubmitJobView from '@/views/SubmitJobView.vue'
import JobListView from '@/views/JobListView.vue'
import JobView from '@/views/JobView.vue'
import auth from '../auth'


// TODO: Links anpassen
const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        {
            path: '/',
            name: 'home',
            component: HomeView,
            meta: {
                title: 'BioProfileKit - Home'
            }
        },
        {
          path: '/submit',
          name: 'submit',
          component: SubmitJobView,
          meta: {
            title: 'Submit Job - BioProfileKit',
            requiresAuth: true
          }
        },
        {
          path: '/jobs',
          name: 'jobs',
          component: JobListView,
          meta: {
            title: 'All Jobs - BioProfileKit',
            requiresAuth: true
          }
        },
        {
          path: '/jobs/:id',
          name: 'job',
          component: JobView,
          meta: {
            title: 'Job Details - BioProfileKit',
            requiresAuth: true
          }
        },
        {
            path: '/docs',
            name: 'api-docs',
            beforeEnter() {
                window.location.href = '/api/docs'
            },
            component: HomeView // Placeholder, will redirect
        }
    ],
    scrollBehavior(to, _from, savedPosition) {
        if (savedPosition) {
            return savedPosition
        } else if (to.hash) {
            return { el: to.hash, behavior: 'smooth' }
        } else {
            return { top: 0 }
        }
    }
})

// Update page title
router.beforeEach((to, _from, next) => {
  document.title = (to.meta.title as string) || 'BioProfileKit'

  if (to.meta.requiresAuth && !auth.state.isAuthenticated) {
    auth.login()
    return next(false)
  }

  next()
})

// Track pageviews
router.afterEach((to) => {
    if (window.plausible) {
        window.plausible('pageview', { u: window.location.origin + to.fullPath })
    }
})

export default router
