/**
 * HandleInputDialog - Prompt player to choose their hacker handle
 * Triggered during first conversation with Vex
 */

export default class HandleInputDialog {
  constructor() {
    this.overlay = null;
    this.onSubmit = null;
    this.onCancel = null;
  }

  /**
   * Show handle input dialog
   * @param {Function} onSubmit - Callback with chosen handle
   * @param {Function} onCancel - Callback if cancelled
   */
  show(onSubmit, onCancel) {
    this.onSubmit = onSubmit;
    this.onCancel = onCancel;
    this.createOverlay();
  }

  createOverlay() {
    // Create overlay
    this.overlay = document.createElement('div');
    this.overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background: rgba(0, 0, 0, 0.95);
      z-index: 11000;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'Courier New', monospace;
      animation: fadeIn 0.3s ease-out;
    `;

    // Dialog window
    const dialog = document.createElement('div');
    dialog.style.cssText = `
      width: 500px;
      background: #0a0a0a;
      border: 3px solid #00ff00;
      box-shadow: 0 0 40px rgba(0, 255, 0, 0.6), inset 0 0 20px rgba(0, 255, 0, 0.1);
      padding: 0;
      animation: slideIn 0.4s ease-out;
    `;

    // Header
    const header = document.createElement('div');
    header.style.cssText = `
      background: linear-gradient(135deg, #1a2e1a 0%, #0a1a0a 100%);
      padding: 20px;
      border-bottom: 2px solid #00ff00;
    `;

    const title = document.createElement('div');
    title.style.cssText = `
      color: #00ff00;
      font-size: 18px;
      font-weight: bold;
      text-shadow: 0 0 10px #00ff00;
      text-align: center;
    `;
    title.textContent = '⚡ CHOOSE YOUR HANDLE ⚡';

    header.appendChild(title);

    // Content
    const content = document.createElement('div');
    content.style.cssText = `
      padding: 30px;
    `;

    // Prompt text
    const promptText = document.createElement('div');
    promptText.style.cssText = `
      color: #00ffff;
      font-size: 14px;
      margin-bottom: 20px;
      text-align: center;
      line-height: 1.5;
    `;
    promptText.innerHTML = `Vex asked: <span style="color: #00ff00;">"What do they call you out there?"</span><br><br>Enter your hacker handle:`;

    // Input field
    this.handleInput = document.createElement('input');
    this.handleInput.type = 'text';
    this.handleInput.maxLength = 16;
    this.handleInput.placeholder = 'e.g., Razor, N3on, ByteGhost...';
    this.handleInput.style.cssText = `
      width: 100%;
      background: rgba(0, 255, 0, 0.05);
      border: 2px solid #00ff00;
      color: #00ff00;
      font-family: 'Courier New', monospace;
      font-size: 20px;
      padding: 15px;
      outline: none;
      text-align: center;
      box-shadow: 0 0 10px rgba(0, 255, 0, 0.3), inset 0 0 10px rgba(0, 255, 0, 0.1);
      transition: all 0.3s;
    `;

    this.handleInput.addEventListener('focus', () => {
      this.handleInput.style.boxShadow = '0 0 20px rgba(0, 255, 0, 0.6), inset 0 0 10px rgba(0, 255, 0, 0.2)';
    });

    this.handleInput.addEventListener('blur', () => {
      this.handleInput.style.boxShadow = '0 0 10px rgba(0, 255, 0, 0.3), inset 0 0 10px rgba(0, 255, 0, 0.1)';
    });

    // Validation hint
    const hint = document.createElement('div');
    hint.style.cssText = `
      color: #888;
      font-size: 11px;
      margin-top: 10px;
      text-align: center;
    `;
    hint.textContent = 'Letters, numbers, hyphens, underscores only. Max 16 characters.';

    // Error message
    this.errorMessage = document.createElement('div');
    this.errorMessage.style.cssText = `
      color: #ff0000;
      font-size: 12px;
      margin-top: 10px;
      text-align: center;
      min-height: 20px;
      font-weight: bold;
      text-shadow: 0 0 5px #ff0000;
    `;

    // Buttons
    const buttonContainer = document.createElement('div');
    buttonContainer.style.cssText = `
      display: flex;
      gap: 10px;
      margin-top: 25px;
    `;

    const submitBtn = document.createElement('button');
    submitBtn.textContent = 'CONFIRM';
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
    submitBtn.onclick = () => this.submit();

    buttonContainer.appendChild(submitBtn);

    // Assemble content
    content.appendChild(promptText);
    content.appendChild(this.handleInput);
    content.appendChild(hint);
    content.appendChild(this.errorMessage);
    content.appendChild(buttonContainer);

    // Assemble dialog
    dialog.appendChild(header);
    dialog.appendChild(content);

    this.overlay.appendChild(dialog);
    document.body.appendChild(this.overlay);

    // Add animations
    this.addAnimations();

    // Focus input and setup keyboard
    setTimeout(() => {
      this.handleInput.focus();
      this.setupKeyboard();
    }, 100);
  }

  addAnimations() {
    if (!document.getElementById('handle-dialog-animations')) {
      const style = document.createElement('style');
      style.id = 'handle-dialog-animations';
      style.textContent = `
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes slideIn {
          from {
            transform: translateY(-50px) scale(0.9);
            opacity: 0;
          }
          to {
            transform: translateY(0) scale(1);
            opacity: 1;
          }
        }
      `;
      document.head.appendChild(style);
    }
  }

  setupKeyboard() {
    this.keyHandler = (e) => {
      e.stopPropagation();

      if (e.key === 'Enter') {
        e.preventDefault();
        this.submit();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.cancel();
      }
    };

    document.addEventListener('keydown', this.keyHandler, false);
  }

  submit() {
    const handle = this.handleInput.value.trim();

    // Validate
    if (!handle) {
      this.showError('Handle cannot be empty');
      return;
    }

    if (!/^[a-zA-Z0-9_-]+$/.test(handle)) {
      this.showError('Only letters, numbers, hyphens, and underscores allowed');
      return;
    }

    if (handle.length > 16) {
      this.showError('Handle too long (max 16 characters)');
      return;
    }

    // Success - close and callback
    this.close();
    if (this.onSubmit) {
      this.onSubmit(handle);
    }
  }

  cancel() {
    this.close();
    if (this.onCancel) {
      this.onCancel();
    }
  }

  showError(message) {
    this.errorMessage.textContent = message;
    this.handleInput.style.animation = 'shake 0.5s ease-out';
    setTimeout(() => {
      this.handleInput.style.animation = '';
    }, 500);
  }

  close() {
    // Remove keyboard handler
    if (this.keyHandler) {
      document.removeEventListener('keydown', this.keyHandler, false);
      this.keyHandler = null;
    }

    // Remove overlay
    if (this.overlay && this.overlay.parentNode) {
      this.overlay.style.animation = 'fadeIn 0.2s ease-out reverse';
      setTimeout(() => {
        if (this.overlay && this.overlay.parentNode) {
          this.overlay.remove();
        }
        this.overlay = null;
      }, 200);
    }
  }
}
