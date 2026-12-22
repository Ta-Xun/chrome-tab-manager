// popup.js - 处理弹出窗口的逻辑

const openManager = document.getElementById('openManager');

openManager.addEventListener('click', async () => {
  openManager.disabled = true;
  try {
    await chrome.tabs.create({ url: chrome.runtime.getURL('manager.html') });
    window.close();
  } catch {
    document.querySelector('.info-text').textContent = '无法打开标签页管理器，请重试。';
    openManager.disabled = false;
  }
});
