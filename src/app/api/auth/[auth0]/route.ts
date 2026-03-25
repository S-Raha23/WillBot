import { handleAuth, handleLogin, handleCallback, handleLogout } from '@auth0/nextjs-auth0'

export const GET = handleAuth({
  login: handleLogin({
    authorizationParams: {
      scope: 'openid profile email',
    },
  }),
  callback: handleCallback(),
  logout: handleLogout(),
})
