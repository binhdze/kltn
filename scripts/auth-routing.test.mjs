import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeRole, roleHome, safeRedirect } from '../src/utils/authRouting.js';

test('normalizes backend and frontend role forms', () => {
  assert.equal(normalizeRole('ROLE_ADMIN'), 'admin');
  assert.equal(normalizeRole('partner'), 'partner');
  assert.equal(normalizeRole('unknown'), null);
});

test('keeps safe internal destinations and rejects external redirects', () => {
  assert.equal(safeRedirect('/orders?status=pending'), '/orders?status=pending');
  assert.equal(safeRedirect('//example.com', '/'), '/');
  assert.equal(safeRedirect('/login', '/profile'), '/profile');
  assert.equal(safeRedirect('/orders\\example.com', '/'), '/');
});

test('returns a role-specific fallback', () => {
  assert.equal(roleHome('admin'), '/admin');
  assert.equal(roleHome('partner'), '/partner');
  assert.equal(roleHome('user'), '/');
});
