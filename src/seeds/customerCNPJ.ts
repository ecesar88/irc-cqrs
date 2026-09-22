import { env } from 'src/environment/env'
import { PrismaClient } from '@PrismaClient'
import { LOG_LEVEL, logger } from 'src/utils/logger'
import { generateCNPJ, obterInfoCNPJ, validatorCNPJ } from 'src/utils/validations/CNPJ'
import { fakerPT_BR as faker } from '@faker-js/faker'
import { isDev } from 'src/utils/functions'

const usedCNPJs = new Set<string>()

export async function seedCustomerCNPJ(prisma: PrismaClient) {
  const customerCNPJExists = await prisma.customerCNPJ.findFirst()

  if (isDev() && !customerCNPJExists) {
    logger({
      level: LOG_LEVEL.INFO,
      message: '\n\n🚧  Development mode detected. Starting CustomerCNPJ seed...\n'
    })

    await createCustomerCNPJ(prisma)
  }
}

async function generatedCNPJ(prisma: PrismaClient): Promise<{
  cnpj: string
} | null> {
  let cnpj = ''
  let CNPJExists
  let attempts = 0
  const MAX_ATTEMPTS = 10

  while (attempts < MAX_ATTEMPTS) {
    cnpj = generateCNPJ()

    CNPJExists = await prisma.customerCNPJ.findUnique({
      where: {
        cnpj
      }
    })

    let infoCNPJ = false
    try {
      const testeInfoCNPJ = await obterInfoCNPJ(cnpj)
      if (testeInfoCNPJ.nome) {
        infoCNPJ = true
      }
    }catch (error) {
      console.warn("❌ Não foi possível gerar CNPJ válido")
      infoCNPJ = false
    }

    if (!CNPJExists && infoCNPJ && !usedCNPJs.has(cnpj)) {
      usedCNPJs.add(cnpj)
      return { cnpj }
    }

    attempts++
  }
  return null
}

async function createCustomerCNPJ(prisma: PrismaClient) {
  logger({
    level: LOG_LEVEL.INFO,
    message: 'Seeding customerCNPJ table...'
  })

   await Promise.all(
    Array.from({ length: 12 }).map(async () => {
      const cnpj = await generatedCNPJ(prisma)
      if (cnpj) {
        const infoCNPJ = await obterInfoCNPJ(cnpj.cnpj)

        const phoneData = [
          { name: 'Telefone Principal', value: String(infoCNPJ.telefone ?? faker.phone.number()) },
          { name: 'Telefone Secundário', value: String(infoCNPJ.telefone2 ?? faker.phone.number()) }
        ]

        const contact = await prisma.contact.create({
          data: {
            phone: {
              createMany: {
                data: phoneData
              }
            },
            email: {
              createMany: {
                data: [
                  {
                    name: 'Email Comercial',
                    value: faker.internet.email({ firstName: infoCNPJ.nome_fantasia }).toString()
                  },
                  {
                    name: 'Email Contábil',
                    value: faker.internet
                      .email({ firstName: `${infoCNPJ.nome_fantasia}.contabil` })
                      .toString()
                  }
                ]
              }
            },
            address: {
              create: {
                name: 'Endereço Comercial',
                zipCode: infoCNPJ.endereco.cep,
                state: infoCNPJ.endereco.uf,
                city: infoCNPJ.endereco.municipio,
                country: 'Brasil',
                street: infoCNPJ.endereco.logradouro,
                neighborhood: infoCNPJ.endereco.bairro,
                number: infoCNPJ.endereco.numero
              }
            }
          }
        })

        console.log(contact)

        return await prisma.customerCNPJ.create({
          data: {
            cnpj: cnpj.cnpj,
            companyName: infoCNPJ.nome,
            fantasyName: infoCNPJ.nome_fantasia,
            municipalRegistration: faker.string.numeric(10),
            stateRegistration: faker.string.numeric(10),
            createdAt: new Date(),
            contact: {
              connect: {
                id: contact.id
              }
            }
          }
        })
      }
    })
  )
}
