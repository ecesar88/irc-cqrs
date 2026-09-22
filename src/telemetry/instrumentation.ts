import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node'
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-http'
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http'
import { resourceFromAttributes } from '@opentelemetry/resources'
import { PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics'
import { NodeSDK } from '@opentelemetry/sdk-node'
import { ATTR_SERVICE_NAME } from '@opentelemetry/semantic-conventions'
import { env } from 'src/environment/env'
import { LOG_LEVEL, logger } from 'src/utils/logger'

/**
 * You can run Jaeger with:
 * `docker run -d --name jaeger -p 16686:16686 -p 4317:4317 -p 4318:4318 jaegertracing/all-in-one:latest`.
 *
 * Then go to `http://localhost:16686/`
 */
const initializeOpenTelemetrySDK = () => {
  const sdk = new NodeSDK({
    resource: resourceFromAttributes({
      [ATTR_SERVICE_NAME]: env.APP_NAME
    }),

    // Console setup
    //   traceExporter: new ConsoleSpanExporter(),
    //   metricReader: new PeriodicExportingMetricReader({
    //     exporter: new ConsoleMetricExporter()
    //   }),

    traceExporter: new OTLPTraceExporter({
      url: 'http://localhost:4318/v1/traces'
    }),
    metricReader: new PeriodicExportingMetricReader({
      exporter: new OTLPMetricExporter({
        url: 'http://localhost:4318/v1/metrics'
      })
    }),
    instrumentations: [getNodeAutoInstrumentations()]
  })

  try {
    sdk.start()

    logger({
      level: LOG_LEVEL.INFO,
      message: `[📡]: OpenTelemetry initialization complete`
    })
  } catch (error) {
    logger({
      level: LOG_LEVEL.ERROR,
      message: `[📡]: Error initializing OpenTelemetry`
    })
  }
}

initializeOpenTelemetrySDK()
