import { faker } from '@faker-js/faker'
import { PrismaClient } from '@PrismaClient'
import { LOG_LEVEL, logger } from 'src/utils/logger'

const departments = {
  TI: [
    'Desenvolvedor',
    'Engenheiro de Software',
    'Analista de Sistemas',
    'DevOps',
    'QA'
  ],
  RH: [
    'Analista de RH',
    'Recrutador',
    'Business Partner'
  ],
  Financeiro: [
    'Analista Financeiro',
    'Controller',
    'Contador'
  ],
  Comercial: [
    'Vendedor',
    'Executivo de Contas'
  ],
  Marketing: [
    'Analista de Marketing',
    'Social Media',
    'Designer'
  ]
} as const

const seniorities = ['Júnior', 'Pleno', 'Sênior']

function baseWageBySeniority(seniority: string) {
  switch (seniority) {
    case 'Júnior':
      return faker.number.int({ min: 2500, max: 4000 })
    case 'Pleno':
      return faker.number.int({ min: 5000, max: 8000 })
    case 'Sênior':
      return faker.number.int({ min: 9000, max: 15000 })
    default:
      return faker.number.int({ min: 3000, max: 6000 })
  }
}

export async function seedJobPositions(prisma: PrismaClient) {

  logger({ level: LOG_LEVEL.INFO, message: 'Creating job positions...' });

  const data = []

  for (const [department, roles] of Object.entries(departments)) {
    for (const role of roles) {
      const seniority = faker.helpers.arrayElement(seniorities)
      const baseWage = baseWageBySeniority(seniority)

      data.push({
        name: role,
        department,
        seniority,
        baseWage,
        bonus: faker.datatype.boolean()
          ? faker.number.int({ min: 500, max: 3000 })
          : null,
        description: faker.lorem.sentence()
      })
    }
  }

  await prisma.jobPosition.createMany({
    data,
  })

  console.log(`✅ ${data.length} JobPositions criadas`)
}
