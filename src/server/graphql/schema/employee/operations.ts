// import { InputValidationError } from '@pothos/plugin-validation'
import { authenticateResolver } from 'src/utils/authenticateResolver'
import z from 'zod'
import { builder } from '../../builder'
import { BusinessError, RecordNotFoundError } from '../_errors/errors'
import { create, queryOne, remove, getAll, update } from './resolvers'
import { CreateEmployeeValidationSchema, EmployeeArgsSchema, UpdateEmployeeValidationSchema } from './schema'
import { Employee, EmployeeArgsInput, EmployeeCreateInput, EmployeeResponse, EmployeeUpdateInput } from './types'

builder.mutationField('createEmployee', (t) =>
  t.field({
    type: Employee,
    description: 'Create a new Employee',
    // errors: {
    //   types: [InputValidationError, BusinessError]
    // },
    args: {
      input: t
        .arg({
          type: EmployeeCreateInput
        })
        // .validate(CreateEmployeeValidationSchema)
    },
    // resolve: authenticateResolver(create)
    resolve: create
  })
)

builder.queryField('getEmployees', (t) =>
  t.field({
    description: 'List all employees',
    type: EmployeeResponse,
    // errors: {
    //   types: [InputValidationError]
    // },
    args: {
      input: t
        .arg({
          type: EmployeeArgsInput,
          required: false,
          description: 'Arguments for filtering, searching and pagination'
        })
        // .validate(EmployeeArgsSchema)
    },
    resolve: getAll
  })
)

builder.queryField('getEmployee', (t) =>
  t.field({
    type: Employee,
    description: 'Get a employee by id',
    errors: {
      types: [RecordNotFoundError]
    },
    args: {
      id: t.arg.string({
        required: true
      })
      // .validate(z.uuid())
    },
    resolve: authenticateResolver(queryOne)
  })
)


builder.mutationField('updateEmployee', (t) =>
  t.field({
    type: Employee,
    description: 'Updates a Employee by id.',
    // errors: {
    //   types: [InputValidationError, RecordNotFoundError]
    // },
    args: {
      input: t
        .arg({
          type: EmployeeUpdateInput,
          required: true
        })
        // .validate(UpdateEmployeeValidationSchema)
    },
    resolve: authenticateResolver(update)
  })
)

builder.mutationField('deleteEmployee', (t) =>
  t.field({
    type: Employee,
    description: 'Delete a employee',
    errors: {
      types: [RecordNotFoundError]
    },
    args: {
      id: t.arg.string({
        required: true
      })
      // .validate(z.uuid())
    },
    resolve: authenticateResolver(remove)
  })
)
