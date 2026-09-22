import { fakerPT_BR as faker } from '@faker-js/faker'
import { PrismaClient } from '@PrismaClient'
import { isDev } from 'src/utils/functions'
import { LOG_LEVEL, logger } from 'src/utils/logger'
import { generateCEP } from 'src/utils/validations/CEP'
import { generateCPF } from 'src/utils/validations/CPF'

// let cepsValids: BrasilCEP_API.CEP_Response[] = []

export async function seedCustomerCPF(prisma: PrismaClient) {
  // await generateOffCEP()

  const individualCustomerExists = await prisma.customerCPF.findFirst()
  if (!individualCustomerExists) {
    logger({
      level: LOG_LEVEL.INFO,
      message: '\n\n🚧  Development mode detected. Starting CustomerCPF seed...\n'
    })

    await createIndividualCustomer(prisma)
  }
}

const ADDRESS_TO_GENERATE = 6

// async function generateOffCEP() {
//   for (let i = 0; i < quantAddressGeneratedSeed; i++) {
//     const response = await generateCEP()
//     console.log(response)
//     cepsValids.push(response)
//   }

// Array.from({ length: quantAddressGeneratedSeed }).map(async () => {

// })
// }

async function generatedNameSurnameAndCPF(prisma: PrismaClient): Promise<{
  first_name: string
  last_name: string
  cpf: string
} | null> {
  let first_name = ''
  let last_name = ''
  let cpf = ''
  let userCPFExists
  let attempts = 0
  const MAX_ATTEMPTS = 10

  while (attempts < MAX_ATTEMPTS) {
    first_name = normalizeString(faker.person.firstName().toString())
    last_name = normalizeString(faker.person.lastName().toString())
    cpf = generateCPF()

    userCPFExists = await prisma.customerCPF.findUnique({
      where: {
        cpf
      }
    })
    if (!userCPFExists) {
      return { first_name, last_name, cpf }
    }
    attempts++
  }
  return null
}

async function generateContact(first_name: string | undefined, last_name: string | undefined) {
  const phone = { nome: 'Celular', value: faker.phone.number().toString() }
  const email = {
    Email_Pessoal: faker.internet.email({ firstName: first_name, lastName: last_name }).toString()
  }
  // const address = cepsValids[randomInt(0, quantAddressGeneratedSeed -1)]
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

async function createIndividualCustomer(prisma: PrismaClient) {
  logger({
    level: LOG_LEVEL.INFO,
    message: 'Seeding customerCPF table...'
  })

  await Promise.all(
    Array.from({ length: 30 }).map(async (_) => {
      const data = await generatedNameSurnameAndCPF(prisma)
      const contact = await generateContact(data?.first_name, data?.last_name)
      let contactRecord = null

      if (data && contact) {
        ; ((contactRecord = await prisma.contact.create({
          data: {
            email: {
              create: {
                name: 'Email_Pessoal',
                value: contact.email.Email_Pessoal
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
          await prisma.customerCPF.create({
            data: {
              name: `${data.first_name} ${data.last_name}`,
              cpf: data.cpf,
              contact: {
                connect: {
                  id: contactRecord.id
                }
              }
            }
          }))
      }
    })
  )
}
