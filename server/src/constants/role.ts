import { Role as PrismaRoles } from '@PrismaClient'

export const Role: Record<keyof typeof PrismaRoles, PrismaRoles> = {
  DEVELOPER: 'DEVELOPER',
  ADMIN: 'ADMIN',
  USER: 'USER'
} as const
