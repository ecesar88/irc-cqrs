import { SchemaType } from '../graphql/builder'

type AuthScopesType = Record<keyof SchemaType['AuthScopes'], SchemaType['AuthScopes']>

export const AuthScopes: AuthScopesType = {
  isAuthenticated: { isAuthenticated: true }
}
