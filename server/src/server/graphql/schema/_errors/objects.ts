// import { InputValidationError, StandardSchemaV1 } from '@pothos/plugin-validation'
import { builder } from '../../builder'
import { AuthError, BusinessError, InputValidationError, RecordNotFoundError } from './errors'

export const ErrorInterface = builder.interfaceRef<Error>('Error').implement({
  fields: (t) => ({
    message: t.exposeString('message')
  })
})

/**
 * BaseError
 */

builder.objectType(Error, {
  name: 'BaseError',
  interfaces: [ErrorInterface],
  fields: (t) => ({
    message: t.exposeString('message')
  })
})

/**
 * RecordNotFoundError
 */

builder.objectType(RecordNotFoundError, {
  name: 'RecordNotFoundError',
  interfaces: [ErrorInterface],
  fields: (t) => ({
    message: t.exposeString('message')
  })
})

/**
 * AuthError
 */

builder.objectType(AuthError, {
  name: 'AuthError',
  interfaces: [ErrorInterface],
  fields: (t) => ({
    message: t.exposeString('message')
  })
})

/**
 * BusinessError
 */

const BusinessValidationErrorRef = builder.objectRef<any>('BusinessValidationError')
const BusinessValidationErrorObj = BusinessValidationErrorRef.implement({
  fields: (t) => ({
    name: t.exposeString('name'),
    failMessage: t.exposeString('failMessage')
  })
})

builder.objectType(BusinessError, {
  name: 'BusinessError',
  interfaces: [ErrorInterface],
  fields: (t) => ({
    message: t.exposeString('message'),
    isValid: t.exposeBoolean('isValid'),
    errors: t.field({
      type: [BusinessValidationErrorObj],
      resolve: (t) => t.errors
    })
  })
})

/**
 * InputValidationError
 */

const InputValidationErrorDetailRef = builder.objectRef<any>('InputValidationErrorDetail')
const InputValidationErrorDetailObj = InputValidationErrorDetailRef.implement({
  fields: (t) => ({
    origin: t.exposeString('origin'),
    code: t.exposeString('code'),
    format: t.exposeString('format'),
    pattern: t.exposeString('pattern'),
    path: t.field({
      type: 'String',
      resolve: (t) => t.path?.join('.')
    }),
    message: t.exposeString('message')
  })
})

builder.objectType(InputValidationError, {
  name: 'InputValidationError',
  interfaces: [ErrorInterface],
  fields: (t) => ({
    message: t.exposeString('message'),
    isValid: t.exposeBoolean('isValid'),
    errors: t.field({
      type: [InputValidationErrorDetailObj],
      resolve: (t) => t.errors
    })
  })
})

// const details: [
//   {
//     origin: 'string'
//     code: 'invalid_format'
//     format: 'regex'
//     pattern: '/^[1-9]{2}(?:[2-8]|9[0-9])[0-9]{3}[0-9]{4}$/'
//     path: [Array]
//     message: 'expected string to match pattern'
//   }
// ]

/**
 * InputValidationError
 */

// const InputValidationIssue = builder
//   .objectRef<StandardSchemaV1.Issue>('InputValidationIssue')
//   .implement({
//     fields: (t) => ({
//       message: t.exposeString('message'),
//       path: t.stringList({
//         resolve: (issue) => issue.path?.map((p) => String(p))
//       })
//     })
//   })

// builder.objectType(InputValidationError, {
//   name: 'InputValidationError',
//   interfaces: [ErrorInterface],
//   fields: (t) => ({
//     issues: t.field({
//       type: [InputValidationIssue],
//       resolve: (err) => err.issues
//     })
//   })
// })
