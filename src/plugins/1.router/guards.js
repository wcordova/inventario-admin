export const setupGuards = router => {
  // 👉 router.beforeEach
  // Docs: https://router.vuejs.org/guide/advanced/navigation-guards.html#global-before-guards
  router.beforeEach((to) => {
    
    /*
         * If it's a public route, continue navigation. This kind of pages are allowed to visited by login & non-login users. Basically, without any restrictions.
         * Examples of public routes are, 404, under maintenance, etc.
         */
    if (to.meta.public)
      return

    /**
         * Check if user is logged in by checking if token & user data exists in local storage
         * Feel free to update this logic to suit your needs
         */
    const token = localStorage.getItem("token")
    const userStr = localStorage.getItem("user")
    const isLoggedIn = token && userStr

    /*
          If user is logged in and is trying to access login like page, redirect to home
          else allow visiting the page
          (WARN: Don't allow executing further by return statement because next code will check for permissions)
         */
    console.log("to:" + to);
    if (to.meta.unauthenticatedOnly) {
      if (isLoggedIn)
        return '/'
      return
    }
    let USER = localStorage.getItem("user") ? JSON.parse(localStorage.getItem("user")) : null;
    if (USER && USER.role.name != 'Super-Admin') {
      let permissions = USER.permissions;
      // Si la ruta no requiere permiso (meta.permission undefined), permitir acceso
      if (!to.meta.permission || permissions.includes(to.meta.permission) || to.meta.permission == 'all') {
        console.log("Acceso permitido a:", to.path);
        return true;
      } else {
        console.log("Acceso denegado. Permiso requerido:", to.meta.permission);
        return { name: 'not-authorized' };
      }
    }
    console.log("isLoggedIn:" + isLoggedIn);
    if (!isLoggedIn && to.matched.length) {
      /* eslint-disable indent */
            return isLoggedIn
                ? { name: 'not-authorized' }
                : {
                    name: 'login',
                    query: {
                        ...to.query,
                        to: to.fullPath !== '/' ? to.path : undefined,
                    },
                }
            /* eslint-enable indent */
    }

    // Verificar permisos del usuario
    try {
      const user = JSON.parse(userStr)
      
      // Si es Super-Admin, permitir todo
      if (user.role.name === 'Super-Admin')
        return true

      // Verificar permisos específicos
      if (to.meta.permission) {
        if (user.permissions.includes(to.meta.permission) || to.meta.permission === 'all')
          return true
        return { name: 'not-authorized' }
      }

      return true
    } catch (error) {
      console.error("Error en guard:", error);
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      return {
        name: 'login',
        query: {
          ...to.query,
          to: to.fullPath !== '/' ? to.path : undefined,
        },
      }
    }

  })
}
