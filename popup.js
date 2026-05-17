// popup.js - 处理弹出窗口的逻辑

document.getElementById('openManager').addEventListener('click', () => {
  // 打开标签页管理器页面
  chrome.tabs.create({
    url: chrome.runtime.getURL('manager.html')
  });
  
  // 关闭弹出窗口
  window.close();
});
