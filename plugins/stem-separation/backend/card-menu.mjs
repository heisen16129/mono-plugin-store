const callbackService = 'org.mono.stem-separation.ui-actions';

export async function registerStemCardMenu(ctx) {
  const target = await ctx.remote.$mount({ namespace: 'mono.plugin-manager-host-service', methods: ['openPackage'] });
  ctx.provide(callbackService, {
    openPage: async () => {
      await target.openPackage({ pageId: 'page' });
      return null;
    },
  });
  ctx.remote.expose({
    namespace: callbackService, service: callbackService, version: '1.0.0',
    methods: { openPage: {
      input: { type: 'object', properties: { interactionId: { type: 'string', minLength: 36, maxLength: 36 } },
        required: ['interactionId'], additionalProperties: false },
      output: { type: 'null' },
    } },
  });
  const actions = await ctx.remote.$mount({ namespace: 'mono.plugin-actions-host-service', methods: ['registerAction'] });
  await actions.registerAction({ slot: 'plugins.card-actions', id: 'open', label: '\u6253\u5f00\u9875\u9762', handler: { serviceId: callbackService, method: 'openPage' } });
}
