import assert from 'node:assert/strict';
import test from 'node:test';
import { registerMiotPlayerAction } from './player-action.mjs';

test('Miot registers an action in its requested slot and exposes its own dialog handler', async () => {
  let action, handler, dialog;
  const serviceId = 'org.mono.miot.ui-actions';
  const ctx = {
    provide(service, methods) { assert.equal(service, serviceId); handler = methods.openSpeaker; },
    remote: {
      expose(spec) { assert.equal(spec.service, serviceId); assert.ok(spec.methods.openSpeaker); },
      async $mount({ namespace, methods, events }) {
        assert.equal(events, undefined);
        if (namespace === 'mono.plugin-actions-host-service') {
          assert.deepEqual(methods, ['registerAction']);
          return { async registerAction(input) { action = input; } };
        }
        assert.equal(namespace, 'mono.page-dialog-host-service');
        assert.deepEqual(methods, ['openPageDialog']);
        return { async openPageDialog(input) { dialog = input; } };
      },
    },
  };
  await registerMiotPlayerAction(ctx);
  assert.deepEqual(action, { slot: 'player.actions', id: 'speaker', label: '\u5c0f\u7231\u97f3\u7bb1',
    icon: 'speaker', order: 70, handler: { serviceId, method: 'openSpeaker' } });
  assert.equal(dialog, undefined);
  assert.equal(await handler({ interactionId: 'click' }), null);
  assert.deepEqual(dialog, { pageId: 'page', interactionId: 'click' });
});
