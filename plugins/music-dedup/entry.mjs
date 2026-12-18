import { stat } from 'node:fs/promises';
import { groupTracks } from './group.mjs';

const service = 'org.mono.music-dedup.scan';
const callbackService = 'org.mono.music-dedup.ui-actions';

export async function registerMusicDedupAction(ctx) {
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
  await actions.registerAction({ slot: 'plugins.card-actions', id: 'open', label: '打开页面', handler: { serviceId: callbackService, method: 'openPage' } });
}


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
    await registerMusicDedupAction(ctx);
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
