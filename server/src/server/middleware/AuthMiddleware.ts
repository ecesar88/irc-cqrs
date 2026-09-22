import { NextFunction, Request, Response } from 'express'
import { authenticateUser } from '../graphql/schema/auth/service'

export async function AuthMiddleware(
  req: Request & { user?: any },
  res: Response,
  next: NextFunction
) {
  const user = await authenticateUser(req.headers['authorization'] ?? '')

  if (!user) {
    return res.json({
      data: null,
      errors: [{ message: 'You are not authorized.' }]
    })
  }

  req.user = user
  next()
}
