import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shouldMigrateBackendUrl } from '../src/features/settings/backendUrlMigration.js';
const old = 'https://sleepalert.13-55-206-245.sslip.io/api';
const current = 'https://sleepalert.54-206-105-107.sslip.io/api';
test('release upgrades migrate the retired host on Android and iOS', () => {
  for (const os of ['android', 'ios']) assert.equal(shouldMigrateBackendUrl(old, current, os, false), true);
});
test('custom servers, web and local development retain their settings', () => {
  for (const saved of [current,'https://custom.example/api','http://192.168.1.4:8000','',null]) {
    assert.equal(shouldMigrateBackendUrl(saved, current, 'android', false), false);
  }
  assert.equal(shouldMigrateBackendUrl(old, current, 'android', true), false);
  assert.equal(shouldMigrateBackendUrl(old, current, 'web', false), false);
});
test('missing or insecure configured URLs never replace the stored server', () => {
  for (const next of ['',null,'not a url','http://192.168.1.5:8000', old]) {
    assert.equal(shouldMigrateBackendUrl(old, next, 'android', false), false);
  }
});
