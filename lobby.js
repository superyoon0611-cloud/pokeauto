const play = document.querySelector('#play');
const refresh = document.querySelector('#refresh');
const repo = 'superyoon0611-cloud/pokeauto';
let busy = false, current, timer;
function display(title, message, url) {
  document.querySelector('#status').textContent = title;
  document.querySelector('#hint').textContent = message;
  document.body.classList.toggle('live', !!url);
  play.setAttribute('aria-disabled', String(!url));
  if (url) play.href = url;
  else play.removeAttribute('href');
}
async function read(url) {
  const r = await fetch(url, { cache: 'no-store', credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(5500) });
  if (!r.ok) throw Error();
  return r.json();
}
async function address() {
  try {
    const file = await read('https://api.github.com/repos/' + repo + '/contents/status.json?ref=live&t=' + Date.now());
    return JSON.parse(atob(file.content));
  } catch {
    return read('https://raw.githubusercontent.com/' + repo + '/live/status.json?t=' + Date.now());
  }
}
async function check(force = false) {
  if (busy) return;
  busy = refresh.disabled = true;
  clearTimeout(timer);
  try {
    if (!current || force) current = await address();
    const {url, session} = current;
    if (!url) {
      display('서버 오프라인', '서버가 열리면 이곳에 게임 시작 버튼이 활성화됩니다.');
      current = null;
    } else {
      if (!/^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/.test(url) || !/^[a-f0-9]{32}$/.test(session)) throw Error();
      const state = await read(url + '/api/portal-status');
      if (state.session !== session) throw Error();
      if (state.maintenance) display('서버 점검 중', '점검이 끝난 뒤 다시 접속해 주세요.');
      else display('서버 온라인', '게임 시작을 누르면 현재 게임 서버로 이동합니다.', url);
    }
  } catch {
    display('서버 연결 불가', '서버가 꺼져 있거나 연결이 지연되고 있습니다. 잠시 후 다시 확인해 주세요.');
    current = null;
  } finally {
    busy = refresh.disabled = false;
    timer = setTimeout(() => { if (!document.hidden) check(); }, current ? 20000 : 90000);
  }
}
refresh.onclick = () => check(true);
document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
window.addEventListener('pageshow', e => { if (e.persisted) check(true); });
check();
