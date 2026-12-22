const tabsList = document.getElementById('tabsList');
const tabCount = document.getElementById('tabCount');
const refreshBtn = document.getElementById('refreshBtn');
const closeOthersBtn = document.getElementById('closeOthersBtn');
const status = document.getElementById('status');

let managerTabId;
let managerWindowId;
let closingOthers = false;
let refreshTimer;
let latestQuery = 0;

function report(message = '') {
  status.textContent = message;
  status.hidden = !message;
}

function renderTab(tab) {
  const isCurrentTab = tab.active && tab.windowId === managerWindowId;
  const item = document.createElement('div');
  item.className = isCurrentTab ? 'tab-item current-tab' : 'tab-item';

  const favicon = document.createElement('div');
  favicon.className = 'tab-favicon';
  favicon.textContent = '📄';
  if (/^https?:\/\//i.test(tab.favIconUrl ?? '')) {
    const image = document.createElement('img');
    image.alt = '';
    image.addEventListener('error', () => {
      favicon.textContent = '📄';
    }, { once: true });
    image.src = tab.favIconUrl;
    favicon.replaceChildren(image);
  }

  const info = document.createElement('div');
  info.className = 'tab-info';
  const title = document.createElement('div');
  title.className = 'tab-title';
  title.textContent = tab.title || '未命名标签页';
  title.title = title.textContent;
  const url = document.createElement('div');
  url.className = 'tab-url';
  url.title = tab.url ?? '';
  url.textContent = getHostname(url.title);
  info.append(title, url);

  const actions = document.createElement('div');
  actions.className = 'tab-actions';
  const focus = document.createElement('button');
  focus.className = 'btn btn-focus';
  focus.textContent = '✓ 切换';
  const close = document.createElement('button');
  close.className = 'btn btn-close';
  close.textContent = '✕ 关闭';
  actions.append(focus, close);
  item.append(favicon, info, actions);

  const focusTab = async () => {
    try {
      const updated = await chrome.tabs.update(tab.id, { active: true });
      await chrome.windows.update(updated.windowId, { focused: true });
      report();
    } catch {
      report('无法切换到这个标签页，它可能已关闭。');
    }
    scheduleRefresh();
  };
  item.addEventListener('click', focusTab);
  close.addEventListener('click', async event => {
    event.stopPropagation();
    try {
      await chrome.tabs.remove(tab.id);
      report();
    } catch {
      report('无法关闭这个标签页，请刷新后重试。');
    }
    scheduleRefresh();
  });
  return item;
}

function getHostname(url) {
  try {
    return new URL(url).hostname || url;
  } catch {
    return url;
  }
}

async function loadTabs() {
  const queryId = ++latestQuery;
  try {
    const tabs = await chrome.tabs.query({});
    if (queryId !== latestQuery) return;
    tabs.sort((a, b) => a.windowId - b.windowId || a.index - b.index);
    tabCount.textContent = tabs.length;
    tabsList.replaceChildren(...tabs.map(renderTab));
    closeOthersBtn.disabled = closingOthers ||
      !tabs.some(tab => tab.id === managerTabId) ||
      tabs.length <= 1;
  } catch {
    if (queryId === latestQuery) {
      closeOthersBtn.disabled = true;
      report('无法读取标签页，请刷新后重试。');
    }
  }
}

function scheduleRefresh() {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(loadTabs, 50);
}

refreshBtn.addEventListener('click', () => {
  report();
  scheduleRefresh();
});

closeOthersBtn.addEventListener('click', async () => {
  if (closingOthers || managerTabId === undefined ||
      !confirm('确定要关闭除当前管理器外的所有标签页吗？')) return;

  closingOthers = true;
  closeOthersBtn.disabled = true;
  try {
    const tabs = await chrome.tabs.query({});
    if (!tabs.some(tab => tab.id === managerTabId)) {
      report('找不到当前管理器标签页，已取消批量关闭。');
      return;
    }
    const others = tabs.filter(tab => tab.id !== managerTabId);
    const results = await Promise.allSettled(others.map(tab => chrome.tabs.remove(tab.id)));
    const failures = results.filter(result => result.status === 'rejected').length;
    report(failures ? `${failures} 个标签页未能关闭，可能已被关闭或发生了移动。` : '');
  } catch {
    report('无法关闭其他标签页，请刷新后重试。');
  } finally {
    closingOthers = false;
    scheduleRefresh();
  }
});

async function initialize() {
  try {
    const managerTab = await chrome.tabs.getCurrent();
    managerTabId = managerTab?.id;
    managerWindowId = managerTab?.windowId;
    if (managerTabId === undefined) report('无法识别当前管理器标签页。');
  } catch {
    report('无法识别当前管理器标签页。');
  }

  for (const event of [
    chrome.tabs.onCreated, chrome.tabs.onRemoved, chrome.tabs.onUpdated,
    chrome.tabs.onMoved, chrome.tabs.onActivated, chrome.tabs.onAttached,
    chrome.tabs.onDetached, chrome.tabs.onReplaced
  ]) {
    event.addListener(scheduleRefresh);
  }
  await loadTabs();
}

initialize();
