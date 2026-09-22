import { fakerPT_BR as faker } from '@faker-js/faker'
import { randomInt } from 'crypto'
import { PrismaClient } from '@PrismaClient'
import { isDev } from 'src/utils/functions'
import { LOG_LEVEL, logger } from 'src/utils/logger'
import { generateCEP } from 'src/utils/validations/CEP'
import { generateCPF } from 'src/utils/validations/CPF'

// let cepsValids: BrasilCEP_API.CEP_Response[] = []

export async function seedEmployee(prisma: PrismaClient) {
  // await generateOffCEP();
  const employeeExists = await prisma.employee.findFirst()

  if (isDev() && employeeExists === null) {
    logger({
      level: LOG_LEVEL.INFO,
      message: '\n\n🚧  Development mode detected. Starting user seed...\n'
    })
  }
  await createEmployee(prisma)
}

// async function generateOffCEP() {
//   Array.from({ length: quantAddressGeneratedSeed }).map(async () => {
//     const response = await generateCEP()
//     cepsValids.push(response)
//   })
// }

async function createEmployee(prisma: PrismaClient) {
  logger({
    level: LOG_LEVEL.INFO,
    message: 'Seeding employee table...'
  })

  await Promise.all(
    Array.from({ length: 20 }).map(async (_) => {
      const data = await generatedNameSurnameAndCPF(prisma)
      const contact = await generateContact(data?.first_name, data?.last_name)
      const jobPosition = await generateJobPosition(prisma)

      if (!jobPosition) {
        logger({
          level: LOG_LEVEL.ERROR,
          message: 'No job positions found. Please seed job positions before seeding employees.'
        })
        return
      }

      let contactRecord = null

      if (data && contact) {
        ; ((contactRecord = await prisma.contact.create({
          data: {
            email: {
              create: {
                name: 'Email_Pessoal',
                value: contact.email.value
              }
            },
            phone: {
              create: {
                name: 'Celular',
                value: contact.phone.value
              }
            },
            address: {
              create: {
                city: contact.address.city,
                state: contact.address.state,
                street: contact.address.street,
                zipCode: contact.address.zipCode,
                neighborhood: contact.address.neighborhood,
                number: contact.address.number,
                name: contact.address.name,
                complement: contact.address.complement || '',
                country: contact.address.country
              }
            }
          }
        })),
          await prisma.employee.create({
            data: {
              name: data.first_name,
              surname: data.last_name,
              cpf: data.cpf,
              entryDate: new Date(),
              jobPositionId: jobPosition.id,
              contactId: contactRecord.id
              // contact: {
              //   connect: {
              //     id: contactRecord.id
              //   }
              // }
            }
          }))
      }
    })
  )
}

async function generateJobPosition(prisma: PrismaClient) {
  const department =
    (await prisma.jobPosition.findMany({
      distinct: ['department'],
      select: { department: true }
    })) ?? []

  const CountDepartment = department.length

  const randomDepartmentIndex = randomInt(0, CountDepartment - 1)

  const jobPositionsInDepartment = await prisma.jobPosition.findMany({
    where: {
      department: department[randomDepartmentIndex].department
    }
  })

  const countJobPositions = jobPositionsInDepartment.length

  const randomJobPositionIndex = randomInt(0, countJobPositions - 1)

  return await prisma.jobPosition.findUnique({
    where: {
      id: jobPositionsInDepartment[randomJobPositionIndex].id
    }
  })
}

async function generatedNameSurnameAndCPF(prisma: PrismaClient): Promise<{
  first_name: string
  last_name: string
  cpf: string
} | null> {
  let first_name = ''
  let last_name = ''
  let cpf = ''
  let employeeCPFExists
  let attempts = 0
  const MAX_ATTEMPTS = 10

  while (attempts < MAX_ATTEMPTS) {
    first_name = normalizeString(faker.person.firstName().toString())
    last_name = normalizeString(faker.person.lastName().toString())
    cpf = generateCPF()

    employeeCPFExists = await prisma.employee.findUnique({
      where: {
        cpf
      }
    })

    if (!employeeCPFExists) {
      return { first_name, last_name, cpf }
    }
    attempts++
  }
  return null
}

async function generateContact(first_name: string | undefined, last_name: string | undefined) {
  const phone = { nome: 'Celular', value: faker.phone.number().toString() }
  const email = {
    nome: 'Email_Pessoal',
    value: faker.internet.email({ firstName: first_name, lastName: last_name }).toString()
  }
  // const address = await cepsValids[randomInt(0, quantAddressGeneratedSeed -1)];
  const address = await generateCEP()
  return { phone, email, address }
}

function normalizeString(str: string) {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z]/g, '')
    .toLowerCase()
}
