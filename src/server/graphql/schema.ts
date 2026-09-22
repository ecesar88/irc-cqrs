import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

import { writeFileSync } from 'node:fs'

import { printSchema } from 'graphql'
import { builder } from './builder'

import './schema/_errors/errors'
import './schema/_errors/objects'

// import './schema/address/operations'
// import './schema/address/types'

// import './schema/auth/operations'
// import './schema/auth/types'

// import './schema/car/operations'
// import './schema/car/types'

// import './schema/category/operations'
// import './schema/category/types'

import './schema/customer/operations'
import './schema/customer/types'

// import './schema/contact/operations'
// import './schema/contact/types'

// import './schema/corporateCustomer/operations'
// import './schema/corporateCustomer/types'

// import './schema/individualCustomer/operations'
// import './schema/individualCustomer/types'

// import './schema/jobPosition/operations'
// import './schema/jobPosition/types'

import './schema/menu/operations'
import './schema/menu/types'

import './schema/order/operations'
import './schema/order/types'

// import './schema/productVariant/operations'
// import './schema/productVariant/types'

// import './schema/store/operations'
// import './schema/store/types'

// import './schema/storeBranch/operations'
// import './schema/storeBranch/types'

// import './schema/subCategory/operations'
// import './schema/subCategory/types'

// import './schema/user/operations'
// import './schema/user/types'

import './schema/healthcheck/types'

builder.queryType({ description: 'Query types' })
builder.mutationType({ description: 'Mutation types' })

export const schema = builder.toSchema()

// Write the graphql schema to a file so that we can use it on graphql-codegen
writeFileSync(path.join(__dirname, 'schema.graphql'), printSchema(schema))
