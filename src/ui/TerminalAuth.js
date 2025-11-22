/**
 * TerminalAuth - Cyberpunk authentication screen
 * Fake auth system for terminal access
 */

export default class TerminalAuth {
  constructor(scene) {
    this.scene = scene;
    this.overlay = null;
    this.onSuccess = null;
    this.onCancel = null;
    this.terminalData = null;
    this.attempts = 0;
    this.maxAttempts = 3;
  }

  /**
   * Show authentication screen
   * @param {Object} terminalData - Terminal to authenticate to
   * @param {Function} onSuccess - Callback when auth succeeds
   * @param {Function} onCancel - Callback when auth is cancelled
   */
  show(terminalData, onSuccess, onCancel) {
    this.terminalData = terminalData;
    this.onSuccess = onSuccess;
    this.onCancel = onCancel;
    this.attempts = 0;

    this.createOverlay();
    this.setupKeyboardCapture();

    // Pause game
    this.scene.physics.pause();

    console.log('✓ Auth screen opened for:', terminalData.name);
  }

  createOverlay() {
    // Create overlay
    this.overlay = document.createElement('div');
    this.overlay.id = 'terminal-auth-overlay';
    this.overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background: rgba(0, 0, 0, 0.98);
      z-index: 9999;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'Courier New', monospace;
      animation: authFadeIn 0.3s ease-out;
    `;

    // Auth window
    const authWindow = document.createElement('div');
    authWindow.style.cssText = `
      width: 500px;
      background: #0a0a0a;
      border: 3px solid #00ffff;
      box-shadow:
        0 0 50px rgba(0, 255, 255, 0.6),
        inset 0 0 30px rgba(0, 255, 255, 0.1);
      padding: 0;
      animation: authSlideIn 0.4s ease-out;
      position: relative;
      overflow: hidden;
    `;

    // Scanline effect
    const scanlines = document.createElement('div');
    scanlines.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: repeating-linear-gradient(
        0deg,
        rgba(0, 255, 255, 0.03) 0px,
        rgba(0, 255, 255, 0.03) 1px,
        transparent 1px,
        transparent 2px
      );
      pointer-events: none;
      z-index: 10;
    `;
    authWindow.appendChild(scanlines);

    // Header
    const header = document.createElement('div');
    header.style.cssText = `
      background: linear-gradient(135deg, #1a1a2e 0%, #0a0a1a 100%);
      padding: 20px;
      border-bottom: 2px solid #00ffff;
      position: relative;
    `;

    const titleContainer = document.createElement('div');
    titleContainer.style.cssText = `
      display: flex;
      align-items: center;
      gap: 10px;
    `;

    const lockIcon = document.createElement('div');
    lockIcon.textContent = '🔒';
    lockIcon.style.cssText = `
      font-size: 24px;
      animation: lockPulse 2s ease-in-out infinite;
    `;

    const title = document.createElement('div');
    title.innerHTML = `
      <div style="color: #00ffff; font-size: 18px; font-weight: bold; text-shadow: 0 0 10px #00ffff;">
        SECURITY AUTHENTICATION
      </div>
      <div style="color: #888; font-size: 12px; margin-top: 5px;">
        SYSTEM: ${this.terminalData.name || 'UNKNOWN'}
      </div>
    `;

    titleContainer.appendChild(lockIcon);
    titleContainer.appendChild(title);
    header.appendChild(titleContainer);

    // Warning banner
    const warning = document.createElement('div');
    warning.style.cssText = `
      background: rgba(255, 0, 0, 0.1);
      border: 1px solid #ff0000;
      color: #ff0000;
      padding: 10px;
      margin: 20px;
      font-size: 12px;
      text-align: center;
      animation: warningBlink 1.5s ease-in-out infinite;
    `;
    warning.innerHTML = `
      ⚠️ UNAUTHORIZED ACCESS IS PROHIBITED ⚠️<br>
      <span style="color: #888; font-size: 10px;">All attempts are logged and monitored</span>
    `;

    // Content area
    const content = document.createElement('div');
    content.style.cssText = `
      padding: 30px;
    `;

    // Password label
    const label = document.createElement('div');
    label.style.cssText = `
      color: #00ff00;
      font-size: 14px;
      margin-bottom: 10px;
      text-shadow: 0 0 5px #00ff00;
    `;
    label.textContent = '> ENTER ACCESS CODE:';

    // Password input
    this.passwordInput = document.createElement('input');
    this.passwordInput.type = 'password';
    this.passwordInput.style.cssText = `
      width: 100%;
      background: rgba(0, 255, 255, 0.05);
      border: 2px solid #00ffff;
      color: #00ffff;
      font-family: 'Courier New', monospace;
      font-size: 18px;
      padding: 15px;
      outline: none;
      letter-spacing: 3px;
      text-align: center;
      box-shadow:
        0 0 10px rgba(0, 255, 255, 0.3),
        inset 0 0 10px rgba(0, 255, 255, 0.1);
      transition: all 0.3s;
    `;

    this.passwordInput.addEventListener('focus', () => {
      this.passwordInput.style.borderColor = '#00ff00';
      this.passwordInput.style.boxShadow = '0 0 20px rgba(0, 255, 0, 0.5), inset 0 0 10px rgba(0, 255, 0, 0.1)';
    });

    this.passwordInput.addEventListener('blur', () => {
      this.passwordInput.style.borderColor = '#00ffff';
      this.passwordInput.style.boxShadow = '0 0 10px rgba(0, 255, 255, 0.3), inset 0 0 10px rgba(0, 255, 255, 0.1)';
    });

    // Hint
    const hint = document.createElement('div');
    hint.style.cssText = `
      color: #888;
      font-size: 11px;
      margin-top: 10px;
      text-align: center;
    `;
    hint.textContent = `HINT: Try "admin" or "password" or "1234"`;

    // Error message
    this.errorMessage = document.createElement('div');
    this.errorMessage.style.cssText = `
      color: #ff0000;
      font-size: 12px;
      margin-top: 15px;
      text-align: center;
      min-height: 20px;
      font-weight: bold;
      text-shadow: 0 0 5px #ff0000;
    `;

    // Attempts counter
    this.attemptsDisplay = document.createElement('div');
    this.attemptsDisplay.style.cssText = `
      color: #ffff00;
      font-size: 11px;
      margin-top: 10px;
      text-align: center;
    `;
    this.updateAttemptsDisplay();

    // Buttons
    const buttonContainer = document.createElement('div');
    buttonContainer.style.cssText = `
      display: flex;
      gap: 10px;
      margin-top: 30px;
    `;

    const submitBtn = document.createElement('button');
    submitBtn.textContent = 'AUTHENTICATE';
    submitBtn.style.cssText = `
      flex: 1;
      background: linear-gradient(135deg, #00ff00 0%, #00cc00 100%);
      color: #000;
      border: none;
      padding: 15px;
      font-family: 'Courier New', monospace;
      font-weight: bold;
      font-size: 14px;
      cursor: pointer;
      transition: all 0.3s;
      box-shadow: 0 0 10px rgba(0, 255, 0, 0.5);
    `;
    submitBtn.onmouseover = () => {
      submitBtn.style.transform = 'scale(1.05)';
      submitBtn.style.boxShadow = '0 0 20px rgba(0, 255, 0, 0.8)';
    };
    submitBtn.onmouseout = () => {
      submitBtn.style.transform = 'scale(1)';
      submitBtn.style.boxShadow = '0 0 10px rgba(0, 255, 0, 0.5)';
    };
    submitBtn.onclick = () => this.authenticate();

    const cancelBtn = document.createElement('button');
    cancelBtn.textContent = 'CANCEL';
    cancelBtn.style.cssText = `
      flex: 1;
      background: rgba(255, 0, 0, 0.2);
      color: #ff0000;
      border: 2px solid #ff0000;
      padding: 15px;
      font-family: 'Courier New', monospace;
      font-weight: bold;
      font-size: 14px;
      cursor: pointer;
      transition: all 0.3s;
    `;
    cancelBtn.onmouseover = () => {
      cancelBtn.style.background = 'rgba(255, 0, 0, 0.3)';
      cancelBtn.style.transform = 'scale(1.05)';
    };
    cancelBtn.onmouseout = () => {
      cancelBtn.style.background = 'rgba(255, 0, 0, 0.2)';
      cancelBtn.style.transform = 'scale(1)';
    };
    cancelBtn.onclick = () => this.cancel();

    buttonContainer.appendChild(submitBtn);
    buttonContainer.appendChild(cancelBtn);

    // Assemble content
    content.appendChild(label);
    content.appendChild(this.passwordInput);
    content.appendChild(hint);
    content.appendChild(this.errorMessage);
    content.appendChild(this.attemptsDisplay);
    content.appendChild(buttonContainer);

    // Assemble window
    authWindow.appendChild(header);
    authWindow.appendChild(warning);
    authWindow.appendChild(content);

    this.overlay.appendChild(authWindow);
    document.body.appendChild(this.overlay);

    // Add CSS animations
    this.addAnimations();

    // Focus input
    setTimeout(() => this.passwordInput.focus(), 100);
  }

  addAnimations() {
    if (!document.getElementById('terminal-auth-animations')) {
      const style = document.createElement('style');
      style.id = 'terminal-auth-animations';
      style.textContent = `
        @keyframes authFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes authSlideIn {
          from {
            transform: translateY(-100px) scale(0.8);
            opacity: 0;
          }
          to {
            transform: translateY(0) scale(1);
            opacity: 1;
          }
        }

        @keyframes lockPulse {
          0%, 100% {
            transform: scale(1);
            filter: drop-shadow(0 0 5px #00ffff);
          }
          50% {
            transform: scale(1.1);
            filter: drop-shadow(0 0 15px #00ffff);
          }
        }

        @keyframes warningBlink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.6; }
        }

        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-10px); }
          75% { transform: translateX(10px); }
        }

        @keyframes authSuccess {
          from { transform: scale(1); opacity: 1; }
          to { transform: scale(1.5); opacity: 0; }
        }
      `;
      document.head.appendChild(style);
    }
  }

  setupKeyboardCapture() {
    this.keydownHandler = (e) => {
      e.stopPropagation();

      if (e.key === 'Enter') {
        e.preventDefault();
        this.authenticate();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.cancel();
      }
    };

    document.addEventListener('keydown', this.keydownHandler, false);
  }

  updateAttemptsDisplay() {
    const remaining = this.maxAttempts - this.attempts;
    this.attemptsDisplay.textContent = `ATTEMPTS REMAINING: ${remaining}/${this.maxAttempts}`;

    if (remaining <= 1) {
      this.attemptsDisplay.style.color = '#ff0000';
      this.attemptsDisplay.style.textShadow = '0 0 5px #ff0000';
    }
  }

  authenticate() {
    const password = this.passwordInput.value.trim();

    if (!password) {
      this.showError('ACCESS CODE REQUIRED');
      return;
    }

    // Simple password check - accept common passwords
    const validPasswords = ['admin', 'password', '1234', 'hack', 'root'];

    if (validPasswords.includes(password.toLowerCase())) {
      this.success();
    } else {
      this.fail();
    }
  }

  success() {
    // Show success animation
    this.errorMessage.style.color = '#00ff00';
    this.errorMessage.style.textShadow = '0 0 10px #00ff00';
    this.errorMessage.textContent = '✓ ACCESS GRANTED';

    this.passwordInput.style.borderColor = '#00ff00';
    this.passwordInput.style.animation = 'authSuccess 0.5s ease-out';

    // Close and callback
    setTimeout(() => {
      this.close();
      if (this.onSuccess) {
        this.onSuccess();
      }
    }, 800);
  }

  fail() {
    this.attempts++;
    this.updateAttemptsDisplay();

    if (this.attempts >= this.maxAttempts) {
      // Lockout
      this.errorMessage.textContent = '✗ SYSTEM LOCKED - TOO MANY FAILED ATTEMPTS';
      this.passwordInput.disabled = true;
      this.passwordInput.style.opacity = '0.5';

      setTimeout(() => {
        this.close();
        if (this.onCancel) {
          this.onCancel();
        }
      }, 2000);
    } else {
      // Show error
      this.showError('✗ ACCESS DENIED - INVALID CODE');
      this.passwordInput.value = '';
      this.passwordInput.style.animation = 'shake 0.5s ease-out';

      setTimeout(() => {
        this.passwordInput.style.animation = '';
      }, 500);
    }
  }

  showError(message) {
    this.errorMessage.textContent = message;
    this.errorMessage.style.color = '#ff0000';
    this.errorMessage.style.textShadow = '0 0 5px #ff0000';
  }

  cancel() {
    this.close();
    if (this.onCancel) {
      this.onCancel();
    }
  }

  close() {
    // Remove keyboard handler
    if (this.keydownHandler) {
      document.removeEventListener('keydown', this.keydownHandler, false);
      this.keydownHandler = null;
    }

    // Remove overlay
    if (this.overlay) {
      this.overlay.style.animation = 'authFadeIn 0.2s ease-out reverse';
      setTimeout(() => {
        if (this.overlay && this.overlay.parentNode) {
          this.overlay.remove();
        }
        this.overlay = null;
      }, 200);
    }

    // Resume game
    if (this.scene && this.scene.physics) {
      this.scene.physics.resume();
    }

    console.log('✓ Auth screen closed');
  }
}
