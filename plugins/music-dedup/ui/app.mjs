import { connectHost, openService } from './host.mjs';
import { compareGroup } from './quality.mjs';
import { applyTheme } from './theme.mjs';

const button = document.querySelector('#scan');
const status = document.querySelector('#status');
const feedback = document.querySelector('#feedback');
const results = document.querySelector('#results');
const filters = document.querySelector('#filters');
const all = document.querySelector('#all');
const duplicates = document.querySelector('#duplicates');
const deleteDialog = document.querySelector('#delete-dialog');
const deletePath = document.querySelector('#delete-path');
const deleteCancel = document.querySelector('#delete-cancel');
const deleteConfirm = document.querySelector('#delete-confirm');
const date = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'medium' });
const sizeNumber = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });

function formatFileSize(bytes) {
  if (!Number.isSafeInteger(bytes) || bytes < 0) return '大小未知';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${sizeNumber.format(bytes / 1024)} KiB`;
  if (bytes < 1024 ** 3) return `${sizeNumber.format(bytes / 1024 ** 2)} MiB`;
  return `${sizeNumber.format(bytes / 1024 ** 3)} GiB`;
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

async function copyPath(path) {
  const selection = element('textarea');
  selection.value = path;
  selection.className = 'clipboard';
  selection.readOnly = true;
  const focus = document.activeElement;
  document.body.append(selection);
  try {
    selection.select();
    if (!document.execCommand('copy')) await navigator.clipboard.writeText(path);
  } finally {
    selection.remove();
    focus?.focus();
  }
}

function displayPath(path) {
  // Keep the extended path for filesystem operations and use Explorer syntax in the UI.
  return path.replace(/^\\\\\?\\UNC\\/i, '\\\\').replace(/^\\\\\?\\(?=[a-z]:\\)/i, '');
}

deleteCancel.onclick = () => deleteDialog.close('cancel');
deleteConfirm.onclick = () => deleteDialog.close('delete');

async function deleteTrack(request, row, path) {
  deletePath.textContent = path;
  deleteDialog.returnValue = '';
  const decision = new Promise(resolve => {
    deleteDialog.addEventListener('close', () => resolve(deleteDialog.returnValue), { once: true });
  });
  deleteDialog.showModal();
  if (await decision !== 'delete') return;

  results.inert = true;
  button.disabled = true;
  let library;
  try {
    library = await openService(request, 'mono.library-host-service');
    await library.call('deleteLocalTrack', { trackId: row.id });
    await scan(request);
  } finally {
    await library?.close();
    results.inert = false;
    button.disabled = false;
  }
}

function action(label, perform) {
  const control = element('button', label);
  control.onclick = async () => {
    feedback.textContent = '';
    try { await perform(); }
    catch (error) { feedback.textContent = `${label}失败 · ${error.message}`; }
  };
  return control;
}

function filterVersions(duplicatesOnly) {
  results.classList.toggle('duplicates-only', duplicatesOnly);
  all.setAttribute('aria-pressed', String(!duplicatesOnly));
  duplicates.setAttribute('aria-pressed', String(duplicatesOnly));
}

all.onclick = () => filterVersions(false);
duplicates.onclick = () => filterVersions(true);

function coverFor(row) {
  const cover = element('div', '♪', 'cover');
  cover.setAttribute('aria-hidden', 'true');
  if (typeof row.artwork === 'string' && /^(https?:\/\/|mono-image:)/i.test(row.artwork)) {
    const image = element('img');
    image.alt = '';
    image.loading = 'lazy';
    image.referrerPolicy = 'no-referrer';
    image.addEventListener('error', () => image.remove(), { once: true });
    image.src = row.artwork;
    cover.append(image);
  }
  return cover;
}

function renderGroup(rows, request) {
  const ranked = compareGroup(rows);
  const best = ranked[0];
  const section = element('details');
  section.open = true;
  const heading = element('summary');
  const groupTitle = element('span', null, 'group-title');
  groupTitle.append(element('strong', best.title), element('span', `${best.artists} · ${rows.length} 首`),
    element('span', '疑似重复', 'suspect'));
  const durations = rows.map(row => row.duration);
  const difference = Number((Math.max(...durations) - Math.min(...durations)).toFixed(1));
  heading.append(groupTitle, element('span', `歌名与艺人相同，时长相差 ${difference} 秒`, 'reason'));
  section.append(heading);
  for (const [index, row] of ranked.entries()) {
    const article = element('article');
    if (index === 0 && best.tier) article.classList.add('recommended');
    const info = row.info ?? {};
    const duration = Math.round(info.durationSeconds || row.duration);
    const name = element('div', null, 'row-title');
    const verdict = best.tier ? (index ? '重复' : '最佳版本') : '待核实';
    name.append(element('strong', row.title), element('span', verdict, 'badge'),
      element('span', row.score == null ? '暂无评分' : `${row.score} 分`, 'score'));
    const details = [
      row.album ? `专辑 ${row.album}` : null,
      (info.containerFormat || info.codec)?.toUpperCase() || '格式未知', info.lossless ? '无损' : null,
      info.bitrateKbps ? `${info.bitrateKbps} kbps` : '码率未知',
      info.sampleRateHz ? `${info.sampleRateHz / 1000} kHz` : '采样率未知',
      `${Math.floor(duration / 60)}:${String(duration % 60).padStart(2, '0')}`,
      formatFileSize(row.fileSizeBytes),
      `创建时间 ${row.createdAt ? date.format(new Date(row.createdAt)) : '无法读取'}`,
    ].filter(Boolean);
    const operations = element('div', null, 'operations');
    const readablePath = displayPath(row.path);
    if (Number.isSafeInteger(row.id) && row.id > 0) {
      const remove = action('删除', () => deleteTrack(request, row, readablePath));
      remove.classList.add('danger');
      operations.append(remove);
    }
    operations.append(action('复制路径', async () => {
      await copyPath(readablePath);
      feedback.textContent = '路径已复制';
    }), action('定位文件', async () => {
      const files = await openService(request, 'mono.file-operations-host-service');
      try { await files.call('revealFile', { path: row.path }); }
      finally { await files.close(); }
    }));
    const content = element('div', null, 'song');
    content.append(name, element('p', details.join(' · ')), element('div', readablePath, 'path'));
    article.append(coverFor(row), content, operations);
    section.append(article);
  }
  return section;
}

async function scan(request) {
  button.disabled = true;
  feedback.textContent = '';
  filters.hidden = true;
  filterVersions(false);
  results.replaceChildren();
  status.textContent = '正在扫描曲库…';
  const services = [];
  try {
    const scanner = await openService(request, 'org.mono.music-dedup.scan');
    services.push(scanner);
    const { scanned, groups } = await scanner.call('scan', {});
    const rows = groups.flat();
    let missing = 0;
    if (rows.length) {
      const trackInfo = await openService(request, 'mono.track-info-host-service');
      services.push(trackInfo);
      let cursor = 0;
      let completed = 0;
      status.textContent = `正在读取音质 0 / ${rows.length}`;
      await Promise.all(Array.from({ length: Math.min(4, rows.length) }, async () => {
        while (cursor < rows.length) {
          const row = rows[cursor++];
          try { row.info = await trackInfo.call('readAudioInfo', { request: { path: row.path } }); }
          catch { missing++; }
          status.textContent = `正在读取音质 ${++completed} / ${rows.length}`;
        }
      }));
    }
    results.replaceChildren(...groups.map(rows => renderGroup(rows, request)));
    filters.hidden = !groups.length;
    status.textContent = groups.length
      ? `发现 ${groups.length} 组疑似重复 · ${rows.length} 首歌曲（已扫描 ${scanned} 首）`
      : `已扫描 ${scanned} 首 · 未发现疑似重复`;
    if (missing) feedback.textContent = `${missing} 个文件的音质读取失败`;
  } catch (error) {
    status.textContent = `扫描失败 · ${error.message}`;
  } finally {
    await Promise.all(services.map(service => service.close()));
    button.disabled = false;
  }
}

connectHost(applyTheme).then(async request => {
  const theme = await request('events.subscribe', { topic: 'page.theme.changed' }).catch(() => null);
  applyTheme(theme);
  status.textContent = '';
  button.disabled = false;
  button.onclick = () => scan(request);
  await request('page.presented', {});
}).catch(error => { status.textContent = error.message; });
