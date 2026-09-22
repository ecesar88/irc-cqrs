import type { User } from '@PrismaClient'
import jwt from 'jsonwebtoken'
import type { Resolver } from 'src/utils/types/shared'
import { env } from '../../../../environment/env'
import { logError, logInfo, OPERATION_TYPE } from '../../../../utils/logger'
import { AuthError } from '../_errors/errors'
import { me } from './service'
import type { AuthCreateInput, AuthRefreshTokenInput } from './types'

const namespace = 'Auth'

export const login: Resolver<{
  input: (typeof AuthCreateInput)['$inferInput']
}> = async (_parent, args, _ctx, _info) => {
  const { input } = args

  logInfo({ operation: OPERATION_TYPE.LOGIN, args })

  // const user = await me({ email: input.email! })
  // if (!user) throw new AuthError()

  // const isValid = await validatePassword({
  //   id: user.id,
  //   password: input.password!
  // })

  const user: Partial<User> = {
    id: 'test123',
    email: 'e.cesar88@gmail.com',
    createdAt: new Date()
  }

  const isValid = true
  if (!isValid) throw new AuthError()

  const token = jwt.sign({ userId: user.id, email: user.email }, env.JWT_SECRET, {
    algorithm: 'HS512',
    expiresIn: '1h'
  })

  const refreshToken = jwt.sign({ userId: user.id, email: user.email }, env.JWT_SECRET, {
    algorithm: 'HS512',
    expiresIn: '1d'
  })

  return { token, refreshToken }
}

export const authRefresh: Resolver<{
  data: (typeof AuthRefreshTokenInput)['$inferInput']
}> = (_parent, args, _ctx, _info) => {
  const { data } = args

  logInfo({ operation: OPERATION_TYPE.CREATE, namespace })

  return {
    token: 'token',
    refreshToken: 'refreshToken'
  }

  // const payload = jwt.verify(data.refreshToken!, Buffer.from(env.AUTH_PUBLIC_KEY, 'base64'), {
  //   algorithms: ['RS256']
  // }) as string | jwt.JwtPayload

  // const isTokenInvalid = typeof payload === 'string' || !payload.userId
  // if (isTokenInvalid) {
  //   logError({
  //     operation: OPERATION_TYPE.CREATE,
  //     namespace,
  //     error: 'Invalid refresh token'
  //   })

  //   throw new Error('Invalid refresh token')
  // }

  // const token = jwt.sign(
  //   { userId: payload.userId, email: payload.email },
  //   Buffer.from(env.AUTH_PRIVATE_KEY, 'base64'),
  //   {
  //     algorithm: 'RS256',
  //     expiresIn: '1h'
  //   }
  // )

  // return {
  //   token,
  //   refreshToken: data.refreshToken
  // }
}

export const meAuth: Resolver = async (_parent, _args, ctx, _info) => {
  logInfo({ operation: OPERATION_TYPE.READ, namespace })

  if (!ctx.user) throw Error('User not found')

  const user = await me({ email: ctx.user?.email })

  if (!user) {
    logError({
      operation: OPERATION_TYPE.READ,
      namespace,
      error: 'User not found'
    })

    throw new Error('User not found')
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email
  }
}
