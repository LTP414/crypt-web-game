const gameFrame = document.getElementById('gameFrame');

// 跟踪 Z/X/C 键的状态
const toggleState = {
    'Z': false,
    'X': false,
    'C': false
};

/**
 * 通过 postMessage 将按键事件发送给 iframe
 * @param {string} action - 'press' 或 'release'
 * @param {string} keyName - 键的名称 ('Z', 'ArrowUp' 等)
 * @param {number} keyCode - 键的数字代码
 */
function sendKeyMessage(action, keyName, keyCode) {
    if (gameFrame.contentWindow) {
        gameFrame.contentWindow.postMessage({
            type: 'KEY_EVENT',
            action: action,
            keyName: keyName,
            keyCode: keyCode
        }, window.location.origin); // 目标源必须是同源
    }
}

// --- 1. Z/X/C 键 (开关模式) ---
document.getElementById('left-controls').querySelectorAll('button').forEach(button => {
    const keyName = button.getAttribute('data-key-name');
    const keyCode = parseInt(button.getAttribute('data-key-code'));

    button.addEventListener('click', () => {
        if (toggleState[keyName]) {
            // 处于按下状态 -> 模拟松开
            sendKeyMessage('release', keyName, keyCode);
            button.classList.remove('active');
        } else {
            // 处于松开状态 -> 模拟按下（持续按住）
            sendKeyMessage('press', keyName, keyCode);
            button.classList.add('active');
        }
        toggleState[keyName] = !toggleState[keyName];
    });
});


// --- 2. 方向键 (按住模式) ---
document.getElementById('right-controls').querySelectorAll('button').forEach(button => {
    const keyName = button.getAttribute('data-key-name');
    const keyCode = parseInt(button.getAttribute('data-key-code'));

    // 按下事件 (包括鼠标和触摸)
    const pressHandler = (e) => {
        e.preventDefault(); 
        sendKeyMessage('press', keyName, keyCode);
        e.target.classList.add('active');
    };

    // 松开事件
    const releaseHandler = (e) => {
        e.preventDefault();
        // 确保只有 active 状态才发送 release
        if (e.target.classList.contains('active')) {
            sendKeyMessage('release', keyName, keyCode);
            e.target.classList.remove('active');
        }
    };
    
    // 监听 PC 端鼠标事件
    button.addEventListener('mousedown', pressHandler);
    button.addEventListener('mouseup', releaseHandler);
    button.addEventListener('mouseleave', releaseHandler);

    // 监听移动端触摸事件
    button.addEventListener('touchstart', pressHandler);
    button.addEventListener('touchend', releaseHandler);
    button.addEventListener('touchcancel', releaseHandler);
});