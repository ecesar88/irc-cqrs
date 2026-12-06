import type { useLogger } from 'graphql-yoga'
import nodeColorLog from 'node-color-log'
import type { GQLDefinitions } from '../../utils/types/graphqlDocument'

const getAnonymousOperationMetaData = (listOfOperations: GQLDefinitions): OperationMetaData => {
  const operation = listOfOperations[0]
  const operationMetaData = operation.selectionSet.selections[0]

  const operationType = operation.operation
  const resolverName = operationMetaData.name.value

  return {
    operationType,
    operationName: 'Anonymous',
    resolverName
  }
}

const getNamedOperationMetaData = (
  listOfOperations: GQLDefinitions,
  operationNameFromRequest: string
): OperationMetaData => {
  // biome-ignore lint/style/noNonNullAssertion: controlled unsafe access
  const operationToBeRun = listOfOperations.find(
    (def) => def?.name?.value === operationNameFromRequest
  )!

  // Get the type of the operation: 'query', 'mutation' or 'subscription'
  const typeOfTheOperationToBeRun: OperationType = operationToBeRun.operation

  // Get the name of the root field resolver that runs
  const rootFieldResolverOperationName = operationToBeRun.selectionSet.selections[0].name.value

  return {
    operationType: typeOfTheOperationToBeRun,
    operationName: operationToBeRun.name.value,
    resolverName: rootFieldResolverOperationName
  }
}

/**
 * A request can contain one or more operations. Each operation is named or anonymous.
 *
 * 1. A named operation has a name:
 *
 * mutation deleteClientByIdMutation {
 *   deleteClient(id: 870) { ... }
 * }
 *
 * In this example, the operation name is "deleteClientByIdMutation".
 * The resolver name is "deleteClient".
 *
 * 2. An anonymous operation has no name:
 *
 * {
 *   deleteClient(id: 870) { ... }
 * }
 *
 * The two forms are almost the same. The only difference is the name.
 * For this reason, you cannot batch anonymous operations.
 * A request cannot send more than one anonymous operation at the same time.
 *
 * This function tells if the operation is named or anonymous.
 * The logger needs this information. For an anonymous operation, the data to log
 * (for example, the resolver name and the arguments) is in different fields of the GraphQL AST.
 */
const isOperationNamedOrAnonymous = (operationNameFromRequest?: string | null) => {
  // If the request has no operation name, the operation is anonymous
  if (!operationNameFromRequest) return 'anonymous'
  return 'named'
}

type EventName = 'execute-start' | 'execute-end' | 'subscribe-start' | 'subscribe-end'
type OperationType = 'query' | 'mutation' | 'subscription'

type OperationMetaData = {
  operationType: OperationType
  operationName: string
  resolverName: string
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const gqlLogger: Parameters<typeof useLogger>['0'] = {
  skipIntrospection: false,
  logFn: (eventName: EventName, args1: { args: any }) => {
    // The event is `execute-start`, `execute-end`, `subscribe-start` or `subscribe-end`.
    // For a start event, `args` contains the arguments of execute or subscribe.
    // For an end event, `args` also contains the result.

    // Log only the start events. A start event occurs when the request first arrives at the server.
    if (eventName === 'execute-end' || eventName === 'subscribe-end') {
      return
    }

    const { args } = args1

    const ip = args.contextValue.req.ip

    /**
     * One request can contain two, three or even 10 GraphQL operations.
     *
     * Example:
     * {
     *    "query": "query getClientById { getClientById(id: 3) { id name phone } }",
     *    "operationName": "getClientById"
     * }
     * GraphQL selects the operation to run from the "operationName" parameter.
     * The logger needs data only from that operation, because only that operation runs.
     * For this reason, the code finds that operation in the definitions of the AST. Then it reads the data.
     *
     * The log uses three different names:
     *  query getClientByIdQuery {
     *    getClientById(id: 3) { ... }
     *  }
     *
     * "query": the type of the operation that runs.
     * "getClientByIdQuery": the name of the operation.
     * "getClientById": the name of the resolver that runs. This is the "root field" (or "root operation").
     */

    // Get the operation name from the request
    const operationNameFromRequest = args.contextValue.params.operationName

    /**
     * Get the list of all operations in the request.
     * This list contains all operations in the document that the client sent.
     *
     * This is an example of a typical GraphQL document with multiple operations. Each operation has one root field:
     *
     * query getAllClients {
     *   getAllClients(page: 1) { ... }
     * }
     *
     * mutation deleteClientById {
     *   deleteClient(id: 870) { ... }
     * }
     *
     * query getClientByIdQuery {
     *   getClientById(id: 3) { ... }
     * }
     *
     * query searchForClients {
     *   searchClients(search: "erick") { ... }
     * }
     *
     * mutation CreateMenuEntry {
     *   createMenuEntry(name: "churrasco", description: "teste123", ) { ... }
     * }
     *
     */
    const allOperationsReceived = args.document.definitions as GQLDefinitions

    // Store the operation metadata for the log
    let operationMetaData: OperationMetaData = {} as OperationMetaData

    if (isOperationNamedOrAnonymous(operationNameFromRequest) === 'anonymous') {
      operationMetaData = getAnonymousOperationMetaData(allOperationsReceived)
    }

    if (isOperationNamedOrAnonymous(operationNameFromRequest) === 'named') {
      operationMetaData = getNamedOperationMetaData(allOperationsReceived, operationNameFromRequest)
    }

    const dateString = `[${new Date().toISOString()}]`
    const separator = ' :: '
    const logPrefix = '=> '
    const logElementSeparator = ' // '

    const logger = nodeColorLog
      .append('\n')
      .color('yellow')
      .append(dateString)
      .reset()
      .append(separator)
      .color('magenta')
      .append(`[GQL] ${logPrefix}`)
      .color('cyan')
      .append('EVENT: ')
      .color('green')
      .append(`'${eventName}'`)
      .color('yellow')
      .append(logElementSeparator)
      .color('cyan')
      .append('TYPE: ')
      .color('magenta')
      .append(`${operationMetaData.operationType}`)
      .color('yellow')
      .append(logElementSeparator)
      .color('cyan')
      .append('OPERATION: ')
      .color('green')
      .append(`'${operationMetaData.operationName}'`)
      .color('yellow')
      .append(logElementSeparator)
      .color('cyan')
      .append('RESOLVER: ')
      .color('green')
      .append(`'${operationMetaData.resolverName}'`)
      .color('yellow')
      .append(logElementSeparator)
      .color('cyan')
      .append(' FROM: ')
      .color('green')
      .append(`'${ip}'`)
      .reset()

    logger.log()
  }
}
