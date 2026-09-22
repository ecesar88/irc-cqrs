import { Request, Response } from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

export const RootController = {
  get: async (_req: Request, res: Response) => {
    return res.sendFile(path.join(__dirname, 'index.html'))
  }
}
