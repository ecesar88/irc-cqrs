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

// The seeded development user. The stub auth context runs every request as this user.
export const DEV_USERNAME = 'dev_user'

// const QTY_PER_PAGE = 40

export const quantAddressGeneratedSeed = 6

export { HttpStatusCode } from './httpStatusCode'
export * as Regex from './regex'
