// manager.js - 标签页管理器的主要逻辑

const tabsList = document.getElementById('tabsList');
const tabCount = document.getElementById('tabCount');
const refreshBtn = document.getElementById('refreshBtn');
const closeOthersBtn = document.getElementById('closeOthersBtn');

let currentTabId = null;

// 初始化 - 加载当前标签页ID
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  if (tabs.length > 0) {
    currentTabId = tabs[0].id;
  }
  loadTabs();
});

// 刷新按钮
refreshBtn.addEventListener('click', loadTabs);

// 关闭其他标签页
closeOthersBtn.addEventListener('click', () => {
  if (confirm('确定要关闭其他所有标签页吗？')) {
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach(tab => {
        if (tab.id !== currentTabId) {
          chrome.tabs.remove(tab.id);
        }
      });
      setTimeout(loadTabs, 500);
    });
  }
});

// 加载并显示所有标签页
function loadTabs() {
  chrome.tabs.query({}, (tabs) => {
    tabCount.textContent = tabs.length;
    
    if (tabs.length === 0) {
      tabsList.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📭</div>
          <div class="empty-state-text">当前没有打开的标签页</div>
        </div>
      `;
      closeOthersBtn.disabled = true;
      return;
    }
    
    closeOthersBtn.disabled = tabs.length <= 1;
    
    // 按窗口和索引组织标签页
    const tabsByWindow = {};
    tabs.forEach(tab => {
      if (!tabsByWindow[tab.windowId]) {
        tabsByWindow[tab.windowId] = [];
      }
      tabsByWindow[tab.windowId].push(tab);
    });
    
    // 按窗口ID排序，然后按索引排序
    Object.keys(tabsByWindow).forEach(windowId => {
      tabsByWindow[windowId].sort((a, b) => a.index - b.index);
    });
    
    // 渲染标签页列表
    let html = '';
    Object.keys(tabsByWindow).forEach(windowId => {
      tabsByWindow[windowId].forEach(tab => {
        const isCurrentTab = tab.id === currentTabId;
        const favicon = tab.favIconUrl 
          ? `<img src="${tab.favIconUrl}" alt="favicon" onerror="this.style.display='none'">`
          : '📄';
        
        html += `
          <div class="tab-item ${isCurrentTab ? 'current-tab' : ''}" data-tab-id="${tab.id}">
            <div class="tab-favicon">
              ${typeof favicon === 'string' ? favicon : ''}
              ${typeof favicon !== 'string' ? `<img src="${favicon}" alt="favicon" onerror="this.style.display='none'">` : ''}
            </div>
            <div class="tab-info">
              <div class="tab-title" title="${tab.title}">${escapeHtml(tab.title || '未命名标签页')}</div>
              <div class="tab-url" title="${tab.url}">${escapeHtml(getHostname(tab.url))}</div>
            </div>
            <div class="tab-actions">
              <button class="btn btn-focus" data-action="focus" data-tab-id="${tab.id}">
                ✓ 切换
              </button>
              <button class="btn btn-close" data-action="close" data-tab-id="${tab.id}">
                ✕ 关闭
              </button>
            </div>
          </div>
        `;
      });
    });
    
    tabsList.innerHTML = html;
    
    // 添加事件监听
    document.querySelectorAll('[data-action="focus"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tabId = parseInt(btn.dataset.tabId);
        chrome.tabs.update(tabId, { active: true });
        setTimeout(loadTabs, 300);
      });
    });
    
    document.querySelectorAll('[data-action="close"]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tabId = parseInt(btn.dataset.tabId);
        chrome.tabs.remove(tabId);
        setTimeout(loadTabs, 300);
      });
    });
    
    // 点击标签项切换到该标签页
    document.querySelectorAll('.tab-item').forEach(item => {
      item.addEventListener('click', (e) => {
        if (e.target.closest('[data-action]')) return; // 忽略按钮点击
        const tabId = parseInt(item.dataset.tabId);
        chrome.tabs.update(tabId, { active: true });
        setTimeout(loadTabs, 300);
      });
    });
  });
}

// 辅助函数：转义HTML特殊字符
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// 辅助函数：从URL获取主机名
function getHostname(url) {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname || url;
  } catch {
    return url;
  }
}

// 监听标签页变化，自动刷新列表
chrome.tabs.onCreated.addListener(() => {
  setTimeout(loadTabs, 300);
});

chrome.tabs.onRemoved.addListener(() => {
  setTimeout(loadTabs, 300);
});

chrome.tabs.onUpdated.addListener(() => {
  setTimeout(loadTabs, 500);
});

chrome.tabs.onMoved.addListener(() => {
  setTimeout(loadTabs, 300);
});

chrome.tabs.onActivated.addListener((activeInfo) => {
  currentTabId = activeInfo.tabId;
  loadTabs();
});
