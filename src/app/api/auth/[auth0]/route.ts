import { handleAuth, handleLogin, handleLogout, handleCallback } from '@auth0/nextjs-auth0'

export const GET = handleAuth({
  login: handleLogin({
    authorizationParams: {
      scope: 'openid profile email',
    },
  }),
  logout: handleLogout({ returnTo: '/' }),
  callback: handleCallback({
    afterCallback: (_req: any, session: any) => session,
  }),
})

export const POST = GET