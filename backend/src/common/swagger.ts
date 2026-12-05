import type { INestApplication } from '@nestjs/common';
import {
  DocumentBuilder,
  SwaggerModule,
  type OpenAPIObject,
} from '@nestjs/swagger';

const DESCRIPTION = `Palestinian Villages Knowledge Platform.

**Authentication:** call POST /api/v1/auth/login, then send the returned
accessToken as "Authorization: Bearer <token>" (Authorize button).

**Errors:** every error uses the ErrorResponse schema.`;

const ERROR_SCHEMA = {
  type: 'object',
  properties: {
    statusCode: { type: 'integer', example: 400 },
    error: { type: 'string', example: 'Bad Request' },
    message: {
      oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    },
    path: { type: 'string', example: '/api/v1/villages' },
    timestamp: { type: 'string', format: 'date-time' },
    requestId: { type: 'string' },
  },
  required: ['statusCode', 'error', 'message', 'path', 'timestamp'],
};

const ERROR_CONTENT = {
  'application/json': {
    schema: { $ref: '#/components/schemas/ErrorResponse' },
  },
};

// Adds what cannot be generated from the code: the error format, and the
// properties of Update DTOs (partial copies of the Create DTOs)
function completeDocument(document: OpenAPIObject): OpenAPIObject {
  const schemas = (document.components!.schemas ??= {}) as Record<string, any>;
  schemas.ErrorResponse = ERROR_SCHEMA;

  for (const [name, schema] of Object.entries(schemas)) {
    const create = schemas[name.replace(/^Update/, 'Create')];
    if (!name.startsWith('Update') || !create) continue;
    if (Object.keys(schema.properties ?? {}).length > 0) continue;
    schema.properties = create.properties;
  }

  for (const path of Object.values(document.paths)) {
    for (const operation of Object.values(path) as any[]) {
      operation.responses ??= {};
      for (const [status, response] of Object.entries<any>(
        operation.responses,
      )) {
        if (Number(status) >= 400) response.content = ERROR_CONTENT;
      }
      operation.responses.default = {
        description: 'Error (400, 404, 409, 429, 500, ...)',
        content: ERROR_CONTENT,
      };
    }
  }

  return document;
}

export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('Qaryati API')
    .setDescription(DESCRIPTION)
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = completeDocument(SwaggerModule.createDocument(app, config));
  SwaggerModule.setup('api/docs', app, document);
}