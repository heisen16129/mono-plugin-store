import { stat } from 'node:fs/promises';
import { groupTracks } from './group.mjs';

const service = 'org.mono.music-dedup.scan';

export async function readCreationTimes(groups) {
  const rows = groups.flat();
  let cursor = 0;
  await Promise.all(Array.from({ length: Math.min(8, rows.length) }, async () => {
    while (cursor < rows.length) {
      const row = rows[cursor++];
      const info = await stat(row.path).catch(() => null);
      const file = info?.isFile() ? info : null;
      row.createdAt = file?.birthtimeMs > 0 ? file.birthtime.toISOString() : null;
      row.fileSizeBytes = file?.size ?? null;
    }
  }));
}

export default {
  name: 'music-dedup',
  inject: ['remote'],
  async apply(ctx) {
    // The menu is registered by this running plugin, not by its manifest.
    try {
      const manager = await ctx.remote.$mount({
        namespace: 'mono.plugin-manager-host-service',
        methods: ['registerCardAction', 'openPackage'],
        events: ['cardActionInvoked'],
      });
      await manager.$subscribe('cardActionInvoked', async ({ actionId }) => {
        if (actionId === 'open') await manager.openPackage({ pageId: 'page' });
      });
      await manager.registerCardAction({ id: 'open', label: '打开页面' });
    } catch (error) {
      console.warn('Music Dedup card menu is unavailable:', error?.message ?? String(error));
    }
    ctx.provide(service, {
      async scan() {
        const library = await ctx.remote.$mount({ namespace: 'mono.library-host-service', methods: ['list'] });
        try {
          const result = groupTracks(await library.list({}));
          await readCreationTimes(result.groups);
          return result;
        } finally {
          await library.$close?.();
        }
      },
    });
    ctx.remote.expose({
      namespace: service, service, version: '1.0.0',
      methods: {
        scan: {
          input: { type: 'object', properties: {}, additionalProperties: false },
          output: { type: 'object', properties: { scanned: { type: 'integer' }, groups: { type: 'array' } },
            required: ['scanned', 'groups'], additionalProperties: false },
        },
      },
    });
  },
};
