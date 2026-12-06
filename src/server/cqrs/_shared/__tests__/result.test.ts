import { Prisma } from '@PrismaClient'
import { describe, expect, it } from 'vitest'
import { InfraError, RecordNotFound, UniqueViolation } from '../errors'
import { fromNullable, fromPrisma, fromValkey } from '../result'

const knownError = (code: string, meta?: Record<string, unknown>) =>
  new Prisma.PrismaClientKnownRequestError('boom', { code, clientVersion: '7.4.2', meta })

describe('fromPrisma', () => {
  it('passes the value through on success', async () => {
    const result = await fromPrisma(Promise.resolve({ id: '1' }))
    expect(result._unsafeUnwrap()).toEqual({ id: '1' })
  })

  it('classifies P2002 from a driver adapter as UniqueViolation with its fields', async () => {
    // The shape better-sqlite3 / pg adapters produce in Prisma 7: no meta.target
    const meta = {
      modelName: 'User',
      driverAdapterError: {
        cause: { kind: 'UniqueConstraintViolation', constraint: { fields: ['username'] } }
      }
    }

    const error = (await fromPrisma(Promise.reject(knownError('P2002', meta))))._unsafeUnwrapErr()

    expect(error).toBeInstanceOf(UniqueViolation)
    expect((error as UniqueViolation).fields).toEqual(['username'])
  })

  it('classifies P2002 with the classic meta.target shape', async () => {
    const error = (
      await fromPrisma(Promise.reject(knownError('P2002', { target: ['username'] })))
    )._unsafeUnwrapErr()

    expect((error as UniqueViolation).fields).toEqual(['username'])
  })

  it('classifies P2025 as RecordNotFound', async () => {
    const error = (await fromPrisma(Promise.reject(knownError('P2025'))))._unsafeUnwrapErr()
    expect(error).toBeInstanceOf(RecordNotFound)
  })

  it('maps anything else to a plain InfraError and keeps the cause', async () => {
    const cause = new Error('connection refused')
    const error = (await fromPrisma(Promise.reject(cause)))._unsafeUnwrapErr()

    expect(error).toBeInstanceOf(InfraError)
    expect(error).not.toBeInstanceOf(UniqueViolation)
    expect(error.cause).toBe(cause)
  })
})

describe('fromValkey', () => {
  it('maps a rejection to InfraError', async () => {
    const error = (await fromValkey(Promise.reject(new Error('ECONNREFUSED'))))._unsafeUnwrapErr()
    expect(error).toBeInstanceOf(InfraError)
  })
})

describe('fromNullable', () => {
  it.each([0, '', false])('treats %j as present (== null check, not truthiness)', (value) => {
    expect(fromNullable(value, () => 'missing').isOk()).toBe(true)
  })

  it.each([null, undefined])('treats %j as missing', (value) => {
    expect(fromNullable(value, () => 'missing')._unsafeUnwrapErr()).toBe('missing')
  })
})
