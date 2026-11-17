// Seed test submissions with various form field types
// For testing Issue #15 - Admin Submission Management

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { join } from 'path';
import { assertLocalOrAllowed } from './lib/supabaseTarget.ts';

// Load environment variables from frontend/.env
const envPath = join(import.meta.dir, '../frontend/.env');
const envContent = readFileSync(envPath, 'utf-8');
const envVars: Record<string, string> = {};

envContent.split('\n').forEach(line => {
  const match = line.match(/^([^=]+)=(.*)$/);
  if (match) {
    envVars[match[1].trim()] = match[2].trim();
  }
});

const supabaseUrl = envVars.PUBLIC_SUPABASE_URL || 'http://localhost:8000';
const supabaseKey = envVars.SUPABASE_SERVICE_ROLE_KEY || '';

// Test submissions are fake data: refuse a non-local project unless --allow-remote is passed.
assertLocalOrAllowed('seed-submissions.ts', supabaseUrl, process.argv.slice(2));

if (!supabaseKey) {
  console.error('❌ SUPABASE_SERVICE_ROLE_KEY not found in frontend/.env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function seedSubmissions() {
  console.log('🌱 Seeding test submissions...');

  // Get existing users
  const { data: users, error: usersError } = await supabase
    .from('profiles')
    .select('id, email, role')
    .limit(3);

  if (usersError || !users || users.length === 0) {
    console.error('❌ No users found. Please run seed-users.ts first');
    process.exit(1);
  }

  const clientUser = users.find(u => u.role === 'client');
  const adminUser = users.find(u => u.role === 'admin');

  if (!clientUser) {
    console.error('❌ No client user found');
    process.exit(1);
  }

  // Sample form data with various field types
  const submissions = [
    {
      user_id: clientUser.id,
      form_id: 'unified_build_sheet',
      status: 'draft',
      // No document number/revision snapshot: a draft has not been
      // submitted, so there is nothing to snapshot yet.
      form_data: {
        // Text inputs
        company_name: 'Acme Corporation',
        contact_person: 'John Smith',
        email: 'john@acme.com',
        phone: '+1-555-0123',
        
        // Number inputs
        quantity: 1000,
        thickness: 0.5,
        width: 100.5,
        length: 200.75,
        
        // Select/dropdown
        material_type: 'Silicon',
        package_type: 'QFN',
        service_type: 'Back Grinding',
        
        // Checkboxes
        services_requested: ['back_grinding', 'dicing'],
        quality_requirements: ['visual_inspection', 'electrical_test'],
        
        // Radio buttons
        priority: 'standard',
        shipping_method: 'air_freight',
        
        // Date inputs
        required_date: '2026-10-15',
        order_date: '2026-09-15',
        
        // Textarea
        special_instructions: 'Please handle with care. Temperature-sensitive materials.',
        notes: 'Rush order for prototype run',
        
        // File references (would be actual files in production)
        attachments: [
          { name: 'spec_sheet.pdf', size: 245678, type: 'application/pdf' },
          { name: 'drawing.dwg', size: 1234567, type: 'application/dwg' },
        ],
        
        // Nested objects
        shipping_address: {
          street: '123 Main St',
          city: 'San Jose',
          state: 'CA',
          zip: '95110',
          country: 'USA',
        },
        
        // Arrays of objects
        line_items: [
          { part_number: 'PART-001', quantity: 500, unit_price: 1.50 },
          { part_number: 'PART-002', quantity: 500, unit_price: 2.00 },
        ],
      },
      review_notes: null,
    },
    {
      user_id: clientUser.id,
      form_id: 'unified_build_sheet',
      status: 'submitted',
      document_number: 'FM-PLACEHOLDER',
      document_revision: 'A',
      form_data: {
        company_name: 'TechStart Inc',
        contact_person: 'Sarah Johnson',
        email: 'sarah@techstart.com',
        phone: '+1-555-0456',
        quantity: 5000,
        thickness: 0.3,
        material_type: 'GaN',
        package_type: 'BGA',
        service_type: 'Dicing',
        services_requested: ['dicing', 'assembly'],
        priority: 'high',
        required_date: '2026-09-30',
        special_instructions: 'High precision required. Critical for customer demo.',
      },
      review_notes: null,
    },
    {
      user_id: clientUser.id,
      form_id: 'unified_build_sheet',
      status: 'under_review',
      document_number: 'FM-PLACEHOLDER',
      document_revision: 'A',
      form_data: {
        company_name: 'MicroDevices Ltd',
        contact_person: 'Robert Chen',
        email: 'robert@microdevices.com',
        phone: '+1-555-0789',
        quantity: 2500,
        thickness: 0.4,
        material_type: 'SiC',
        package_type: 'DIP',
        service_type: 'Assembly',
        services_requested: ['assembly', 'testing'],
        priority: 'urgent',
        required_date: '2026-09-20',
        special_instructions: 'Expedited processing requested.',
        shipping_address: {
          street: '456 Tech Blvd',
          city: 'Austin',
          state: 'TX',
          zip: '78701',
          country: 'USA',
        },
      },
      review_notes: 'Started processing. ETA: 3 days',
    },
    {
      user_id: clientUser.id,
      form_id: 'unified_build_sheet',
      status: 'approved',
      document_number: 'FM-PLACEHOLDER',
      document_revision: 'A',
      form_data: {
        company_name: 'NanoTech Solutions',
        contact_person: 'Lisa Wang',
        email: 'lisa@nanotech.com',
        phone: '+1-555-0321',
        quantity: 10000,
        thickness: 0.2,
        material_type: 'Silicon',
        package_type: 'QFP',
        service_type: 'Back Grinding',
        services_requested: ['back_grinding'],
        priority: 'standard',
        required_date: '2026-09-10',
        special_instructions: 'Standard processing',
      },
      review_notes: 'Completed successfully. Shipped on 2026-09-08',
    },
    {
      user_id: adminUser?.id || clientUser.id,
      form_id: 'unified_build_sheet',
      status: 'submitted',
      document_number: 'FM-PLACEHOLDER',
      document_revision: 'A',
      form_data: {
        company_name: 'Global Semiconductors',
        contact_person: 'Michael Brown',
        email: 'michael@globalsemi.com',
        phone: '+1-555-0654',
        quantity: 7500,
        thickness: 0.35,
        material_type: 'GaAs',
        package_type: 'SOIC',
        service_type: 'OCPP/OMPP',
        services_requested: ['ocpp', 'ompp', 'testing'],
        priority: 'high',
        required_date: '2026-09-25',
        special_instructions: 'Military-grade requirements. Full documentation needed.',
        quality_requirements: ['visual_inspection', 'electrical_test', 'x_ray'],
        attachments: [
          { name: 'mil_spec.pdf', size: 567890, type: 'application/pdf' },
          { name: 'test_plan.xlsx', size: 123456, type: 'application/vnd.ms-excel' },
        ],
      },
      review_notes: null,
    },
    {
      user_id: clientUser.id,
      form_id: 'unified_build_sheet',
      status: 'submitted',
      document_number: 'FM-PLACEHOLDER',
      document_revision: 'A',
      form_data: {
        company_name: 'Innovation Labs',
        contact_person: 'Emily Davis',
        email: 'emily@innovationlabs.com',
        phone: '+1-555-0987',
        quantity: 3000,
        thickness: 0.45,
        material_type: 'Silicon',
        package_type: 'LGA',
        service_type: 'Dicing',
        services_requested: ['dicing'],
        priority: 'standard',
        required_date: '2026-10-01',
        special_instructions: 'Standard dicing process',
      },
      review_notes: null,
    },
  ];

  // Insert submissions
  const { data, error } = await supabase
    .from('build_sheets')
    .insert(submissions)
    .select();

  if (error) {
    console.error('❌ Error seeding submissions:', error);
    process.exit(1);
  }

  console.log(`✅ Created ${data?.length || 0} test submissions`);
  console.log('\nSubmissions by status:');
  console.log(`  - Draft: 1`);
  console.log(`  - Submitted: 3`);
  console.log(`  - Processing: 1`);
  console.log(`  - Completed: 1`);
  console.log('\nTest features at: http://localhost:4321/admin/submissions');
  console.log('  - Search by company name, contact, email');
  console.log('  - Filter by status');
  console.log('  - Select and bulk update status');
  console.log('  - Export to CSV');
}

seedSubmissions().catch(console.error);
