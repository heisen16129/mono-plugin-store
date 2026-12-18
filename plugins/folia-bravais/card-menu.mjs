const ownService = 'org.mono.folia-bravais.card-menu';

const callbackService = 'org.mono.folia-bravais.ui-actions';

export async function registerHomepageButton(ctx) {
  const target = await ctx.remote.$mount({ namespace: 'mono.interface-switch-host-service', methods: ['switchInterface'] });
  ctx.provide(callbackService, {
    setHomepage: async ({ interactionId }) => {
      await target.switchInterface({ slotId: 'folia-home-layout', interactionId });
      return null;
    },
  });
  ctx.remote.expose({
    namespace: callbackService, service: callbackService, version: '1.0.0',
    methods: { setHomepage: {
      input: { type: 'object', properties: { interactionId: { type: 'string', minLength: 36, maxLength: 36 } },
        required: ['interactionId'], additionalProperties: false },
      output: { type: 'null' },
    } },
  });
  const actions = await ctx.remote.$mount({ namespace: 'mono.plugin-actions-host-service', methods: ['registerAction'] });
  await actions.registerAction({ slot: 'plugins.card-actions', id: 'use-as-home', label: '\u4f7f\u7528\u6b64\u63d2\u4ef6\u4f5c\u4e3a\u4e3b\u9875', purpose: 'switch-interface', handler: { serviceId: callbackService, method: 'setHomepage' } });
}

export default {
  inject: ['remote'],
  async apply(ctx) {
    ctx.provide(ownService, { ready: () => true });
    ctx.remote.expose({ namespace: ownService, service: ownService, version: '1.0.0', methods: {
      ready: { input: { type: 'object', additionalProperties: false }, output: { type: 'boolean' } },
    } });
    await registerHomepageButton(ctx);
  },
};
