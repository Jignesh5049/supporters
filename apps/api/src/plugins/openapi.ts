import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import fp from 'fastify-plugin';
import { jsonSchemaTransform, jsonSchemaTransformObject } from 'fastify-type-provider-zod';

export const DOCS_PATH = '/v1/docs';

/**
 * The browsable docs are for development and staging (backend spec, API: "enabled on staging
 * only"). Production never serves them, so the route inventory is not handed to a scanner.
 */
export const docsEnabled = (nodeEnv: string) => nodeEnv === 'development' || nodeEnv === 'staging';

/**
 * OpenAPI 3.1, generated from the Zod route schemas (backend spec, API). Register it before the
 * routes: it records each route as it is added. With `serveDocs` the Swagger UI is mounted at
 * /v1/docs and the JSON at /v1/docs/json; otherwise the document is only available through
 * `app.swagger()` (the contract snapshot, `pnpm openapi:check`).
 */
export const openapiPlugin = fp<{ serveDocs: boolean }>(
  async (app, { serveDocs }) => {
    await app.register(swagger, {
      openapi: {
        openapi: '3.1.0',
        info: {
          title: 'Supporters API',
          description: 'REST API for the Supporters web and mobile apps. All paths are under /v1.',
          version: '1.0.0',
        },
        components: {
          securitySchemes: {
            bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
          },
        },
      },
      transform: jsonSchemaTransform,
      transformObject: jsonSchemaTransformObject,
    });
    if (serveDocs) {
      await app.register(swaggerUi, {
        routePrefix: DOCS_PATH,
        uiConfig: { docExpansion: 'list', deepLinking: false },
        // Swagger UI ships its own script and styles from the same origin; the app-wide CSP
        // (default-src 'none') would block them, so the docs pages carry their own.
        staticCSP: true,
      });
    }
  },
  { name: 'openapi', dependencies: ['env'] },
);
