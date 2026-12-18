const ownService = 'org.mono.folia-bravais.card-menu';

async function registerHomepageButton(ctx) {
  let menus, switching;
  try {
    menus = await ctx.remote.$mount({
      namespace: 'mono.plugin-manager-host-service',
      methods: ['registerCardAction'],
      events: ['cardActionInvoked'],
    });
    switching = await ctx.remote.$mount({
      namespace: 'mono.interface-switch-host-service',
      methods: ['switchInterface'],
    });
    await menus.$subscribe('cardActionInvoked', async ({ actionId, interactionId }) => {
      if (actionId === 'use-as-home' && typeof interactionId === 'string') {
        await switching.switchInterface({ slotId: 'folia-home-layout', interactionId });
      }
    });
    await menus.registerCardAction({ id: 'use-as-home', label: '使用此插件作为主页', purpose: 'switch-interface' });
  } catch (error) {
    await Promise.allSettled([menus?.$close(), switching?.$close()]);
    console.warn('Folia card menu unavailable:', error?.message ?? String(error));
  }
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
