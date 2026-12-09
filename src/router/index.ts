import { createRouter, createWebHistory } from 'vue-router'
import { watch } from 'vue'
import HomeView from '@/views/HomeView.vue'
import GuideView from '@/views/GuideView.vue'
import MethodsView from '@/views/MethodsView.vue'
import ContactView from '@/views/ContactView.vue'
import ImprintView from '@/views/ImprintView.vue'
import TermsView from '@/views/TermsView.vue'
import SubmitJobView from '@/views/SubmitJobView.vue'
import JobListView from '@/views/JobListView.vue'
import JobView from '@/views/JobView.vue'
import auth from '../auth'
import { track, trackLoginStarted } from '../analytics'

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes: [
        {
            path: '/',
            name: 'home',
            component: HomeView,
            meta: { title: 'BioProfileKit - Home' }
        },
        {
            path: '/guide',
            name: 'guide',
            component: GuideView,
            meta: { title: 'Guide - BioProfileKit' }
        },
        {
            path: '/methods',
            name: 'methods',
            component: MethodsView,
            meta: { title: 'Methods - BioProfileKit' }
        },
        {
            path: '/contact',
            name: 'contact',
            component: ContactView,
            meta: { title: 'Contact - BioProfileKit' }
        },
        {
            path: '/imprint',
            name: 'imprint',
            component: ImprintView,
            meta: { title: 'Imprint - BioProfileKit' }
        },
        {
            path: '/terms',
            name: 'terms',
            component: TermsView,
            meta: { title: 'Terms of Service - BioProfileKit' }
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
            // Tab is optional: defaults to 'details' when omitted.
            // Valid values: 'details' | 'overview' | 'columns' | 'multivariate' | 'log'
            path: '/jobs/:id/:tab?',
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
                track('API Docs Opened')
                window.location.href = '/api/docs'
            },
            component: HomeView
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

// Update page title and guard protected routes.
// IMPORTANT: We must wait for initAuth() to complete before checking
// isAuthenticated, otherwise the guard fires while Keycloak is still
// processing the SSO callback — triggering a redirect loop.
router.beforeEach(async (to, _from, next) => {
    document.title = (to.meta.title as string) || 'BioProfileKit'

    if (to.meta.requiresAuth) {
        // Wait for Keycloak initialisation to finish if still in progress
        if (auth.state.loading) {
            await new Promise<void>(resolve => {
                const stop = watch(
                    () => auth.state.loading,
                    (loading) => {
                        if (!loading) { stop(); resolve() }
                    }
                )
            })
        }

        if (!auth.state.isAuthenticated) {
            trackLoginStarted('guard')
            auth.login()
            return next(false)
        }
    }

    next()
})

export default router
