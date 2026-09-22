import {
  type Application,
  type IRouter,
  type IRouterMatcher,
  type Request,
  type Response
} from 'express'
import { HttpMethods } from 'src/constants'
import { ROUTES } from '.'
import { InfoController } from '../controllers/info'
import { RootController } from '../controllers/root'

function getHandlerForMethod(express: Application): Record<HttpMethods, IRouterMatcher<IRouter>> {
  return {
    [HttpMethods.GET]: express.get.bind(express),
    [HttpMethods.POST]: express.post.bind(express),
    [HttpMethods.PATCH]: express.patch.bind(express),
    [HttpMethods.PUT]: express.put.bind(express),
    [HttpMethods.DELETE]: express.delete.bind(express)
  }
}

type ROUTE = {
  path: string
  method: HttpMethods
  handler: (req: Request, res: Response) => unknown
}

const ROUTES_TO_REGISTER: ROUTE[] = [
  {
    path: `${ROUTES.INFO}${ROUTES.HEALTHCHECK}`,
    method: HttpMethods.GET,
    handler: InfoController.get
  },
  {
    path: `${ROUTES.ROOT}`,
    method: HttpMethods.GET,
    handler: RootController.get
  }
]

export function initializerRouter(express: Application) {
  ROUTES_TO_REGISTER.forEach(({ path, method, handler }) => {
    const httpHandler = getHandlerForMethod(express)
    httpHandler[method](path, handler)
  })
}
