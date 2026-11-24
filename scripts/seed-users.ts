// Seed script to create test users for local development
// Run with: bun run scripts/seed-users.ts

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'http://localhost:8000';
const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

const testUsers = [
  {
    email: 'dev@qp.local',
    password: 'DevPassword123!',
    role: 'developer',
    company: 'QP Technologies',
  },
  {
    email: 'admin@qp.local',
    password: 'AdminPassword123!',
    role: 'admin',
    company: 'QP Technologies',
  },
  {
    email: 'client@example.com',
    password: 'ClientPassword123!',
    role: 'client',
    company: 'Example Corp',
  },
];

// The company of each seeded user (#198), found or added by its name.
async function companyId(name: string): Promise<string> {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const { data, error } = await supabaseAdmin
    .from('companies')
    .upsert({ name, slug }, { onConflict: 'slug' })
    .select('id')
    .single();
  if (error || !data) throw new Error(`Failed to seed company ${name}: ${error?.message}`);
  return data.id;
}

async function seedUsers() {
  console.log('Seeding test users...\n');

  for (const user of testUsers) {
    console.log(`Creating user: ${user.email} (${user.role})`);

    // Create user in auth.users
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: user.email,
      password: user.password,
      email_confirm: true,
    });

    if (authError) {
      console.error(`  Error creating auth user: ${authError.message}`);
      continue;
    }

    if (!authData.user) {
      console.error('  Error: No user returned from auth.admin.createUser');
      continue;
    }

    console.log(`  Auth user created: ${authData.user.id}`);

    // Create profile
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .insert({
        id: authData.user.id,
        email: user.email,
        role: user.role,
        company_id: await companyId(user.company),
        is_active: true,
      });

    if (profileError) {
      console.error(`  Error creating profile: ${profileError.message}`);
      continue;
    }

    console.log(`  Profile created successfully\n`);
  }

  console.log('Seeding complete!');
}

seedUsers().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
