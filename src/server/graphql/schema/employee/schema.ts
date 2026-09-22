import { CPF_REGEX } from 'src/constants/regex'
import z from 'zod'
import { CreateContactValidationSchema } from '../contact/schemas'

// model Employee {
//   id           String      @id @default(uuid())
//   name         String
//   surname      String
//   cpf          String
//   systemUser   User?       @relation(fields: [userId], references: [id])
//   contact      Contact     @relation(fields: [contactId], references: [id])
//   workLocation StoreBranch @relation(fields: [storeBranchId], references: [id])
//   entryDate    DateTime
//   position     String

//   userId        String?
//   contactId     String
//   storeBranchId String
// }

export const CreateEmployeeValidationSchema = z.object({
  name: z.string().min(3),
  surname: z.string().min(3),
  cpf: z.string().regex(CPF_REGEX, 'Invalid CPF number'),
  // systemUser: CreateUserValidationSchema.optional(),
  contact: CreateContactValidationSchema,
  //workLocation:
  entryDate: z.date(),
  jobPositionId: z.uuid(),
  storeBranchId: z.uuid(),
})

export const UpdateEmployeeValidationSchema = z.object({
  id: z.uuid(),
  data: CreateEmployeeValidationSchema.partial()
})

export const EmployeeAllowedFiltersSchema = z.object({
  createdAt: z.date().optional().nullable(),
  updatedAt: z.date().optional().nullable(),
  entryDate: z.date().optional().nullable(),
  departmentName: z.string().optional().nullable(),
  jobPositionName: z.string().min(3).optional().nullable(),
})

export const EmployeeAllowedOrderBySchema = z.object({
  field: z.enum(['name', 'createdAt', 'updatedAt', 'entryDate']).optional().nullable(),
  direction: z.enum(['asc', 'desc']).optional().nullable(),
  take: z.number().positive().min(10).max(100).optional().nullable()
})

export const EmployeeArgsSchema = z.object({
  search: z.string().min(2).nullable().optional(),
  pageIndex: z.number().min(1).positive().nullable().optional().default(1),
  filter: EmployeeAllowedFiltersSchema.optional().nullable(),
  orderBy: EmployeeAllowedOrderBySchema.optional().nullable()
})
