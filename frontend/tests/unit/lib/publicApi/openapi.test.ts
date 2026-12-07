// The OpenAPI description must describe exactly the route files under
// src/pages/api/v1: a route without a path, or a path without a route, fails.
import { readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openApiDocument } from '@/lib/publicApi/openapi/document';
import { schemas } from '@/lib/publicApi/openapi/components';

const V1 = resolve(import.meta.dirname, '../../../../src/pages/api/v1');

function routeFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? routeFiles(join(dir, entry.name)) : [join(dir, entry.name)],
  );
}

// submissions/[reference]/pdf.ts -> /submissions/{reference}/pdf
function specPathOf(file: string): string {
  const route = relative(V1, file).replace(/\\/g, '/').replace(/\.ts$/, '').replace(/(^|\/)index$/, '');
  return `/${route.replace(/\[([^\]]+)\]/g, '{$1}')}`;
}

describe('OpenAPI description', () => {
  it('has a path for every v1 route file and a route file for every path', () => {
    const routes = routeFiles(V1).map(specPathOf).sort();
    expect(routes.length).toBeGreaterThan(0);
    expect(Object.keys(openApiDocument.paths).sort()).toEqual(routes);
  });

  it('declares every path parameter it uses', () => {
    for (const [path, item] of Object.entries(openApiDocument.paths)) {
      const inPath = [...path.matchAll(/\{([^}]+)\}/g)].map(([, name]) => name);
      const declared = (item.get.parameters ?? []).filter((p) => p.in === 'path').map((p) => p.name);
      expect(declared).toEqual(inPath);
    }
  });

  it('points every schema reference at a component', () => {
    const refs = [...JSON.stringify(openApiDocument).matchAll(/"#\/components\/schemas\/(\w+)"/g)].map(([, name]) => name);
    expect(refs.length).toBeGreaterThan(0);
    for (const name of refs) expect(schemas).toHaveProperty(name);
  });

  it('is OpenAPI 3.1 with bearer auth on everything but itself', () => {
    expect(openApiDocument.openapi).toBe('3.1.0');
    expect(openApiDocument.servers).toEqual([{ url: '/api/v1' }]);
    expect(openApiDocument.components.securitySchemes.apiKey).toMatchObject({ type: 'http', scheme: 'bearer' });
    expect(openApiDocument.paths['/openapi.json'].get.security).toEqual([]);
  });

  it('generates the schemas from the Zod contract, without the dialect marker', () => {
    expect(schemas.Submission).not.toHaveProperty('$schema');
    expect(schemas.Submission).toMatchObject({ type: 'object' });
    expect(Object.keys((schemas.Submission as { properties: object }).properties)).toContain('internal_data');
    expect(JSON.stringify(schemas.Error)).toContain('invalid_api_key');
  });
});
