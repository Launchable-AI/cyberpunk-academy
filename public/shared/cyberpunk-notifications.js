/**
 * Shared Cyberpunk Notification System
 * Include with: <script src="/shared/cyberpunk-notifications.js"></script>
 */

(function() {
  'use strict';

  function initNotifications() {
  // Add notification container if it doesn't exist
  if (!document.getElementById('notification-container')) {
    const container = document.createElement('div');
    container.id = 'notification-container';
    document.body.appendChild(container);
  }

  // Add notification styles if not already added
  if (!document.getElementById('notification-styles')) {
    const style = document.createElement('style');
    style.id = 'notification-styles';
    style.textContent = `
      #notification-container {
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 10000;
        display: flex;
        flex-direction: column;
        gap: 10px;
        max-width: 450px;
      }

      .cyberpunk-notification {
        background: rgba(0, 26, 51, 0.95);
        border: 2px solid #00ffff;
        border-radius: 4px;
        padding: 16px 20px;
        box-shadow: 0 0 20px rgba(0, 255, 255, 0.3), inset 0 0 20px rgba(0, 255, 255, 0.1);
        font-family: "Courier New", monospace;
        font-size: 13px;
        line-height: 1.5;
        color: #00ffff;
        position: relative;
        overflow: hidden;
        animation: slideIn 0.3s ease-out;
        backdrop-filter: blur(10px);
      }

      .cyberpunk-notification.success {
        background: rgba(0, 26, 0, 0.95);
        border-color: #00ff00;
        color: #00ff00;
        box-shadow: 0 0 20px rgba(0, 255, 0, 0.3), inset 0 0 20px rgba(0, 255, 0, 0.1);
      }

      .cyberpunk-notification.error {
        background: rgba(51, 0, 0, 0.95);
        border-color: #ff0000;
        color: #ff0000;
        box-shadow: 0 0 20px rgba(255, 0, 0, 0.3), inset 0 0 20px rgba(255, 0, 0, 0.1);
      }

      .cyberpunk-notification.warning {
        background: rgba(51, 26, 0, 0.95);
        border-color: #ffaa00;
        color: #ffaa00;
        box-shadow: 0 0 20px rgba(255, 170, 0, 0.3), inset 0 0 20px rgba(255, 170, 0, 0.1);
      }

      .cyberpunk-notification::before {
        content: '';
        position: absolute;
        top: 0;
        left: -100%;
        width: 100%;
        height: 2px;
        background: linear-gradient(90deg, transparent, currentColor, transparent);
        animation: scanline 2s linear infinite;
      }

      .cyberpunk-notification .icon {
        display: inline-block;
        margin-right: 10px;
        font-weight: bold;
        font-size: 16px;
      }

      .cyberpunk-notification .close-btn {
        position: absolute;
        top: 8px;
        right: 8px;
        background: none;
        border: none;
        color: currentColor;
        cursor: pointer;
        font-size: 18px;
        opacity: 0.6;
        transition: opacity 0.2s;
        padding: 4px 8px;
        line-height: 1;
      }

      .cyberpunk-notification .close-btn:hover {
        opacity: 1;
      }

      @keyframes slideIn {
        from {
          transform: translateX(100%);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }

      @keyframes scanline {
        0% { left: -100%; }
        100% { left: 100%; }
      }

      @keyframes fadeOut {
        to {
          opacity: 0;
          transform: translateX(50px);
        }
      }
    `;
    document.head.appendChild(style);
  }
}

function showNotification(message, type = 'info', duration = 4000) {
  const container = document.getElementById('notification-container');
  if (!container) {
    console.error('Notification container not found. Call initNotifications() first.');
    return;
  }

  const icons = {
    info: '◆',
    success: '✓',
    warning: '⚠',
    error: '✕'
  };

  const notification = document.createElement('div');
  notification.className = `cyberpunk-notification ${type}`;
  notification.innerHTML = `
    <span class="icon">${icons[type] || icons.info}</span>
    <span class="message">${message}</span>
    <button class="close-btn" onclick="this.parentElement.remove()">×</button>
  `;

  container.appendChild(notification);

  // Auto-dismiss
  setTimeout(() => {
    notification.style.animation = 'fadeOut 0.3s ease-out';
    setTimeout(() => notification.remove(), 300);
  }, duration);
}

  // Auto-initialize on load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNotifications);
  } else {
    initNotifications();
  }

  // Make it globally available
  window.showNotification = showNotification;
  window.initNotifications = initNotifications;
})();
