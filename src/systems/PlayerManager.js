/**
 * PlayerManager - Handles player identity, progression, and state
 */

export class PlayerManager {
  constructor() {
    this.handle = null;
    this.handleSet = false;
  }

  /**
   * Initialize player - check if they have a saved handle
   */
  initialize() {
    const saved = localStorage.getItem('hacker_academy_player');
    if (saved) {
      const data = JSON.parse(saved);
      this.handle = data.handle;
      this.handleSet = true;
    }
    return this.handleSet;
  }

  /**
   * Set player's hacker handle
   * Called during first conversation with Vex
   */
  setHandle(handle) {
    // Validate handle
    const sanitized = this.sanitizeHandle(handle);
    if (!sanitized) {
      return { success: false, error: 'Invalid handle' };
    }

    this.handle = sanitized;
    this.handleSet = true;

    // Save to localStorage
    this.save();

    return { success: true, handle: this.handle };
  }

  /**
   * Sanitize handle - allow letters, numbers, underscores, hyphens
   * Max 16 characters
   */
  sanitizeHandle(handle) {
    if (!handle || typeof handle !== 'string') return null;

    // Trim and limit length
    const cleaned = handle.trim().substring(0, 16);

    // Only allow alphanumeric, underscore, hyphen
    if (!/^[a-zA-Z0-9_-]+$/.test(cleaned)) {
      return null;
    }

    return cleaned;
  }

  /**
   * Get player handle
   */
  getHandle() {
    return this.handle || 'unknown';
  }

  /**
   * Check if handle is set
   */
  hasHandle() {
    return this.handleSet;
  }

  /**
   * Save player data
   */
  save() {
    const data = {
      handle: this.handle,
      createdAt: Date.now()
    };
    localStorage.setItem('hacker_academy_player', JSON.stringify(data));
  }

  /**
   * Reset player (for new game)
   */
  reset() {
    this.handle = null;
    this.handleSet = false;
    localStorage.removeItem('hacker_academy_player');
  }

  /**
   * Get terminal username for specific terminal
   * Each terminal has its own user context
   */
  getTerminalUser(terminalId) {
    switch (terminalId) {
      case 'vex_terminal':
        return 'vex';
      case 'ghost_terminal':
        return 'ghost';
      case 'nova_terminal':
        return 'nova';
      case 'patch_terminal':
        return 'patch';
      case 'dougie_terminal':
        return 'dougie';
      case 'player_terminal':
        return this.handle || 'player';
      default:
        return this.handle || 'user';
    }
  }

  /**
   * Get PS1 prompt for terminal
   */
  getTerminalPrompt(terminalId) {
    const user = this.getTerminalUser(terminalId);
    const host = terminalId.replace('_terminal', '');
    return `\\[\\033[32m\\]${user}@${host}\\[\\033[0m\\]:\\[\\033[34m\\]\\w\\[\\033[0m\\]\\$ `;
  }
}

// Singleton instance
export const playerManager = new PlayerManager();
