/**
 * Terminal Server - WebSocket-based terminal sessions
 * For development: Spawns Docker containers with bash shells
 * For production: Will integrate with E2B
 */

import { WebSocketServer } from "ws";
import { spawn } from "child_process";
import os from "os";

export class TerminalServer {
  constructor(httpServer) {
    this.wss = new WebSocketServer({
      server: httpServer,
      path: "/ws/terminal",
    });
    this.sessions = new Map(); // sessionId → { process, ws }

    this.wss.on("connection", (ws, req) => {
      this.handleConnection(ws, req);
    });

    console.log("✓ Terminal WebSocket server initialized");
  }

  async handleConnection(ws, req) {
    const url = new URL(req.url, "http://localhost");
    const sessionId = url.searchParams.get("sessionId");
    const terminalId = url.searchParams.get("terminalId") || "dougie_terminal";

    if (!sessionId) {
      ws.close(1008, "Session ID required");
      return;
    }

    console.log(`🔧 Terminal connection: ${sessionId} (${terminalId})`);

    try {
      // For development: spawn Docker container with bash
      // For production: this will be replaced with E2B SDK
      const shell = await this.spawnDockerShell(sessionId, terminalId);

      this.sessions.set(sessionId, { process: shell, ws });

      // Send welcome message
      // ws.send('\x1b[32m✓ Connected to sandbox shell\x1b[0m\r\n');
      // ws.send('\x1b[33mType "help" for available commands\x1b[0m\r\n');

      // Relay data: xterm → shell
      ws.on("message", (data) => {
        console.log(
          "   Received from client:",
          JSON.stringify(data.toString()),
          "bytes:",
          data.length,
          "codes:",
          Array.from(data).map((b) => b.toString()),
        );
        if (shell.stdin.writable) {
          // Convert \r (carriage return, char 13) to \n (line feed, char 10) for bash
          let input = data.toString();
          if (input === "\r") {
            input = "\n";
            console.log("   Converted CR to LF");
          }
          shell.stdin.write(input);
          console.log("   Written to shell stdin");
        } else {
          console.log("   Shell stdin not writable!");
        }
      });

      // Relay data: shell → xterm
      shell.stdout.on("data", (data) => {
        console.log(
          "   Shell stdout:",
          JSON.stringify(data.toString().substring(0, 100)),
        );
        if (ws.readyState === ws.OPEN) {
          // Convert LF to CRLF for proper terminal display
          let output = data.toString().replace(/\n/g, "\r\n");
          ws.send(output);
        }
      });

      shell.stderr.on("data", (data) => {
        console.log(
          "   Shell stderr:",
          JSON.stringify(data.toString().substring(0, 100)),
        );
        if (ws.readyState === ws.OPEN) {
          // Convert LF to CRLF for proper terminal display
          let output = data.toString().replace(/\n/g, "\r\n");
          ws.send(output);
        }
      });

      // Handle shell exit
      shell.on("exit", (code) => {
        console.log(
          `   Shell exited with code ${code} for session ${sessionId}`,
        );
        if (ws.readyState === ws.OPEN) {
          ws.send(`\r\n\x1b[31m✗ Shell exited (code ${code})\x1b[0m\r\n`);
          ws.close();
        }
        this.sessions.delete(sessionId);
      });

      // Handle WebSocket disconnect
      ws.on("close", () => {
        console.log(`   WebSocket closed for session ${sessionId}`);
        if (shell && !shell.killed) {
          shell.kill();
        }
        this.sessions.delete(sessionId);
      });
    } catch (error) {
      console.error("Terminal spawn error:", error);
      ws.send(`\x1b[31m✗ Error: ${error.message}\x1b[0m\r\n`);
      ws.close(1011, "Spawn failed");
    }
  }

  /**
   * Get terminal configuration based on terminal ID
   */
  getTerminalConfig(terminalId) {
    const configs = {
      'vex_terminal': {
        user: 'vex',
        workdir: '/home/vex',
        ps1: 'PS1=\\[\\033[32m\\]vex@vex-terminal\\[\\033[0m\\]:\\[\\033[34m\\]\\w\\[\\033[0m\\]\\$ '
      },
      'dougie_terminal': {
        user: 'dougie',
        workdir: '/home/dougie',
        ps1: 'PS1=\\[\\033[32m\\]dougie@dougie-terminal\\[\\033[0m\\]:\\[\\033[34m\\]\\w\\[\\033[0m\\]\\$ '
      },
      'patch_terminal': {
        user: 'patch',
        workdir: '/home/patch',
        ps1: 'PS1=\\[\\033[32m\\]patch@patch-terminal\\[\\033[0m\\]:\\[\\033[34m\\]\\w\\[\\033[0m\\]\\$ '
      },
      'ghost_terminal': {
        user: 'ghost',
        workdir: '/home/ghost',
        ps1: 'PS1=\\[\\033[32m\\]ghost@ghost-terminal\\[\\033[0m\\]:\\[\\033[34m\\]\\w\\[\\033[0m\\]\\$ '
      },
      'nova_terminal': {
        user: 'nova',
        workdir: '/home/nova',
        ps1: 'PS1=\\[\\033[32m\\]nova@nova-terminal\\[\\033[0m\\]:\\[\\033[34m\\]\\w\\[\\033[0m\\]\\$ '
      }
    };

    return configs[terminalId] || configs['dougie_terminal'];
  }

  /**
   * Spawn a bash shell in Docker container
   * For development purposes - will be replaced with E2B
   */
  async spawnDockerShell(sessionId, terminalId = 'dougie_terminal') {
    // Map terminal ID to user and working directory
    const terminalConfig = this.getTerminalConfig(terminalId);

    // Check if running in Docker-capable environment
    const platform = os.platform();

    // Try to use Docker if available, otherwise fall back to local shell
    try {
      // Test if Docker is available
      await new Promise((resolve, reject) => {
        const test = spawn("docker", ["--version"]);
        test.on("exit", (code) => {
          if (code === 0) resolve();
          else reject(new Error("Docker not available"));
        });
        test.on("error", reject);
      });

      // Docker is available - spawn container
      console.log(`   Using Docker container for user: ${terminalConfig.user}`);
      const containerName = `terminal-${sessionId}`;

      // Use 'script' to create a pseudo-TTY for proper bash behavior
      // This enables readline features like autocomplete, arrow keys, etc.
      const shell = spawn("docker", [
        "run",
        "--rm", // Remove container when it exits
        "--name",
        containerName,
        "-i", // Interactive (no TTY - handled by xterm.js)
        "--network",
        "none", // No network access (security)
        "--memory",
        "256m", // Memory limit
        "--cpus",
        "0.5", // CPU limit
        "-e",
        "TERM=xterm-256color", // Set terminal type
        "-e",
        terminalConfig.ps1, // Dynamic prompt based on terminal
        "-w",
        terminalConfig.workdir, // Set working directory
        "-u",
        terminalConfig.user, // Run as specific user
        "hacker-academy-terminal", // Our custom image
        "script",
        "-qec",
        "/bin/bash",
        "/dev/null", // Use script to create PTY
      ]);

      // Log any errors from the spawn process
      shell.on("error", (err) => {
        console.error("   Docker spawn error:", err);
      });

      // Log stderr for debugging
      shell.stderr.on("data", (data) => {
        console.error("   Docker stderr:", data.toString());
      });

      return shell;
    } catch (error) {
      // Docker not available - use local shell (DEV ONLY)
      console.log("   ⚠️  Docker not available, using local shell (DEV ONLY)");
      console.log("   ⚠️  This is NOT secure for production!");

      const shell =
        platform === "win32" ? spawn("cmd.exe") : spawn("/bin/bash", ["-i"]);

      return shell;
    }
  }

  /**
   * Create a new terminal session
   * Returns sessionId for WebSocket connection
   */
  createSession() {
    const sessionId = `term_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    return { sessionId };
  }

  /**
   * Destroy a terminal session
   */
  destroySession(sessionId) {
    const session = this.sessions.get(sessionId);
    if (session) {
      if (session.process && !session.process.killed) {
        session.process.kill();
      }
      if (session.ws && session.ws.readyState === session.ws.OPEN) {
        session.ws.close();
      }
      this.sessions.delete(sessionId);
      console.log(`🗑️  Session destroyed: ${sessionId}`);
    }
  }

  /**
   * Get active sessions info
   */
  getActiveSessions() {
    return {
      count: this.sessions.size,
      sessions: Array.from(this.sessions.keys()),
    };
  }
}
