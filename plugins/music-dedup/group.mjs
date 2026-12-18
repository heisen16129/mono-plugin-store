import path from 'node:path';

function normalize(value) {
  return value.normalize('NFKC').trim().toLowerCase().replace(/\s+/gu, ' ');
}

export function groupTracks(tracks) {
  const files = new Set();
  const buckets = new Map();
  for (const track of tracks) {
    if (track.sourceProviderId || typeof track.path !== 'string' || !path.isAbsolute(track.path)) continue;
    const file = path.normalize(track.path);
    const key = process.platform === 'win32' ? file.toLowerCase() : file;
    if (files.has(key)) continue;
    files.add(key);
    const title = normalize(track.title ?? '');
    const artists = [...new Set((track.artist ?? []).map(normalize).filter(Boolean))].sort();
    if (!title || !artists.length || !(track.duration > 0)) continue;
    const metadataKey = JSON.stringify([title, artists]);
    if (!buckets.has(metadataKey)) buckets.set(metadataKey, []);
    buckets.get(metadataKey).push({
      id: track.id, path: file, title: track.title, artists: track.artist.join(' / '),
      album: track.album ?? '', duration: track.duration, artwork: track.artwork ?? null,
    });
  }
  const groups = [];
  for (const bucket of buckets.values()) {
    bucket.sort((a, b) => a.duration - b.duration);
    let group = [];
    for (const track of bucket) {
      if (group.length && track.duration - group[0].duration > 2) {
        if (group.length > 1) groups.push(group);
        group = [];
      }
      group.push(track);
    }
    if (group.length > 1) groups.push(group);
  }
  return { scanned: files.size, groups };
}
