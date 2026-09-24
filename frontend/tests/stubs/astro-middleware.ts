// Vitest stand-in for Astro's virtual `astro:middleware` module, which only
// exists inside the Astro build. defineMiddleware is an identity helper.
export const defineMiddleware = <T>(fn: T): T => fn;
