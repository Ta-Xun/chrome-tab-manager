// content.js - 内容脚本
// 这个脚本会在网页加载时运行
// 可以用来与页面中的JavaScript通信

console.log('Tab Manager 内容脚本已加载');

// 示例：接收来自background的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getPageInfo') {
    sendResponse({
      title: document.title,
      url: window.location.href
    });
  }
});
