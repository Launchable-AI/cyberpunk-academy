/**
 * TerminalOverlay - Cyberpunk-styled pseudo-terminal UI
 * Displays a terminal interface over the game when activated
 */

export default class TerminalOverlay {
  constructor(scene) {
    this.scene = scene;
    this.overlay = null;
    this.terminalElement = null;
    this.inputElement = null;
    this.outputElement = null;
    this.terminalData = null;
    this.history = [];
    this.historyIndex = -1;
    this.currentLine = '';
  }

  /**
   * Open terminal overlay
   */
  open(terminalData) {
    this.terminalData = terminalData;
    this.createOverlay();

    // Pause game physics
    this.scene.physics.pause();

    console.log('✓ Terminal opened:', terminalData.name);
  }

  /**
   * Create cyberpunk-styled terminal overlay
   */
  createOverlay() {
    // Create overlay container
    this.overlay = document.createElement('div');
    this.overlay.id = 'terminal-overlay';
    this.overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background: rgba(0, 0, 0, 0.95);
      z-index: 10000;
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'Courier New', monospace;
      animation: fadeIn 0.3s ease-out;
    `;

    // Terminal window
    const terminalWindow = document.createElement('div');
    terminalWindow.style.cssText = `
      width: 90%;
      max-width: 1200px;
      height: 80%;
      background: #0a0a0a;
      border: 3px solid #00ffff;
      box-shadow: 0 0 40px rgba(0, 255, 255, 0.5), inset 0 0 20px rgba(0, 255, 255, 0.1);
      display: flex;
      flex-direction: column;
      animation: terminalSlideIn 0.4s ease-out;
    `;

    // Terminal header
    const header = document.createElement('div');
    header.style.cssText = `
      background: #1a1a1a;
      padding: 15px 20px;
      border-bottom: 2px solid #00ffff;
      display: flex;
      justify-content: space-between;
      align-items: center;
    `;

    const title = document.createElement('span');
    title.style.cssText = `
      color: #00ffff;
      font-size: 16px;
      font-weight: bold;
      text-shadow: 0 0 10px #00ffff;
    `;
    title.textContent = `🖥️ TERMINAL - ${this.terminalData.name || 'SYSTEM'}`;

    const closeBtn = document.createElement('button');
    closeBtn.textContent = '✕';
    closeBtn.style.cssText = `
      background: #ff0000;
      color: #fff;
      border: none;
      padding: 5px 15px;
      cursor: pointer;
      font-family: 'Courier New', monospace;
      font-weight: bold;
      font-size: 14px;
      transition: all 0.2s;
    `;
    closeBtn.onmouseover = () => closeBtn.style.background = '#ff3333';
    closeBtn.onmouseout = () => closeBtn.style.background = '#ff0000';
    closeBtn.onclick = () => this.close();

    header.appendChild(title);
    header.appendChild(closeBtn);

    // Terminal output area
    this.outputElement = document.createElement('div');
    this.outputElement.style.cssText = `
      flex: 1;
      padding: 20px;
      overflow-y: auto;
      color: #00ffff;
      font-size: 14px;
      line-height: 1.5;
      background:
        linear-gradient(transparent 50%, rgba(0, 255, 255, 0.02) 50%);
      background-size: 100% 4px;
    `;

    // Terminal input area
    const inputContainer = document.createElement('div');
    inputContainer.style.cssText = `
      padding: 15px 20px;
      border-top: 2px solid #00ffff;
      background: #0a0a0a;
      display: flex;
      align-items: center;
      gap: 10px;
    `;

    const prompt = document.createElement('span');
    prompt.style.cssText = `
      color: #00ff00;
      font-weight: bold;
    `;
    prompt.textContent = 'hacker@academy:~$';

    this.inputElement = document.createElement('input');
    this.inputElement.type = 'text';
    this.inputElement.style.cssText = `
      flex: 1;
      background: transparent;
      border: none;
      color: #00ffff;
      font-family: 'Courier New', monospace;
      font-size: 14px;
      outline: none;
    `;
    this.inputElement.placeholder = 'Enter command...';

    // Input handlers
    this.inputElement.addEventListener('keydown', (e) => this.handleKeyDown(e));

    inputContainer.appendChild(prompt);
    inputContainer.appendChild(this.inputElement);

    // Assemble terminal
    terminalWindow.appendChild(header);
    terminalWindow.appendChild(this.outputElement);
    terminalWindow.appendChild(inputContainer);

    this.overlay.appendChild(terminalWindow);
    document.body.appendChild(this.overlay);

    // Add CSS animations
    this.addAnimations();

    // Show welcome message
    this.showWelcome();

    // Focus input
    setTimeout(() => this.inputElement.focus(), 100);
  }

  /**
   * Add CSS animations
   */
  addAnimations() {
    if (!document.getElementById('terminal-animations')) {
      const style = document.createElement('style');
      style.id = 'terminal-animations';
      style.textContent = `
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes terminalSlideIn {
          from {
            transform: translateY(-50px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }

        @keyframes blink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0; }
        }

        @keyframes fadeOut {
          from { opacity: 1; }
          to { opacity: 0; }
        }

        .terminal-cursor {
          display: inline-block;
          width: 8px;
          height: 16px;
          background: #00ff00;
          animation: blink 1s infinite;
          margin-left: 2px;
        }
      `;
      document.head.appendChild(style);
    }
  }

  /**
   * Show welcome message
   */
  showWelcome() {
    const messages = [
      { text: '╔════════════════════════════════════════════╗', color: '#00ffff' },
      { text: '║   HACKER ACADEMY TERMINAL v2.0.47         ║', color: '#00ffff' },
      { text: '║   Unauthorized access is strictly forbidden║', color: '#ff0000' },
      { text: '╚════════════════════════════════════════════╝', color: '#00ffff' },
      { text: '', color: '#00ffff' },
      { text: `Connected to: ${this.terminalData.name || 'SYSTEM'}`, color: '#00ff00' },
      { text: `Location: ${this.terminalData.location || 'Unknown'}`, color: '#888' },
      { text: '', color: '#00ffff' },
      { text: 'Type "help" for available commands', color: '#ffff00' },
      { text: '', color: '#00ffff' }
    ];

    messages.forEach((msg, index) => {
      setTimeout(() => {
        this.writeLine(msg.text, msg.color);
      }, index * 50);
    });
  }

  /**
   * Write line to output
   */
  writeLine(text, color = '#00ffff') {
    const line = document.createElement('div');
    line.style.color = color;
    line.textContent = text;
    this.outputElement.appendChild(line);
    this.outputElement.scrollTop = this.outputElement.scrollHeight;
  }

  /**
   * Handle keyboard input
   */
  handleKeyDown(e) {
    // Prevent all keyboard events from propagating to Phaser's game controls
    e.stopPropagation();

    if (e.key === 'Enter') {
      e.preventDefault();
      const command = this.inputElement.value.trim();

      if (command) {
        // Show command in output
        this.writeLine(`hacker@academy:~$ ${command}`, '#00ff00');

        // Add to history
        this.history.push(command);
        this.historyIndex = this.history.length;

        // Process command
        this.processCommand(command);
      }

      // Clear input
      this.inputElement.value = '';

    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (this.historyIndex > 0) {
        this.historyIndex--;
        this.inputElement.value = this.history[this.historyIndex];
      }

    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (this.historyIndex < this.history.length - 1) {
        this.historyIndex++;
        this.inputElement.value = this.history[this.historyIndex];
      } else {
        this.historyIndex = this.history.length;
        this.inputElement.value = '';
      }

    } else if (e.key === 'Escape') {
      e.preventDefault();
      this.close();
    }
  }

  /**
   * Process terminal commands (mock for now)
   */
  processCommand(command) {
    const args = command.split(' ');
    const cmd = args[0].toLowerCase();

    switch (cmd) {
      case 'help':
        this.writeLine('');
        this.writeLine('Available commands:', '#ffff00');
        this.writeLine('  help     - Show this help message', '#00ffff');
        this.writeLine('  ls       - List directory contents', '#00ffff');
        this.writeLine('  pwd      - Print working directory', '#00ffff');
        this.writeLine('  whoami   - Display current user', '#00ffff');
        this.writeLine('  clear    - Clear terminal screen', '#00ffff');
        this.writeLine('  exit     - Close terminal', '#00ffff');
        this.writeLine('');
        this.writeLine('Note: Full shell coming soon!', '#888');
        this.writeLine('');
        break;

      case 'ls':
        this.writeLine('');
        this.writeLine('documents/', '#00ffff');
        this.writeLine('downloads/', '#00ffff');
        this.writeLine('scripts/', '#00ffff');
        this.writeLine('readme.txt', '#888');
        this.writeLine('');
        break;

      case 'pwd':
        this.writeLine('/home/hacker', '#00ffff');
        this.writeLine('');
        break;

      case 'whoami':
        this.writeLine('hacker', '#00ff00');
        this.writeLine('');
        break;

      case 'clear':
        this.outputElement.innerHTML = '';
        break;

      case 'exit':
        this.close();
        break;

      default:
        this.writeLine(`bash: ${cmd}: command not found`, '#ff0000');
        this.writeLine('Type "help" for available commands', '#888');
        this.writeLine('');
        break;
    }
  }

  /**
   * Close terminal
   */
  close() {
    if (this.overlay) {
      // Fade out animation
      this.overlay.style.animation = 'fadeOut 0.2s ease-out';
      setTimeout(() => {
        this.overlay.remove();
        this.overlay = null;
      }, 200);
    }

    // Resume game physics
    this.scene.physics.resume();

    console.log('✓ Terminal closed');
  }
}
