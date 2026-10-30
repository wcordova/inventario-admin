const loginRedirect = (to) => ({
  name: 'login',
  query: {
    ...to.query,
    to: to.fullPath !== '/' ? to.path : undefined,
  },
})

const clearSession = () => {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
}

const parseStoredUser = () => {
  const userStr = localStorage.getItem('user')
  if (!userStr)
    return null

  try {
    return JSON.parse(userStr)
  }
  catch {
    return null
  }
}

export const setupGuards = router => {
  // 👉 router.beforeEach
  // Docs: https://router.vuejs.org/guide/advanced/navigation-guards.html#global-before-guards
  router.beforeEach(to => {
    /*
         * If it's a public route, continue navigation. This kind of pages are allowed to visited by login & non-login users. Basically, without any restrictions.
         * Examples of public routes are, 404, under maintenance, etc.
         */
    if (to.meta.public)
      return

    const token = localStorage.getItem('token')
    const user = parseStoredUser()
    const roleName = user?.role?.name
    const permissions = Array.isArray(user?.permissions) ? user.permissions : []
    const isLoggedIn = Boolean(token && user && roleName)

    // Sesión incompleta/corrupta: limpiar y mandar a login
    if ((token || localStorage.getItem('user')) && !isLoggedIn) {
      clearSession()

      return loginRedirect(to)
    }

    /*
          If user is logged in and is trying to access login like page, redirect to home
          else allow visiting the page
          (WARN: Don't allow executing further by return statement because next code will check for permissions)
         */
    if (to.meta.unauthenticatedOnly) {
      if (isLoggedIn)
        return '/'

      return
    }

    if (!isLoggedIn && to.matched.length)
      return loginRedirect(to)

    // Super-Admin: acceso total
    if (roleName === 'Super-Admin')
      return true

    // Si la ruta no requiere permiso, permitir acceso
    if (!to.meta.permission || to.meta.permission === 'all' || permissions.includes(to.meta.permission))
      return true

    return { name: 'not-authorized' }
  })
}
