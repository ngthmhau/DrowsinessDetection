import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHistoryApi, formatHistoryApiError } from '../src/features/history/historyApi.js';

test('structured validation errors show a field and message, never object coercion', () => {
  assert.equal(formatHistoryApiError([{loc:['body','events',0,'duration_seconds'], msg:'Input should be greater than or equal to 1', type:'greater_than_equal'}], 422),
    'History API 422: events.0.duration_seconds: Input should be greater than or equal to 1');
  assert.equal(formatHistoryApiError({message:'Session expired'}, 404), 'History API 404: Session expired');
  assert.equal(formatHistoryApiError('Not authenticated', 401), 'History API 401: Not authenticated');
  assert.equal(formatHistoryApiError({}, 500), 'History API 500');
});

test('failed progress request retains the API validation detail in its Error', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ok:false, status:422, json:async()=>({detail:[{loc:['body','events',0,'duration_seconds'],msg:'Duration is too short'}]})});
  try {
    await assert.rejects(createHistoryApi('https://example.test/api', 'test-token').saveProgress('session', {}),
      {message:'History API 422: events.0.duration_seconds: Duration is too short'});
  } finally { globalThis.fetch = originalFetch; }
});
