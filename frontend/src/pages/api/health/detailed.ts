import type { APIRoute } from 'astro';
import { getOverallHealth } from '@/lib/health/healthCheck';

export const GET: APIRoute = async () => {
  try {
    const health = await getOverallHealth();

    const status = health.status === 'healthy' ? 200 : 503;

    return new Response(JSON.stringify(health), {
      status,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        checks: {
          database: {
            status: 'unhealthy',
            responseTime: 0,
            error: 'Health check failed',
          },
          environment: {
            status: 'unhealthy',
            responseTime: 0,
            error: 'Health check failed',
          },
        },
      }),
      {
        status: 503,
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );
  }
};
