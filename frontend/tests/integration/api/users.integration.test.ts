// Integration tests for user API endpoints
// Part of Milestone 2: Admin & Permissions
// TDD: Red-Green-Refactor

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'http://localhost:8000';
const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';
const API_BASE_URL = 'http://localhost:4321';

const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

describe('User API Integration Tests', () => {
  let testUserId: string;
  let devServer: any;

  beforeAll(async () => {
    // Note: Assumes dev server is already running
    // In CI, this would be started automatically
  });

  afterAll(async () => {
    // Cleanup test user if created
    if (testUserId) {
      await supabaseAdmin.from('profiles').delete().eq('id', testUserId);
      await supabaseAdmin.auth.admin.deleteUser(testUserId);
    }
  });

  describe('GET /api/users', () => {
    it('should return list of users', async () => {
      const response = await fetch(`${API_BASE_URL}/api/users`);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(Array.isArray(data)).toBe(true);
      expect(data.length).toBeGreaterThan(0);
      expect(data[0]).toHaveProperty('id');
      expect(data[0]).toHaveProperty('email');
      expect(data[0]).toHaveProperty('role');
    });
  });

  describe('POST /api/users', () => {
    it('should create a new user', async () => {
      const newUser = {
        email: `test-${Date.now()}@example.com`,
        password: 'TestPassword123!',
        role: 'client',
        company_name: 'Test Company',
      };

      const response = await fetch(`${API_BASE_URL}/api/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUser),
      });

      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data).toHaveProperty('id');
      expect(data.email).toBe(newUser.email);
      expect(data.role).toBe(newUser.role);
      expect(data.company_name).toBe(newUser.company_name);
      expect(data.is_active).toBe(true);

      testUserId = data.id;
    });

    it('should return 400 for invalid user data', async () => {
      const invalidUser = {
        email: 'invalid-email',
        password: '123',
      };

      const response = await fetch(`${API_BASE_URL}/api/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invalidUser),
      });

      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/users/[id]', () => {
    it('should return user by id', async () => {
      // Use existing dev user
      const users = await supabaseAdmin.from('profiles').select('*').limit(1).single();
      const userId = users.data?.id;

      const response = await fetch(`${API_BASE_URL}/api/users/${userId}`);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.id).toBe(userId);
    });

    it('should return 404 for non-existent user', async () => {
      const response = await fetch(`${API_BASE_URL}/api/users/00000000-0000-0000-0000-000000000000`);

      expect(response.status).toBe(404);
    });
  });

  describe('PATCH /api/users/[id]', () => {
    it('should update user', async () => {
      if (!testUserId) {
        // Create a test user first
        const newUser = {
          email: `test-${Date.now()}@example.com`,
          password: 'TestPassword123!',
          role: 'client',
        };

        const createResponse = await fetch(`${API_BASE_URL}/api/users`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newUser),
        });

        const created = await createResponse.json();
        testUserId = created.id;
      }

      const updates = {
        company_name: 'Updated Company',
      };

      const response = await fetch(`${API_BASE_URL}/api/users/${testUserId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });

      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.company_name).toBe(updates.company_name);
    });
  });

  describe('POST /api/users/[id]/deactivate', () => {
    it('should deactivate user', async () => {
      if (!testUserId) {
        const newUser = {
          email: `test-${Date.now()}@example.com`,
          password: 'TestPassword123!',
          role: 'client',
        };

        const createResponse = await fetch(`${API_BASE_URL}/api/users`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newUser),
        });

        const created = await createResponse.json();
        testUserId = created.id;
      }

      const response = await fetch(`${API_BASE_URL}/api/users/${testUserId}/deactivate`, {
        method: 'POST',
      });

      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.is_active).toBe(false);
    });
  });

  describe('DELETE /api/users/[id]', () => {
    it('should delete user', async () => {
      if (!testUserId) {
        const newUser = {
          email: `test-${Date.now()}@example.com`,
          password: 'TestPassword123!',
          role: 'client',
        };

        const createResponse = await fetch(`${API_BASE_URL}/api/users`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newUser),
        });

        const created = await createResponse.json();
        testUserId = created.id;
      }

      const response = await fetch(`${API_BASE_URL}/api/users/${testUserId}`, {
        method: 'DELETE',
      });

      expect(response.status).toBe(204);

      // Verify user is deleted
      const getResponse = await fetch(`${API_BASE_URL}/api/users/${testUserId}`);
      expect(getResponse.status).toBe(404);

      testUserId = '';
    });
  });
});
