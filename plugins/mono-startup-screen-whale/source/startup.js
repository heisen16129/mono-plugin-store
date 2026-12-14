window.addEventListener('message', function connect(event) {
  if (event.source !== window.parent || event.data?.type !== 'mono.host.connect'
      || event.data.apiVersion !== 2 || event.ports.length !== 1) return;
  window.removeEventListener('message', connect);
  const [port] = event.ports;
  const film = document.getElementById('mono-boot-film');
  const scene = document.getElementById('mono-startup-scene');
  const exit = document.getElementById('mono-startup-exit');
  const lower = exit.querySelector('.mono-exit-lower');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let started = false;
  let finished = false;
  let waitingForExit = false;
  let stillReady = false;
  let timer;

  function send(requestId, method, params = {}) {
    port.postMessage({ apiVersion: 2, requestId, method, params });
  }

  function finish() {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    film.onload = film.onerror = null;
    if (film.hidden) film.removeAttribute('src');
    // Keep the current scene until the host removes the entire iframe.
    send('complete', 'startup.complete');
  }

  function requestExit() {
    if (finished) return;
    if (!stillReady || motion.matches) { finish(); return; }
    waitingForExit = true;
    timer = setTimeout(finish, 400);
    send('exit', 'startup.snapshot', { exit: true });
  }

  function startDoors() {
    lower.addEventListener('animationend', finish, { once: true });
    exit.hidden = false;
    scene.hidden = true;
    document.body.classList.add('mono-exiting');
    timer = setTimeout(finish, 720);
  }

  window.addEventListener('pagehide', () => {
    clearTimeout(timer);
    film.onload = film.onerror = null;
    port.close();
  }, { once: true });
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); finish(); }
  });

  port.onmessage = ({ data }) => {
    if (finished) return;
    if (data.requestId === 'exit' && waitingForExit) {
      waitingForExit = false;
      clearTimeout(timer);
      if (data.code === 1 && data.data?.reveal === true && !motion.matches) startDoors();
      else finish();
      return;
    }
    if (data.requestId !== 'snapshot' || started) return;
    started = true;
    if (data.code !== 1 || motion.matches) { finish(); return; }
    film.onload = () => {
      clearTimeout(timer);
      film.hidden = false;
      timer = setTimeout(requestExit, 4083);
      const panels = [...exit.querySelectorAll('img')];
      for (const panel of panels) panel.src = 'boot-end.webp';
      void Promise.all(panels.map(panel => panel.decode())).then(() => { stillReady = true; }, () => {});
    };
    film.onerror = finish;
    timer = setTimeout(finish, 1800);
    film.src = 'boot-open.webp';
  };
  // An interactive presentation finishes on its own; no permissions are granted.
  send('snapshot', 'startup.snapshot', { interactive: true });
});
