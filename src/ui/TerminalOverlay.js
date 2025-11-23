/**
 * TerminalOverlay - Cyberpunk-styled terminal UI with xterm.js
 * Connects to real bash shell via WebSocket
 */

import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { skillTree } from "../systems/SkillTree.js";

export default class TerminalOverlay {
  constructor(scene) {
    this.scene = scene;
    this.overlay = null;
    this.terminal = null;
    this.fitAddon = null;
    this.ws = null;
    this.sessionId = null;
    this.terminalData = null;
  }

  /**
   * Open terminal overlay
   */
  async open(terminalData) {
    // Reset closing flag in case object is reused
    this._closing = false;

    this.terminalData = terminalData;
    this.createOverlay();

    // Pause game physics
    this.scene.physics.pause();

    console.log("✓ Terminal opened:", terminalData.name);

    // Initialize xterm.js
    await this.initializeTerminal();

    // Connect to backend WebSocket
    await this.connectWebSocket();
  }

  /**
   * Create cyberpunk-styled terminal overlay
   */
  createOverlay() {
    // Create overlay container
    this.overlay = document.createElement("div");
    this.overlay.id = "terminal-overlay";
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
    const terminalWindow = document.createElement("div");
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
    const header = document.createElement("div");
    header.style.cssText = `
      background: #1a1a1a;
      padding: 15px 20px;
      border-bottom: 2px solid #00ffff;
      display: flex;
      justify-content: space-between;
      align-items: center;
    `;

    const title = document.createElement("span");
    title.style.cssText = `
      color: #00ffff;
      font-size: 16px;
      font-weight: bold;
      text-shadow: 0 0 10px #00ffff;
    `;
    title.textContent = `🖥️ TERMINAL - ${this.terminalData.name || "SYSTEM"}`;

    const closeBtn = document.createElement("button");
    closeBtn.textContent = "✕";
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
      z-index: 10001;
      position: relative;
    `;
    closeBtn.onmouseover = () => (closeBtn.style.background = "#ff3333");
    closeBtn.onmouseout = () => (closeBtn.style.background = "#ff0000");

    // Use addEventListener instead of onclick for better control
    closeBtn.addEventListener(
      "click",
      (e) => {
        console.log("Close button clicked");
        e.preventDefault();
        e.stopPropagation();
        this.close();
      },
      true,
    );

    // Also handle mousedown in case click doesn't fire
    closeBtn.addEventListener(
      "mousedown",
      (e) => {
        e.stopPropagation();
      },
      true,
    );

    header.appendChild(title);
    header.appendChild(closeBtn);

    // Terminal container (xterm will render here)
    const terminalContainer = document.createElement("div");
    terminalContainer.id = "terminal-container";
    terminalContainer.style.cssText = `
      flex: 1;
      padding: 10px;
      overflow: hidden;
      background:
        linear-gradient(transparent 50%, rgba(0, 255, 255, 0.02) 50%);
      background-size: 100% 4px;
    `;

    // Assemble terminal
    terminalWindow.appendChild(header);
    terminalWindow.appendChild(terminalContainer);

    this.overlay.appendChild(terminalWindow);
    document.body.appendChild(this.overlay);

    // Add CSS animations
    this.addAnimations();

    // Prevent keyboard events from reaching Phaser
    this.setupKeyboardCapture();
  }

  /**
   * Capture all keyboard events to prevent them from reaching Phaser
   */
  setupKeyboardCapture() {
    // Use bubble phase (not capture) so xterm receives events first
    this.keydownHandler = (e) => {
      // Prevent tab from switching focus away from terminal
      if (e.key === "Tab") {
        e.preventDefault();
      }

      // Allow Escape to close terminal
      if (e.key === "Escape") {
        e.preventDefault();
        this.close();
      }

      // Stop event from reaching Phaser after xterm has processed it
      e.stopPropagation();
    };

    // Listen on bubble phase (false) so xterm gets events first
    document.addEventListener("keydown", this.keydownHandler, false);
  }

  /**
   * Add CSS animations
   */
  addAnimations() {
    if (!document.getElementById("terminal-animations")) {
      const style = document.createElement("style");
      style.id = "terminal-animations";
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

        @keyframes fadeOut {
          from { opacity: 1; }
          to { opacity: 0; }
        }
      `;
      document.head.appendChild(style);
    }
  }

  /**
   * Initialize xterm.js terminal
   */
  async initializeTerminal() {
    this.terminal = new Terminal({
      cursorBlink: true,
      fontSize: 14,
      fontFamily: "Courier New, monospace",
      theme: {
        background: "#0a0a0a",
        foreground: "#00ffff",
        cursor: "#00ff00",
        selection: "rgba(0, 255, 255, 0.3)",
        black: "#000000",
        red: "#ff0000",
        green: "#00ff00",
        yellow: "#ffff00",
        blue: "#0000ff",
        magenta: "#ff00ff",
        cyan: "#00ffff",
        white: "#ffffff",
        brightBlack: "#555555",
        brightRed: "#ff5555",
        brightGreen: "#55ff55",
        brightYellow: "#ffff55",
        brightBlue: "#5555ff",
        brightMagenta: "#ff55ff",
        brightCyan: "#55ffff",
        brightWhite: "#ffffff",
      },
      allowProposedApi: true,
    });

    this.fitAddon = new FitAddon();
    this.terminal.loadAddon(this.fitAddon);

    const container = document.getElementById("terminal-container");
    this.terminal.open(container);

    // Fit terminal to container and focus
    setTimeout(() => {
      this.fitAddon.fit();
      this.terminal.focus();
    }, 100);

    // Handle window resize
    window.addEventListener("resize", () => {
      if (this.fitAddon) {
        this.fitAddon.fit();
      }
    });

    // Welcome message
    // this.terminal.writeln(
    //   "\x1b[36m╔════════════════════════════════════════════╗\x1b[0m",
    // );
    // this.terminal.writeln(
    //   "\x1b[36m║   HACKER ACADEMY TERMINAL v2.0.47          ║\x1b[0m",
    // );
    // this.terminal.writeln(
    //   "\x1b[31m║   Unauthorized access is strictly forbidden║\x1b[0m",
    // );
    // this.terminal.writeln(
    //   "\x1b[36m╚════════════════════════════════════════════╝\x1b[0m",
    // );
    // this.terminal.writeln("");
    // this.terminal.writeln(
    //   `\x1b[32mConnecting to: ${this.terminalData.name || "SYSTEM"}\x1b[0m`,
    // );
    // this.terminal.writeln("");
  }

  /**
   * Connect to backend WebSocket for real shell
   */
  async connectWebSocket() {
    try {
      // Get API URL from environment or use default
      const apiUrl =
        import.meta.env.VITE_API_URL || "http://localhost:3001/api/chat";
      const baseUrl = apiUrl.replace("/api/chat", "");

      // Create terminal session
      const response = await fetch(`${baseUrl}/api/terminal/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          terminalId: this.terminalData.id || 'dougie_terminal'
        }),
      });

      if (!response.ok) {
        throw new Error(
          `Failed to create terminal session: ${response.status}`,
        );
      }

      const { sessionId, wsUrl } = await response.json();
      this.sessionId = sessionId;

      // this.terminal.writeln("\x1b[33mEstablishing secure connection...\x1b[0m");

      // Connect WebSocket
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log("WebSocket opened");
        // this.terminal.writeln("\x1b[32m✓ Connection established\x1b[0m");
        this.terminal.writeln("");

        // Track current line for exit detection
        let currentLine = '';

        // Send user input to shell
        this.terminal.onData((data) => {
          console.log("Terminal input:", data.charCodeAt(0), data);

          // Track typed characters to detect commands
          const charCode = data.charCodeAt(0);
          if (charCode === 13) {
            // Enter pressed - process the command
            const command = currentLine.trim();

            // Check if command is 'exit'
            if (command === 'exit') {
              console.log('Exit command detected, closing terminal');
              setTimeout(() => this.close(), 500);
            }

            // Record command in skill tree
            if (command) {
              const result = skillTree.recordCommand(command);
              if (result && result.unlocked) {
                // Show notification for new skill
                this.showSkillUnlockNotification(result.command);
              }
            }

            currentLine = '';
          } else if (charCode === 127 || charCode === 8) {
            // Backspace
            currentLine = currentLine.slice(0, -1);
          } else if (charCode >= 32 && charCode < 127) {
            // Regular character
            currentLine += data;
          }

          if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            console.log("Sending to WebSocket");
            this.ws.send(data);

            // No local echo needed - the PTY (via script command) handles echo
            // The shell will send back all echoed characters
          } else {
            console.log(
              "WebSocket not ready:",
              this.ws ? this.ws.readyState : "null",
            );
          }
        });
      };

      this.ws.onmessage = async (event) => {
        // Handle binary data (Blob) from WebSocket
        let data = event.data;
        if (data instanceof Blob) {
          data = await data.text();
        }
        console.log("Received from shell:", data);
        this.terminal.write(data);
      };

      this.ws.onerror = (error) => {
        console.error("WebSocket error:", error);
        this.terminal.writeln("\r\n\x1b[31m✗ Connection error\x1b[0m\r\n");
      };

      this.ws.onclose = () => {
        console.log("WebSocket closed");
        if (this.terminal) {
          this.terminal.writeln("\r\n\x1b[31m✗ Connection closed\x1b[0m\r\n");
        }
      };
    } catch (error) {
      console.error("Terminal connection error:", error);
      this.terminal.writeln(`\r\n\x1b[31m✗ Error: ${error.message}\x1b[0m\r\n`);
      this.terminal.writeln(
        "\x1b[33mFalling back to mock terminal...\x1b[0m\r\n",
      );

      // Fall back to mock commands if WebSocket fails
      this.setupMockTerminal();
    }
  }

  /**
   * Fallback: Setup mock terminal if WebSocket fails
   */
  setupMockTerminal() {
    let currentLine = "";

    this.terminal.writeln('Type "help" for available commands\r\n');
    this.terminal.write("$ ");

    this.terminal.onData((data) => {
      if (data === "\r") {
        // Enter key
        this.terminal.write("\r\n");
        this.processMockCommand(currentLine.trim());
        currentLine = "";
        this.terminal.write("$ ");
      } else if (data === "\x7f") {
        // Backspace
        if (currentLine.length > 0) {
          currentLine = currentLine.slice(0, -1);
          this.terminal.write("\b \b");
        }
      } else {
        // Regular character
        currentLine += data;
        this.terminal.write(data);
      }
    });
  }

  /**
   * Process mock commands (fallback)
   */
  processMockCommand(command) {
    const args = command.split(" ");
    const cmd = args[0].toLowerCase();

    switch (cmd) {
      case "help":
        this.terminal.writeln("Available commands:\r");
        this.terminal.writeln("  help     - Show this help message\r");
        this.terminal.writeln("  ls       - List directory contents\r");
        this.terminal.writeln("  pwd      - Print working directory\r");
        this.terminal.writeln("  whoami   - Display current user\r");
        this.terminal.writeln("  clear    - Clear terminal screen\r");
        this.terminal.writeln("  exit     - Close terminal\r");
        this.terminal.writeln("");
        break;

      case "ls":
        this.terminal.writeln("documents/\r");
        this.terminal.writeln("downloads/\r");
        this.terminal.writeln("scripts/\r");
        this.terminal.writeln("readme.txt\r");
        this.terminal.writeln("");
        break;

      case "pwd":
        this.terminal.writeln("/home/hacker\r");
        this.terminal.writeln("");
        break;

      case "whoami":
        this.terminal.writeln("hacker\r");
        this.terminal.writeln("");
        break;

      case "clear":
        this.terminal.clear();
        break;

      case "exit":
        this.close();
        break;

      default:
        if (cmd) {
          this.terminal.writeln(
            `\x1b[31mbash: ${cmd}: command not found\x1b[0m\r`,
          );
          this.terminal.writeln("");
        }
        break;
    }
  }

  /**
   * Show skill unlock notification
   */
  showSkillUnlockNotification(commandDef) {
    // Use scene's notification system if available
    if (this.scene.showNotification) {
      this.scene.showNotification(
        `New Skill: ${commandDef.displayName}`,
        'success'
      );
    } else {
      // Fallback to console
      console.log(`🎓 ${commandDef.icon} ${commandDef.displayName} - ${commandDef.description}`);
    }
  }

  /**
   * Close terminal
   */
  close() {
    console.log(
      "Close called, _closing:",
      this._closing,
      "overlay:",
      !!this.overlay,
    );

    // Prevent double-close
    if (this._closing) {
      console.log("Already closing, ignoring");
      return;
    }
    this._closing = true;

    console.log("Closing terminal...");

    // Remove keyboard capture
    if (this.keydownHandler) {
      document.removeEventListener("keydown", this.keydownHandler, false);
      this.keydownHandler = null;
    }

    // Close WebSocket
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    // Destroy terminal session on backend
    if (this.sessionId) {
      const apiUrl =
        import.meta.env.VITE_API_URL || "http://localhost:3001/api/chat";
      const baseUrl = apiUrl.replace("/api/chat", "");

      fetch(`${baseUrl}/api/terminal/${this.sessionId}/destroy`, {
        method: "POST",
      }).catch((err) =>
        console.error("Failed to destroy terminal session:", err),
      );

      this.sessionId = null;
    }

    // Dispose terminal
    if (this.terminal) {
      this.terminal.dispose();
      this.terminal = null;
    }

    // Remove overlay
    if (this.overlay) {
      this.overlay.style.animation = "fadeOut 0.2s ease-out";
      const overlay = this.overlay;
      this.overlay = null;

      setTimeout(() => {
        if (overlay && overlay.parentNode) {
          overlay.remove();
        }
      }, 200);
    }

    // Resume game physics
    if (this.scene && this.scene.physics) {
      this.scene.physics.resume();
    }

    console.log("✓ Terminal closed");
  }
}
