// sw.js
importScripts('jszip.min.js');

let zipCache = null;
const injector = `
console.log("[SW Injector] Script injected successfully Loaded.");

const injectedKeyStates = {};

function simulateInjectedKeyEvent(type, keyName, keyCode) {
    const event = new KeyboardEvent(type, {
        key: keyName,
        code: keyName.length === 1 ? 'Key' + keyName : keyName, // 例如 'Z' -> 'KeyZ'
        keyCode: keyCode,
        which: keyCode,
        bubbles: true,
        cancelable: true,
    });
    document.dispatchEvent(event);
    console.log(\`[INJECTOR] Dispatching \${type} for \${keyName}\`);
}

window.addEventListener('message', (event) => {
    if (event.origin !== window.location.origin) return;

    const { type, keyName, keyCode } = event.data;

    if (type === 'KEY_EVENT') {
        if (event.data.action === 'press') {
            if (!injectedKeyStates[keyName]) {
                simulateInjectedKeyEvent('keydown', keyName, keyCode);
                injectedKeyStates[keyName] = true;
            }
        } else if (event.data.action === 'release') {
            if (injectedKeyStates[keyName]) {
                simulateInjectedKeyEvent('keyup', keyName, keyCode);
                injectedKeyStates[keyName] = false;
            }
        }
    }
});
`;

self.addEventListener('install', (event) => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim());
});

// 监听来自主线程的消息（接收 ZIP 数据）
self.addEventListener('message', async (event) => {
    if (event.data.type === 'LOAD_ZIP') {
        const zipData = event.data.payload;
        try {
            // 加载 ZIP 文件到内存
            zipCache = await JSZip.loadAsync(zipData);
            console.log("Service Worker: ZIP loaded into memory");
            // 通知主线程准备就绪
            event.ports[0].postMessage({ status: 'ok' });
        } catch (e) {
            console.error("Zip Load Error", e);
            event.ports[0].postMessage({ status: 'error' });
        }
    }
});

// 拦截 HTTP 请求
self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);
    
    // 我们设定一个虚拟路径 '/play/' 作为游戏入口
    if (url.pathname.includes('/play/') && zipCache) {
        event.respondWith(async function() {
            // 从 URL 中提取相对路径。例如 /play/img/actor.png -> img/actor.png
            // 这里的替换逻辑取决于你的 zip 结构，假设 zip 根目录就是游戏根目录
            let cleanPath = url.pathname.split('/play/')[1];
            
            // 处理 index.html 的默认请求
            if (cleanPath === '' || cleanPath.endsWith('/')) {
                cleanPath += 'index.html';
            }

            // 尝试从 ZIP 中读取文件
            const fileEntry = zipCache.file(cleanPath);
            
            if (fileEntry) {
                if (cleanPath === 'index.html') {
                    // 1. 读取 index.html 内容
                    let htmlContent = await fileEntry.async('text');
                    
                    // 2. 构造注入脚本的标签
                    // 注意：这里的 URL 需要是 SW 能够访问到的真实文件路径
                    const scriptTag = `<script>${injector}</script>`; 
                    
                    // 3. 注入脚本：找到 </head> 标签前注入
                    if (htmlContent.includes('</head>')) {
                        htmlContent = htmlContent.replace('</head>', `${scriptTag}\n</head>`);
                        console.log("[SW Injector] Script injected successfully into index.html.");
                    } else {
                        // 如果没有 </head> 标签，强行在开头注入
                        htmlContent = `${scriptTag}\n${htmlContent}`;
                    }
                    
                    // 4. 返回修改后的内容
                    return new Response(htmlContent, {
                        status: 200,
                        headers: { 'Content-Type': 'text/html' }
                    });
                }

                // 根据文件类型决定 mime type
                const type = getMimeType(cleanPath);
                const blob = await fileEntry.async('blob');
                return new Response(blob, {
                    status: 200,
                    headers: { 'Content-Type': type }
                });
            } else {
                return new Response('File not found in ZIP', { status: 404 });
            }
        }());
    }
});

function getMimeType(filename) {
    if (filename.endsWith('.html')) return 'text/html';
    if (filename.endsWith('.js')) return 'application/javascript';
    if (filename.endsWith('.css')) return 'text/css';
    if (filename.endsWith('.png')) return 'image/png';
    if (filename.endsWith('.jpg')) return 'image/jpeg';
    if (filename.endsWith('.ogg')) return 'audio/ogg';
    if (filename.endsWith('.m4a')) return 'audio/mp4';
    if (filename.endsWith('.json')) return 'application/json';
    return 'application/octet-stream';
}