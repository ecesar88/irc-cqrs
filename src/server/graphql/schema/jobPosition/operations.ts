import { InputValidationError } from '@pothos/plugin-validation'
import z from 'zod'
import { authenticateResolver } from '../../../../utils/authenticateResolver'
import { builder } from '../../builder'
import { RecordNotFoundError } from '../_errors/errors'
import { create, getAll, getOne, isJobPositionNameAvailable, remove, update } from './resolvers'
import { JobPosition, JobPositionArgsInput, JobPositionCreateInput, JobPositionNameIsAvaliableInput, JobPositionResponse, JobPositionUpdateInput } from './types'
import { CreateJobPositionValidationSchema, JobPositionArgsSchema, JobPositionNameIsAvaliableSchema, UpdateJobPositionValidationSchema } from './schemas'

builder.mutationField('createJobPosition', (t) =>
  t.field({
    description: 'Creates a new job position',
    type: JobPosition,
    errors: {
      types: [InputValidationError, RecordNotFoundError]
    },
    args: {
      input: t.arg({
        type: JobPositionCreateInput,
        required: true,
      }).validate(CreateJobPositionValidationSchema)
    },
    resolve: create
  })
)

builder.queryField('getJobPositions', (t) =>
  t.field({
    description: 'List all job positions',
    type: JobPositionResponse,
    args: {
      input: t.arg({
        type: JobPositionArgsInput,
        required: false,
        description: 'Arguments for filtering, searching and pagination',
      }).validate(JobPositionArgsSchema)
    },
    //resolve: authenticateResolver(getAll, [Role.USER])
    resolve: getAll
  })
)

builder.queryField('getJobPosition', (t) =>
  t.field({
    type: JobPosition,
    description: 'Get a job position by id',
    errors: {
      types: [RecordNotFoundError]
    },
    args: {
      id: t.arg.string({
        required: true
      }).validate(z.uuid())
    },
    resolve: authenticateResolver(getOne)
  })
)

builder.mutationField('updateJobPosition', (t) =>
  t.field({
    type: JobPosition,
    description: 'Update a specific job position by id.',
    errors: {
      types: [RecordNotFoundError, InputValidationError]
    },
    args: {
      input: t.arg({
        type: JobPositionUpdateInput,
        required: true,
      }).validate(UpdateJobPositionValidationSchema)
    },
    resolve: authenticateResolver(update)
  })
)

builder.mutationField('deleteJobPosition', (t) =>
  t.field({
    type: JobPosition,
    description: 'Delete a job position',
    errors: {
      types: [RecordNotFoundError]
    },
    args: {
      id: t.arg.string({
        required: true,
      }).validate(z.uuid())
    },
    resolve: authenticateResolver(remove)
  })
)

builder.queryField('isJobPositionNameAvailable', (t) =>
  t.field({
    description: 'Check if a job position name is available within a department', 
    type: 'Boolean',
    args: {
      input: t.arg({  
        type: JobPositionNameIsAvaliableInput,
        required: true
      }).validate(JobPositionNameIsAvaliableSchema)
    },
    resolve: isJobPositionNameAvailable
  })
)