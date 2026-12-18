export function connectHost(onTheme) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      window.removeEventListener('message', handshake);
      reject(new Error('Mono 连接超时'));
    }, 10000);
    function handshake(event) {
      if (event.source !== window.parent || event.data?.type !== 'mono.host.connect' ||
          event.data.apiVersion !== 2 || event.ports.length !== 1) return;
      window.removeEventListener('message', handshake);
      clearTimeout(timer);
      const port = event.ports[0];
      const pending = new Map();
      let sequence = 0;
      port.onmessage = ({ data }) => {
        if (data?.type === 'mono.host.event' && data.apiVersion === 2 &&
            data.topic === 'page.theme.changed' && Number.isSafeInteger(data.sequence)) {
          port.postMessage({ type: 'mono.host.event.ack', apiVersion: 2, sequence: data.sequence });
          onTheme(data.data);
          return;
        }
        const complete = pending.get(data.requestId);
        if (complete) complete(data);
      };
      window.addEventListener('pagehide', () => {
        port.postMessage({ type: 'mono.host.disconnect', apiVersion: 2 });
        port.close();
        for (const complete of pending.values()) complete({ message: '插件页面已关闭' });
      }, { once: true });
      resolve((method, params) => new Promise((done, fail) => {
        const requestId = `page-${++sequence}`;
        const timeout = setTimeout(() => {
          pending.delete(requestId);
          fail(new Error('请求超时'));
        }, 32000);
        pending.set(requestId, data => {
          clearTimeout(timeout);
          pending.delete(requestId);
          if (data.code === 1) done(data.data);
          else fail(new Error(data.message || '请求失败'));
        });
        port.postMessage({ apiVersion: 2, requestId, method, params });
      }));
    }
    window.addEventListener('message', handshake);
  });
}

export async function openService(request, serviceId) {
  const { handle } = await request('services.resolve', { serviceId });
  return {
    call: (method, params) => request('services.call', { handle, method, params }),
    close: () => request('services.release', { handle }).catch(() => {}),
  };
}
