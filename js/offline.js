// Only at the web address: keeps the app on the device, so that it opens without internet.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
