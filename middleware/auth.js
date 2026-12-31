export default function ({ app, store, redirect, $axios }) {
  const loginPath = app.localePath('login')

  // No Bearer token in state -> go straight to login without calling api/auth/me
  if (!store.state.token) {
    return redirect(302, loginPath)
  }

  $axios.setToken(store.state.token, 'Bearer')

  return $axios
    .get('api/auth/me')
    .then((res) => {
      if (res.status !== 200) {
        return redirect(302, loginPath)
      }

      store.dispatch('saveUser', res.data ?? '')
      store.dispatch('saveCommerces', res.data.commerces ?? '')

      if (store.state.commerce) return

      store.dispatch('saveCommerce', res.data.commerces[0] ?? '')
    })
    .catch(() => {
      store.dispatch('saveToken', null)
      store.dispatch('saveUser', '')
      $axios.setToken(false)
      return redirect(302, loginPath)
    })
}
