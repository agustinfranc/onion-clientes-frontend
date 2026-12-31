export default function ({ $axios, redirect, store, app }) {
  // Adds header: `Authorization: Bearer 123` to all requests
  if (store.state.token) {
    $axios.setToken(store.state.token, 'Bearer')
  }

  $axios.onError((error) => {
    const code = parseInt(error.response && error.response.status)
    const { i18n, router } = app
    const currentRoute = router && router.currentRoute
    const routeName = currentRoute ? currentRoute.name : ''
    const isLoginRoute =
      routeName === 'login' ||
      routeName === 'login___en' ||
      routeName === 'login___es'

    if (code === 401) {
      store.commit('SET_TOKEN', null)
      store.commit('SET_USER', '')
      $axios.setToken(false)

      if (isLoginRoute) return

      const loginPath =
        i18n.locale === i18n.defaultLocale ? '/login' : `/${i18n.locale}/login`
      redirect(loginPath)
      return
    }

    if (code === 400) {
      redirect('/400')
    }
  })
}
