import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface HealthCheckResult {
  status: 'healthy' | 'unhealthy';
  responseTime: number;
  error?: string;
}

export interface OverallHealth {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  checks?: {
    database: HealthCheckResult;
    environment: HealthCheckResult;
  };
}

let cachedHealth: OverallHealth | null = null;
let cacheExpiry: number = 0;
const CACHE_TTL = 30000; // 30 seconds

export function checkEnvironment(): HealthCheckResult {
  const start = Date.now();

  try {
    const requiredVars = ['SUPABASE_URL', 'SUPABASE_ANON_KEY'];
    const missing = requiredVars.filter((key) => !process.env[key]);

    if (missing.length > 0) {
      return {
        status: 'unhealthy',
        responseTime: Date.now() - start,
        error: `Missing environment variables: ${missing.join(', ')}`,
      };
    }

    return {
      status: 'healthy',
      responseTime: Date.now() - start,
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      responseTime: Date.now() - start,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

export async function checkDatabase(
  client?: SupabaseClient
): Promise<HealthCheckResult> {
  const start = Date.now();

  try {
    const supabase =
      client ||
      createClient(
        process.env.SUPABASE_URL || '',
        process.env.SUPABASE_ANON_KEY || ''
      );

    const { data, error } = await supabase
      .from('build_sheets')
      .select('id')
      .limit(1);

    if (error) {
      return {
        status: 'unhealthy',
        responseTime: Date.now() - start,
        error: error.message || 'Database query failed',
      };
    }

    return {
      status: 'healthy',
      responseTime: Date.now() - start,
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      responseTime: Date.now() - start,
      error: error instanceof Error ? error.message : 'Database connection failed',
    };
  }
}

export async function getOverallHealth(
  client?: SupabaseClient,
  useCache: boolean = true
): Promise<OverallHealth> {
  if (useCache && cachedHealth && Date.now() < cacheExpiry) {
    return cachedHealth;
  }

  const envCheck = checkEnvironment();
  const dbCheck = await checkDatabase(client);

  const allHealthy = envCheck.status === 'healthy' && dbCheck.status === 'healthy';

  const result: OverallHealth = {
    status: allHealthy ? 'healthy' : 'unhealthy',
    timestamp: new Date().toISOString(),
    checks: {
      database: dbCheck,
      environment: envCheck,
    },
  };

  if (useCache) {
    cachedHealth = result;
    cacheExpiry = Date.now() + CACHE_TTL;
  }

  return result;
}
