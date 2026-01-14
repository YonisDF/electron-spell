import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: '/dashboard'
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: () => import('../views/Dashboard.vue')
  },
  {
    path: '/spells',
    name: 'Spells',
    component: () => import('../views/SpellsView.vue')
  },
  {
    path: '/spells/new',
    name: 'CreateSpell',
    component: () => import('../views/CreateSpellView.vue')
  },
  {
    path: '/spells/:id/edit',
    name: 'SpellEdit',
    component: () => import('../views/EditSpellView.vue')
  },
  {
    path: '/characters',
    name: 'Characters',
    component: () => import('../views/CharactersView.vue')
  },
  {
    path: '/characters/new',
    name: 'CharacterNew',
    component: () => import('../views/CreateCharacterView.vue')
  },
  {
    path: '/characters/:id/edit',
    name: 'CharacterEdit',
    component: () => import('../views/CharacterEditView.vue')
  }

  /*
  {
    path: '/settings',
    name: 'Settings',
    component: () => import('../views/SettingsView.vue')
  },
  // optionnel : route 404
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('../views/NotFoundView.vue')
  } */
]

export const router = createRouter({
  history: createWebHashHistory(),
  routes
})
