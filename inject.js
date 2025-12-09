// injector.js

console.log("[SW Injector] Script injected successfully Loaded.");

// 跟踪按键状态，用于防止重复发送 keydown/keyup
const injectedKeyStates = {};

// 模拟键盘事件的函数
function simulateInjectedKeyEvent(type, keyName, keyCode) {
    const event = new KeyboardEvent(type, {
        key: keyName,
        code: keyName.length === 1 ? 'Key' + keyName : keyName, // 例如 'Z' -> 'KeyZ'
        keyCode: keyCode,
        which: keyCode,
        bubbles: true,
        cancelable: true,
    });
    // 向游戏窗口派发事件
    document.dispatchEvent(event);
    console.log(`[INJECTOR] Dispatching ${type} for ${keyName}`);
}

// 监听来自父窗口 (index.html) 的消息
window.addEventListener('message', (event) => {
    // 确保消息来自同源，避免安全问题
    if (event.origin !== window.location.origin) return;

    const { type, keyName, keyCode } = event.data;

    if (type === 'KEY_EVENT') {
        if (event.data.action === 'press') {
            // 按下：如果游戏内部状态已经是按下，则不重复发送
            if (!injectedKeyStates[keyName]) {
                simulateInjectedKeyEvent('keydown', keyName, keyCode);
                injectedKeyStates[keyName] = true;
            }
        } else if (event.data.action === 'release') {
            // 松开：如果游戏内部状态是按下，则发送 keyup
            if (injectedKeyStates[keyName]) {
                simulateInjectedKeyEvent('keyup', keyName, keyCode);
                injectedKeyStates[keyName] = false;
            }
        }
    }
});
