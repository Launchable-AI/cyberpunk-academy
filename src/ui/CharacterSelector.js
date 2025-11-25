/**
 * CharacterSelector - Visual character selection dialog
 * Shows character portraits and sprites in a grid
 */
export default class CharacterSelector {
    constructor() {
        this.onSelect = null;
        this.characters = [];
    }

    /**
     * Show character selection dialog
     * @param {Array} characters - Available characters
     * @param {Function} onSelect - Callback when character selected
     */
    async show(characters, onSelect) {
        this.characters = characters;
        this.onSelect = onSelect;

        // Get server URL from environment - supports deployment flexibility
        const apiUrl = import.meta.env?.VITE_API_URL || 'http://localhost:3001/api/chat';
        // Extract base URL, removing API path suffixes
        try {
            const url = new URL(apiUrl);
            this.serverUrl = `${url.protocol}//${url.host}`;
        } catch (e) {
            // Fallback if URL parsing fails
            this.serverUrl = apiUrl.replace('/api/chat', '').replace('/api', '');
        }
        // Remove trailing slash if present
        if (this.serverUrl.endsWith('/')) {
            this.serverUrl = this.serverUrl.slice(0, -1);
        }

        console.log('=== Character Selector ===');
        console.log(`Received ${characters.length} characters from API`);
        console.log(`Server URL: ${this.serverUrl}`);
        console.log('Note: Backend server must be running for images to load');
        console.log('Set VITE_API_URL environment variable to change server URL');
        console.log('=========================');

        // Create modal
        const modal = document.createElement('div');
        modal.id = 'character-selector-modal';
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.95);
            z-index: 10000;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 40px;
        `;

        const panel = document.createElement('div');
        panel.style.cssText = `
            background: #1a1a1a;
            border: 3px solid #00ffff;
            padding: 30px;
            max-width: 900px;
            max-height: 80vh;
            overflow-y: auto;
            box-shadow: 0 0 50px rgba(0, 255, 255, 0.5);
        `;

        panel.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 25px;">
                <h2 style="color: #00ffff; font-size: 24px; margin: 0;">Select Character</h2>
                <button id="close-selector" style="background: #ff0000; padding: 8px 20px; color: #fff; border: none; cursor: pointer; font-family: 'Courier New', monospace; font-size: 14px;">Close</button>
            </div>
            <div id="character-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 20px;">
                <!-- Characters will be loaded here -->
            </div>
        `;

        modal.appendChild(panel);
        document.body.appendChild(modal);

        // Close button
        panel.querySelector('#close-selector').onclick = () => {
            this.close();
        };

        // Load characters into grid
        await this.loadCharacterGrid();
    }

    async loadCharacterGrid() {
        const grid = document.getElementById('character-grid');
        if (!grid) return;

        grid.innerHTML = '';

        // Filter out invalid/duplicate characters
        const validCharacters = [];
        const seenIds = new Set();

        for (const char of this.characters) {
            // Skip if we've already seen this character ID (prevents duplicates)
            if (seenIds.has(char.id)) {
                console.log(`Skipping duplicate character: ${char.id}`);
                continue;
            }

            // Skip if character doesn't have minimum required data
            if (!char.assets || !char.assets.frames || !char.assets.frames.down) {
                console.log(`Skipping invalid character ${char.id}: missing required assets`);
                continue;
            }

            // Skip if stage is too early (not finalized)
            if (char.stage !== 'finalized') {
                console.log(`Skipping character ${char.id}: stage=${char.stage}, not finalized`);
                continue;
            }

            seenIds.add(char.id);
            validCharacters.push(char);
        }

        console.log(`Loading ${validCharacters.length} valid characters out of ${this.characters.length} total`);

        for (const char of validCharacters) {
            const card = document.createElement('div');
            card.style.cssText = `
                background: #222;
                border: 2px solid #00ffff;
                padding: 15px;
                cursor: pointer;
                transition: all 0.2s;
                text-align: center;
            `;

            // Debug: Log character data
            console.log(`Loading character ${char.id}:`, {
                name: char.name,
                portrait: char.assets?.portrait,
                baseSprite: char.assets?.baseSprite,
                selectedVariant: char.assets?.selectedVariant,
                variants: char.assets?.variants?.length
            });

            // Build portrait path using server URL from this.serverUrl
            let portraitPath = null;
            if (char.assets?.portrait?.localPath) {
                portraitPath = `${this.serverUrl}/assets/characters/${char.id}/${char.assets.portrait.localPath}`;
            } else if (char.assets?.portrait) {
                portraitPath = `${this.serverUrl}/assets/characters/${char.id}/portrait.png`;
            }

            console.log(`  Portrait: ${portraitPath || 'none'}`);

            // Add cache-busting timestamp to force reload of updated sprites
            const timestamp = Date.now();
            const cacheBust = `?t=${timestamp}`;

            // Validate and cap frame count
            const frameCount = Math.min(char.assets?.frames?.down?.count || 8, 16);

            // Get display name - prefer name, then userPrompt, then fallback
            const displayName = char.name || char.userPrompt || 'Unnamed Character';
            console.log(`  Display name: ${displayName}`);

            // Simplified display without sprite preview
            card.innerHTML = `
                <div style="margin-bottom: 15px;">
                    ${portraitPath
                        ? `<div style="width: 100%; height: 180px; background: #111; border: 2px solid #ff00ff; margin-bottom: 10px; display: flex; align-items: center; justify-content: center; overflow: hidden;">
                               <img src="${portraitPath}${cacheBust}"
                                    onerror="console.error('Failed to load portrait:', this.src); this.parentElement.innerHTML='<div style=\\'color:#ff0000;font-size:11px;text-align:center;padding:10px;\\'>Portrait not found<br><span style=\\'font-size:9px;color:#666;\\'>${portraitPath}</span></div>'"
                                    onload="console.log('Portrait loaded:', this.src)"
                                    style="width: 100%; height: 100%; object-fit: cover;">
                           </div>`
                        : '<div style="width: 100%; height: 180px; background: #111; border: 2px solid #ff00ff; margin-bottom: 10px; display: flex; align-items: center; justify-content: center; color: #666; font-size: 11px;">No Portrait</div>'}
                </div>
                <div style="color: #ffff00; font-weight: bold; font-size: 16px; margin-bottom: 8px;">${displayName}</div>
                <div style="color: #888; font-size: 12px; margin-bottom: 5px;">
                    ${frameCount} frames
                </div>
                <div style="color: #666; font-size: 9px; word-break: break-all; opacity: 0.7;">
                    ${char.id}
                </div>
            `;

            // Hover effect
            card.onmouseenter = () => {
                card.style.borderColor = '#00ff00';
                card.style.boxShadow = '0 0 20px rgba(0, 255, 0, 0.3)';
                card.style.transform = 'scale(1.05)';
            };

            card.onmouseleave = () => {
                card.style.borderColor = '#00ffff';
                card.style.boxShadow = 'none';
                card.style.transform = 'scale(1)';
            };

            // Click to select
            card.onclick = () => {
                if (this.onSelect) {
                    this.onSelect(char);
                }
                this.close();
            };

            grid.appendChild(card);
        }

        console.log(`✓ Loaded ${this.characters.length} characters into selector`);
    }

    close() {
        const modal = document.getElementById('character-selector-modal');
        if (modal) {
            modal.remove();
        }
    }
}
