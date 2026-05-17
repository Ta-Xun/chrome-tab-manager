// background.js - Service Worker（Manifest V3中的后台脚本）

// 监听扩展被安装或更新
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === chrome.runtime.OnInstalledReason.INSTALL) {
    console.log('Tab Manager 插件已安装');
  } else if (details.reason === chrome.runtime.OnInstalledReason.UPDATE) {
    console.log('Tab Manager 插件已更新');
  }
});

// 监听来自内容脚本或popup的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getAllTabs') {
    chrome.tabs.query({}, (tabs) => {
      sendResponse({ tabs: tabs });
    });
    return true; // 表示异步响应
  }
  
  if (request.action === 'closeTab') {
    chrome.tabs.remove(request.tabId);
    sendResponse({ success: true });
  }
  
  if (request.action === 'switchTab') {
    chrome.tabs.update(request.tabId, { active: true });
    sendResponse({ success: true });
  }
});

// 可选：处理命令快捷键
chrome.commands.onCommand.addListener((command) => {
  if (command === 'open-manager') {
    chrome.tabs.create({
      url: chrome.runtime.getURL('manager.html')
    });
  }
});
