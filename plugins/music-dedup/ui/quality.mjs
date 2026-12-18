export function compareGroup(group) {
  const duration = row => row.info?.durationSeconds || row.duration;
  const longest = Math.max(...group.map(duration));
  const sampleRate = Math.max(1, ...group.map(row => row.info?.sampleRateHz ?? 0));
  const losslessBitrate = Math.max(1, ...group.map(row => row.info?.lossless ? row.info.bitrateKbps ?? 0 : 0));
  return group.map(row => {
    const info = row.info ?? {};
    const bitrate = info.bitrateKbps ?? 0;
    const tier = info.lossless ? 3 : bitrate >= 256 ? 2 : bitrate > 0 ? 1 : 0;
    const tierMax = info.lossless ? losslessBitrate : 320;
    const points = 60 * Math.min(1, bitrate / tierMax)
      + 25 * ((info.sampleRateHz ?? 0) / sampleRate)
      + 15 * (duration(row) / longest);
    return { ...row, tier, score: tier ? (tier - 1) * 34 + Math.round(points * .32) : null, points };
  }).sort((a, b) => b.tier - a.tier || b.points - a.points || a.path.localeCompare(b.path));
}
