import { HelmetOptions } from 'helmet'

export const helmetOptions: HelmetOptions = {
  contentSecurityPolicy: {
    // TODO - Toggle unsafe directives based on environment. i.e: "development", "production" etc
    directives: {
      'default-src': ["'self'"],
      'style-src': ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'],
      'style-src-elem': ["'self'", "'unsafe-inline'", 'https://cdn.jsdelivr.net'],
      'script-src': ["'self'", "'unsafe-inline'", "'unsafe-eval'", 'https://cdn.jsdelivr.net'],
      'img-src': ["'self'", 'raw.githubusercontent.com', 'data:'],
      'connect-src': ["'self'", 'data:', 'blob:', 'https://cdn.jsdelivr.net'],
      'worker-src': ['*', 'blob:']
    }
  }
}
