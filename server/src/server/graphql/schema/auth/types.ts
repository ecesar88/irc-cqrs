import z from 'zod'
import { builder } from '../../builder'

/* --- Interface Definitions --- */

export type TypeAuth = {
  token: string
  refreshToken: string
}

export type TypeMeAuth = {
  id: string
  username: string
  email: string
}

/* --- Object Definitions --- */

const AuthRef = builder.objectRef<TypeAuth>('AuthRef')
const MeAuthRef = builder.objectRef<TypeMeAuth>('MeAuthRef')

export const Auth = AuthRef.implement({
  description: 'The tokens that the server generates after a successful login.',
  fields: (t) => ({
    token: t.exposeString('token'),
    refreshToken: t.exposeString('refreshToken')
  })
})

export const MeAuth = MeAuthRef.implement({
  description: 'Information about the authenticated user.',
  fields: (t) => ({
    id: t.exposeID('id'),
    username: t.exposeString('username'),
    email: t.exposeString('email')
  })
})

/* --- Inputs Definitions --- */

export const AuthCreateInput = builder.inputType('AuthCreateInput', {
  fields: (t) => ({
    email: t.string(),
    password: t.string()
  })
})

export const AuthRefreshTokenInput = builder.inputType('AuthRefreshTokenInput', {
  fields: (t) => ({
    refreshToken: t.string()
  })
})

export const UserIdAndPasswordInput = builder.inputType('UserIdAndPasswordInput', {
  fields: (t) => ({
    id: t.string(),
    password: t.string()
  })
})

export const UserEmailInput = builder.inputType('UserEmailInput', {
  fields: (t) => ({
    email: t.string()
  })
})
