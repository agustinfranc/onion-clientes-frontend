import authMiddleware from '@/middleware/auth'
import axiosPlugin from '@/plugins/axios'
import { actions as storeActions } from '@/store/index'

describe('Authentication flow & 401 loop prevention', () => {
  test('auth middleware redirects to login without calling api/auth/me when token is missing', () => {
    const redirect = jest.fn()
    const axiosGet = jest.fn()
    const setToken = jest.fn()

    authMiddleware({
      app: { localePath: () => '/login' },
      store: { state: { token: null }, dispatch: jest.fn() },
      redirect,
      $axios: { get: axiosGet, setToken },
    })

    expect(redirect).toHaveBeenCalledWith(302, '/login')
    expect(axiosGet).not.toHaveBeenCalled()
  })

  test('axios plugin clears token on 401 and does not redirect when already on login route', () => {
    let errorHandler = null
    const redirect = jest.fn()
    const commit = jest.fn()
    const setToken = jest.fn()
    const router = { currentRoute: { name: 'index___es' } }

    axiosPlugin({
      $axios: {
        setToken,
        onError: (fn) => {
          errorHandler = fn
        },
      },
      redirect,
      store: { state: { token: 'expired-token' }, commit },
      app: {
        i18n: { defaultLocale: 'es', locale: 'es' },
        router,
      },
    })

    // First 401 from dashboard redirects to /login and clears token
    errorHandler({ response: { status: 401 } })
    expect(commit).toHaveBeenCalledWith('SET_TOKEN', null)
    expect(setToken).toHaveBeenCalledWith(false)
    expect(redirect).toHaveBeenCalledWith('/login')

    // Once navigated to login route, a 401 must NOT trigger another redirect loop
    redirect.mockClear()
    router.currentRoute = { name: 'login___es' }
    errorHandler({ response: { status: 401 } })
    expect(redirect).not.toHaveBeenCalled()
  })

  test('logout action clears both token and user and redirects with leading slash', async () => {
    const commit = jest.fn()
    const dispatch = jest.fn()
    const setToken = jest.fn()

    const ctx = {
      app: { i18n: { locale: 'en', defaultLocale: 'es' } },
      $axios: {
        post: jest.fn().mockResolvedValue({}),
        setToken,
      },
    }

    storeActions.logout.call(ctx, { commit, dispatch })
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(commit).toHaveBeenCalledWith('SET_TOKEN', null)
    expect(commit).toHaveBeenCalledWith('SET_USER', '')
    expect(setToken).toHaveBeenCalledWith(false)
    expect(dispatch).toHaveBeenCalledWith('redirect', '/en/login')
  })
})
