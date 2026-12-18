const ACTIONS = 'mono.player-actions-host-service';
const DIALOG = 'mono.page-dialog-host-service';

export async function registerMiotPlayerAction(ctx) {
  const player = await ctx.remote.$mount({
    namespace: ACTIONS, methods: ['registerPlayerAction'], events: ['playerActionInvoked'],
  });
  let dialog;
  let subscription;
  let stopped = false;
  let closed;
  function close() {
    stopped = true;
    return closed ??= (async () => {
      if (subscription) await Promise.allSettled([subscription.close()]);
      await Promise.allSettled([player.$close(), dialog?.$close()]);
    })();
  }
  try {
    dialog = await ctx.remote.$mount({ namespace: DIALOG, methods: ['openPageDialog'] });
    subscription = await player.$subscribe('playerActionInvoked', async event => {
      if (stopped || event?.actionId !== 'speaker' || typeof event.interactionId !== 'string') return;
      try { await dialog.openPageDialog({ pageId: 'page', interactionId: event.interactionId }); }
      catch (error) { if (!stopped) console.warn('[miot] Could not open the speaker panel', error); }
    });
    await player.registerPlayerAction({ id: 'speaker', label: '小爱音箱', icon: 'speaker', order: 70 });
    ctx.effect(() => close);
  } catch (error) {
    await close();
    throw error;
  }
}
