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

        for (const char of this.characters) {
            const card = document.createElement('div');
            card.style.cssText = `
                background: #222;
                border: 2px solid #00ffff;
                padding: 15px;
                cursor: pointer;
                transition: all 0.2s;
                text-align: center;
            `;

            // Get portrait path
            const portraitPath = char.assets?.portrait?.localPath
                ? `/assets/characters/${char.id}/${char.assets.portrait.localPath}`
                : null;

            // Get base sprite path - use same logic as character creator
            let spritePath = null;
            if (char.assets?.baseSprite) {
                spritePath = `/assets/characters/${char.id}/${char.assets.baseSprite.localPath}`;
            } else if (char.assets?.selectedVariant !== null && char.assets?.selectedVariant !== undefined) {
                spritePath = `/assets/characters/${char.id}/variants/variant_${char.assets.selectedVariant + 1}.png`;
            }

            card.innerHTML = `
                <div style="margin-bottom: 10px;">
                    ${portraitPath
                        ? `<img src="${portraitPath}" style="width: 100%; height: 150px; object-fit: cover; border: 2px solid #ff00ff; margin-bottom: 10px;">`
                        : ''}
                    ${spritePath
                        ? `<img src="${spritePath}" style="width: 80px; height: 80px; object-fit: contain; image-rendering: pixelated; background: #000; border: 1px solid #00ffff; padding: 5px;">`
                        : '<div style="width: 80px; height: 80px; background: #333; border: 1px solid #666; margin: 0 auto;"></div>'}
                </div>
                <div style="color: #ffff00; font-weight: bold; margin-bottom: 5px;">${char.name || char.id}</div>
                <div style="color: #888; font-size: 11px;">
                    ${char.assets?.frames?.down?.count || 8} frames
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
