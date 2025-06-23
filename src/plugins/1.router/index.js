console.log("Módulo de router cargado");
import { setupLayouts } from 'virtual:generated-layouts'
import { createRouter, createWebHistory } from 'vue-router/auto'
import { setupGuards } from './guards';

function recursiveLayouts(route) {
  if (route.children) {
    for (let i = 0; i < route.children.length; i++)
      route.children[i] = recursiveLayouts(route.children[i])
    
    return route
  }
  
  return setupLayouts([route])[0]
}

console.log("Iniciando creación del router...");
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to) {
    if (to.hash)
      return { el: to.hash, behavior: 'smooth', top: 60 }
    
    return { top: 0 }
  },
  extendRoutes: pages => [
    ...[
      {
        path: '/',
        name: 'index',
        redirect: to => {
          // TODO: Get type from backend
          const userData = localStorage.getItem("user");//useCookie('userData')
          console.log("userData: " + userData);
          if (userData)
            return { name: 'dashboard' }
          
          return { name: 'login', query: to.query }
        },
      },
    ],
    ...[...pages,...[
      {
        path: '/login',
        name: 'login',
        component: () => import('@/pages/login.vue'),
        meta: {
          layout: 'blank',
          public: true,
          unauthenticatedOnly: true,
        },
      },
      {
        path: '/not-authorized',
        name: 'not-authorized',
        component: () => import('@/pages/[...error].vue'),
        meta: {
          layout: 'blank',
          public: true,
        },
      },
      {
        path:'/roles-y-permisos',
        name:'roles-permisos',
        component: () => import('@/pages/roles-permisos/index.vue'),
        meta:{
          permission: 'list_role',
        }
      },
      {
        path:'/users',
        name:'users',
        component: () => import('@/pages/users/index.vue'),
        meta:{
          permission: 'list_user',
        }
      },
      {
        path:'/transport/list',
        name:'transport-list',
        component: () => import('@/pages/transport/list.vue'),
        meta:{
          permission: 'list_transport',
        }
      },
      {
        path: '/:pathMatch(.*)*',
        name: 'error',
        component: () => import('@/pages/[...error].vue'),
        meta: {
          layout: 'blank',
          public: true,
        }
      },
      {
        path:'/client/list',
        name:'client-list',
        component: () => import('@/pages/client/list.vue'),
        meta:{
          permission: 'list_client',
        }
      },
      {
        path:'/configuration/categories',
        name:'configuration-categories',
        component: () => import('@/pages/configuration/categories.vue'),
        meta:{
          permission: 'settings',
        }
      },
      {
        path:'/configuration/providers',
        name:'configuration-providers',
        component: () => import('@/pages/configuration/providers.vue'),
        meta:{
          permission: 'settings',
        }
      },
      {
        path:'/configuration/warehouses',
        name:'configuration-warehouses',
        component: () => import('@/pages/configuration/warehouses.vue'),
        meta:{
          permission: 'settings',
        }
      },
      {
        path:'/configuration/units',
        name:'configuration-units',
        component: () => import('@/pages/configuration/units.vue'),
        meta:{
          permission: 'settings',
        }
      },
      {
        path:'/configuration/sucursales',
        name:'configuration-sucursales',
        component: () => import('@/pages/configuration/sucursales.vue'),
        meta:{
          permission: 'settings',
        }
      },
      {
        path:'/product/add',
        name:'product-add',
        component: () => import('@/pages/product/add.vue'),
        meta:{
          permission: 'register_product',
        }
      },
      {
        path:'/product/list',
        name:'product-list',
        component: () => import('@/pages/product/list.vue'),
        meta:{
          permission: 'list_product',
        }
      },
      {
        path:'/product/edit/:id',
        name:'product-edit',
        component: () => import('@/pages/product/edit/[id].vue'),
        meta:{
          permission: 'edit_product',
        }
      },
      {
        path:'/sales/add',
        name:'sales-add',
        component: () => import('@/pages/sales/add.vue'),
        meta:{
          permission: 'register_sale',
        }
      },
      {
        path:'/sales/list',
        name:'sales-list',
        component: () => import('@/pages/sales/list.vue'),
        meta:{
          permission: 'list_sale',
        }
      },
      {
        path:'/sales/edit/:id',
        name:'sales-edit',
        component: () => import('@/pages/sales/edit/[id].vue'),
        meta:{
          permission: 'edit_sale',
        }
      },
      {
        path:'/purchase/add',
        name:'purchase-add',
        component: () => import('@/pages/purchase/add.vue'),
        meta:{
          permission: 'register_purchase',
        }
      },
      {
        path:'/purchase/list',
        name:'purchase-list',
        component: () => import('@/pages/purchase/list.vue'),
        meta:{
          permission: 'list_purchase',
        }
      },
      {
        path:'/purchase/edit/:id',
        name:'purchase-edit',
        component: () => import('@/pages/purchase/edit/[id].vue'),
        meta:{
          permission: 'edit_purchase',
        }
      },
    ]].map(route => recursiveLayouts(route)),
  ],
})
console.log("Router creado, registrando guards...");
setupGuards(router)
console.log("Guards registrados, mostrando rutas...");
console.log("Rutas registradas:", router.getRoutes());
export { router }
export default function (app) {
  app.use(router)
}
