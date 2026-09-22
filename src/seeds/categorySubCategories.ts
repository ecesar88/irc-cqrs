import { PrismaClient } from '@PrismaClient'
import { isDev } from 'src/utils/functions'
import { LOG_LEVEL, logger } from 'src/utils/logger'

export async function seedCategoriesAndSubcategories(prisma: PrismaClient) {
  const categoryExists = await prisma.category.findFirst()
  const subcategoryExists = await prisma.subCategory.findFirst()

  if (isDev() && categoryExists === null && subcategoryExists === null) {
    logger({
      level: LOG_LEVEL.INFO,
      message: '\n\n🚧  Development mode detected. Starting category and subcategory seed...\n'
    })

    await createCategories(prisma)
    await createSubcategories(prisma)
  }
}

async function createCategories(prisma: PrismaClient) {
  return Promise.all(
    CategoryNames.map(async (name) => {
      await prisma.category.create({
        data: {
          name
        }
      })
    })
  )
}

async function createSubcategories(prisma: PrismaClient) {
  return Promise.all(
    CategoryNames.map(async (categoryName) => {
      const category = await prisma.category.findUnique({
        where: { name: categoryName }
      })

      if (category === null) {
        return
      }

      if (category.name === 'Eletrônicos') {
        return Promise.all(
          SubEletronicos.map(async (subName) => {
            await prisma.subCategory.create({
              data: {
                name: subName,
                categoryId: category?.id
              }
            })
          })
        )
      }

      if (category.name === 'Livros') {
        return Promise.all(
          SubLivros.map(async (subName) => {
            await prisma.subCategory.create({
              data: {
                name: subName,
                categoryId: category?.id
              }
            })
          })
        )
      }

      if (category.name === 'Roupas') {
        return Promise.all(
          SubRoupas.map(async (subName) => {
            await prisma.subCategory.create({
              data: {
                name: subName,
                categoryId: category?.id
              }
            })
          })
        )
      }

      if (category.name === 'Informática') {
        return Promise.all(
          SubInformatica.map(async (subName) => {
            await prisma.subCategory.create({
              data: {
                name: subName,
                categoryId: category?.id
              }
            })
          })
        )
      }

      if (category.name === 'Móveis') {
        return Promise.all(
          SubMoveis.map(async (subName) => {
            await prisma.subCategory.create({
              data: {
                name: subName,
                categoryId: category?.id
              }
            })
          })
        )
      }

      if (category.name === 'Brinquedos') {
        return Promise.all(
          SubBrinquedos.map(async (subName) => {
            await prisma.subCategory.create({
              data: {
                name: subName,
                categoryId: category?.id
              }
            })
          })
        )
      }

      if (category.name === 'Ferramentas') {
        return Promise.all(
          SubFerramentas.map(async (subName) => {
            await prisma.subCategory.create({
              data: {
                name: subName,
                categoryId: category?.id
              }
            })
          })
        )
      }
    })
  )
}



const CategoryNames = [
  'Eletrônicos',
  'Livros',
  'Roupas',
  'Informática',
  'Móveis',
  'Brinquedos',
  'Ferramentas'
]

const SubEletronicos = ['Celulares', 'Televisores', 'Fones de Ouvido', 'Câmeras', 'Smartwatches']

const SubLivros = [
  'Ficção',
  'Não-Ficção',
  'Autoajuda',
  'Romance',
  'Biografias',
  'Ciência',
  'História',
  'Infantil',
  'Fantasia',
  'Mistério',
  'Comédia',
  'Drama',
  'Terror',
  'Aventura',
  'Poesia',
  'HQs',
  'Clássicos',
  'Religião',
  'Educação',
  'Culinária',
  'Viagens',
  'Negócios',
  'Saúde',
  'Tecnologia',
  'Artes',
  'Esportes',
  'Política'
]

const SubRoupas = [
  'Camisetas',
  'Calças',
  'Vestidos',
  'Jaquetas',
  'Roupas Íntimas',
  'Calçados',
  'Acessórios',
  'Roupas Esportivas',
  'Roupas de Banho',
  'Roupas de Frio'
]

const SubInformatica = [
  'Notebooks',
  'Desktops',
  'Monitores',
  'Periféricos',
  'Componentes',
  'Redes',
  'Armazenamento',
  'Software',
  'Acessórios'
]

const SubMoveis = ['Sofás', 'Camas', 'Mesas', 'Cadeiras', 'Armários', 'Estantes', 'Escrivaninhas']

const SubBrinquedos = [
  'Bonecas',
  'Carrinhos',
  'Quebra-cabeças',
  'Jogos de Tabuleiro',
  'Brinquedos Educativos',
  'Pelúcias',
  'Action Figures',
  'Brinquedos ao Ar Livre',
  'Brinquedos de Construção',
  'Brinquedos Eletrônicos',
  'Bolas',
  'Instrumentos Musicais'
]

const SubFerramentas = [
  'Ferramentas Manuais',
  'Ferramentas Elétricas',
  'Ferramentas de Jardim',
  'Ferramentas de Medição',
  'Ferramentas de Corte',
  'Ferramentas de Fixação',
  'Ferramentas de Pintura',
  'Ferramentas de Soldagem',
  'Ferramentas de Limpeza',
  'Ferramentas de Segurança',
  'Alicates',
  'Chaves de Fenda',
  'Martelos',
  'Serrotes',
  'Furadeiras',
  'Parafusadeiras',
  'Lixas',
  'Níveis',
  'Trenas',
  'Chaves Inglesas',
  'Serras Elétricas',
  ''
]
