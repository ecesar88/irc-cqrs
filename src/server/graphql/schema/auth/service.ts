import type { User } from '@PrismaClient'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { env } from '../../../../environment/env'
import { prisma } from '../../../services/prismaService'
import { RecordNotFoundError } from '../_errors/errors'
import type { UserEmailInput, UserIdAndPasswordInput } from './types'

async function authenticateUser(authHeader: string | null): Promise<User | null> {
  if (!authHeader || !authHeader?.startsWith('Bearer ')) {
    return null
  }

  const token = authHeader.split(/\s/g)[1]
  console.log('token', token)

  const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS512'] }) as jwt.JwtPayload &
    User

  console.log('>>>> payload', payload)

  const user = await prisma.user.findUnique({ where: { id: payload?.userId } })

  return user
}

async function validatePassword(data: Required<(typeof UserIdAndPasswordInput)['$inferInput']>) {
  const user = await prisma.user.findFirst({
    where: {
      id: data.id as string
    }
  })

  if (!user) throw new RecordNotFoundError('user')

  return bcrypt.compare(data.password!, user.password)
}

async function me(data: Required<(typeof UserEmailInput)['$inferInput']>) {
  return prisma.user.findFirst({
    where: {
      email: data.email as string
    }
  })
}

export { authenticateUser, me, validatePassword }
