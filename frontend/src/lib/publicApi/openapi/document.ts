// The OpenAPI 3.1 description of the public API, served at
// GET /api/v1/openapi.json. The usage guide is docs/api.md.

import { PUBLIC_API_BASE } from '@/lib/apiKeys/publicApiPath';
import { schemas } from './components';
import { paths } from './paths';
import type { OpenApiDocument } from './types';

export const openApiDocument: OpenApiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'QP Build Sheet Portal API',
    version: '1.0.0',
    description:
      'Read-only access to build sheet submissions for QP systems. Every request except this document needs an API key issued by a QP admin, sent as Authorization: Bearer <key>.',
  },
  servers: [{ url: PUBLIC_API_BASE }],
  security: [{ apiKey: [] }],
  tags: [
    { name: 'Submissions', description: 'Build sheet submissions' },
    { name: 'Meta', description: 'About the API itself' },
  ],
  paths,
  components: {
    securitySchemes: {
      apiKey: { type: 'http', scheme: 'bearer', description: 'An API key from /admin/api-keys (starts with qpk_)' },
    },
    schemas,
  },
};
