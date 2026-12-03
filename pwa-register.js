const localSecureHost = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
if ('serviceWorker' in navigator && (location.protocol === 'https:' || localSecureHost)) {
  navigator.serviceWorker.register('./service-worker.js').catch(error => {
    console.error('离线缓存注册失败：', error);
  });
}
