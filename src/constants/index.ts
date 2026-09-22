import path from 'node:path'

export enum HttpMethods {
  GET = 'GET',
  POST = 'POST',
  PUT = 'PUT',
  PATCH = 'PATCH',
  DELETE = 'DELETE'
}

export const PUBLIC_FOLDER_NAME = 'public'
export const PUBLIC_FOLDER_PATH = path.join(process.cwd(), PUBLIC_FOLDER_NAME)

export const DEFAULT_PAGE_SIZE = 10

// const QTY_PER_PAGE = 40

//Constante que define a quantidade de dígitos do CNPJ e CPF
export const CPNJ_LENGTH = 14
export const CPF_LENGTH = 11
export const quantAddressGeneratedSeed = 6

export { HttpStatusCode } from './httpStatusCode'
export * as Regex from './regex'
