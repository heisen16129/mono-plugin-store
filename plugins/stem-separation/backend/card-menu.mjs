export async function registerStemCardMenu(ctx) {
  let manager;
  try {
    manager = await ctx.remote.$mount({
      namespace: 'mono.plugin-manager-host-service',
      methods: ['registerCardAction', 'openPackage'],
      events: ['cardActionInvoked'],
    });
    await manager.$subscribe('cardActionInvoked', async ({ actionId }) => {
      if (actionId === 'open') await manager.openPackage({ pageId: 'page' });
    });
    await manager.registerCardAction({ id: 'open', label: '打开页面' });
  } catch (error) {
    await manager?.$close().catch(() => {});
    console.warn('Stem separation card menu unavailable:', error?.message ?? String(error));
  }
}
