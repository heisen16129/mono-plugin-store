import assert from 'node:assert/strict';
import test from 'node:test';
import { registerMiotPlayerAction } from './player-action.mjs';

test('Miot inserts its own playback action, then calls the independent dialog service on click', async () => {
  let click, dispose, registration;
  const calls = [];
  const closed = [];
  const ctx = {
    remote: { $mount: async ({ namespace, methods }) => {
      if (namespace === 'mono.player-actions-host-service') {
        assert.deepEqual(methods, ['registerPlayerAction']);
        return {
          $subscribe: async (event, handler) => {
            assert.equal(event, 'playerActionInvoked');
            click = handler;
            return { close: async () => { closed.push('subscription'); } };
          },
          registerPlayerAction: async action => { registration = action; },
          $close: async () => { closed.push('slot'); },
        };
      }
      assert.equal(namespace, 'mono.page-dialog-host-service');
      assert.deepEqual(methods, ['openPageDialog']);
      return {
        openPageDialog: async input => { calls.push(input); },
        $close: async () => { closed.push('dialog'); },
      };
    } },
    effect: fn => { dispose = fn(); },
  };
  await registerMiotPlayerAction(ctx);
  assert.deepEqual(registration, { id: 'speaker', label: '\u5c0f\u7231\u97f3\u7bb1', icon: 'speaker', order: 70 });
  assert.deepEqual(calls, []);
  await click({ actionId: 'wrong', interactionId: 'token' });
  await click({ actionId: 'speaker' });
  assert.deepEqual(calls, []);
  await click({ actionId: 'speaker', interactionId: 'token' });
  assert.deepEqual(calls, [{ pageId: 'page', interactionId: 'token' }]);
  await dispose();
  await click({ actionId: 'speaker', interactionId: 'another' });
  assert.equal(calls.length, 1);
  assert.deepEqual(closed.sort(), ['dialog', 'slot', 'subscription']);
});
