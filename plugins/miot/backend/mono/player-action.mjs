const callbackService = 'org.mono.miot.ui-actions';

export async function registerMiotPlayerAction(ctx) {
  const target = await ctx.remote.$mount({ namespace: 'mono.page-dialog-host-service', methods: ['openPageDialog'] });
  ctx.provide(callbackService, {
    openSpeaker: async ({ interactionId }) => {
      await target.openPageDialog({ pageId: 'page', interactionId });
      return null;
    },
  });
  ctx.remote.expose({
    namespace: callbackService, service: callbackService, version: '1.0.0',
    methods: { openSpeaker: {
      input: { type: 'object', properties: { interactionId: { type: 'string', minLength: 36, maxLength: 36 } },
        required: ['interactionId'], additionalProperties: false },
      output: { type: 'null' },
    } },
  });
  const actions = await ctx.remote.$mount({ namespace: 'mono.plugin-actions-host-service', methods: ['registerAction'] });
  await actions.registerAction({ slot: 'player.actions', id: 'speaker', label: '\u5c0f\u7231\u97f3\u7bb1', icon: 'speaker', order: 70, handler: { serviceId: callbackService, method: 'openSpeaker' } });
}
