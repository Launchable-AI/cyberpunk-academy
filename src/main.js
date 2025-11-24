import Phaser from 'phaser';
import GameScene from './scenes/GameScene.js';

const config = {
    type: Phaser.AUTO,
    scale: {
        mode: Phaser.Scale.RESIZE,
        parent: 'game-container',
        width: '100%',
        height: '100%',
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    pixelArt: true,
    backgroundColor: '#000000',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },
            debug: false
        }
    },
    scene: [GameScene]
};

const game = new Phaser.Game(config);

// Wire up DOM UI
document.addEventListener('DOMContentLoaded', () => {
    const charMenuIcon = document.getElementById('char-menu-icon');
    const debugMenuIcon = document.getElementById('debug-menu-icon');
    const charMenu = document.getElementById('character-menu');
    const closeBtn = charMenu?.querySelector('.menu-close');
    const overlay = charMenu?.querySelector('.menu-overlay');

    // Character menu toggle
    if (charMenuIcon && charMenu) {
        charMenuIcon.addEventListener('click', () => {
            toggleCharacterMenu();
        });

        // Close on X button or overlay click
        closeBtn?.addEventListener('click', () => {
            charMenu.style.display = 'none';
        });

        overlay?.addEventListener('click', () => {
            charMenu.style.display = 'none';
        });
    }

    // Debug menu toggle (still using Phaser)
    if (debugMenuIcon) {
        debugMenuIcon.addEventListener('click', () => {
            const scene = game.scene.getScene('GameScene');
            if (scene && scene.debugPanel) {
                scene.debugPanel.toggle();
            }
        });
    }

    // Tab switching
    const tabs = charMenu?.querySelectorAll('.menu-tab');
    tabs?.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabId = tab.dataset.tab;
            switchTab(tabId);
        });
    });

    function toggleCharacterMenu() {
        const isVisible = charMenu.style.display !== 'none';
        if (isVisible) {
            charMenu.style.display = 'none';
        } else {
            charMenu.style.display = 'flex';
            refreshMenuContent();
        }
    }

    function switchTab(tabId) {
        // Update tab buttons
        tabs?.forEach(t => t.classList.toggle('active', t.dataset.tab === tabId));

        // Update tab content
        const contents = charMenu?.querySelectorAll('.tab-content');
        contents?.forEach(content => {
            content.classList.toggle('active', content.id === `tab-${tabId}`);
        });

        refreshMenuContent(tabId);
    }

    function refreshMenuContent(tabId = 'chats') {
        const scene = game.scene.getScene('GameScene');
        if (!scene) return;

        if (tabId === 'chats') {
            renderChatLog(scene);
        } else if (tabId === 'skills') {
            renderSkills(scene);
        } else if (tabId === 'inventory') {
            renderInventory(scene);
        }
    }

    function renderChatLog(scene) {
        const container = document.getElementById('tab-chats');
        if (!container) return;

        const conversationManager = scene.conversationManager;
        if (!conversationManager?.conversationHistory) {
            container.innerHTML = '<p style="color: #888;">No conversations yet. Talk to NPCs!</p>';
            return;
        }

        // Get ALL conversation keys from the Map
        const conversations = conversationManager.conversationHistory.conversations;

        console.log('📚 Rendering chat log...');
        console.log('   Conversations:', conversations);
        console.log('   Size:', conversations?.size);

        if (!conversations || conversations.size === 0) {
            container.innerHTML = '<p style="color: #888;">No conversations yet. Talk to NPCs!</p>';
            return;
        }

        let html = '';

        // Iterate through all conversations
        conversations.forEach((history, npcKey) => {
            if (!history || history.length === 0) return;

            // Get character data from spawned characters (try multiple ID fields)
            const npcSprite = scene.sceneLoader?.spawnedCharacters?.find(c =>
                c.npcId === npcKey || c.characterId === npcKey || c.npcType === npcKey
            );
            let npcName = npcSprite?.npcName || npcSprite?.characterName || npcKey;

            // Clean up character ID if it's still showing the raw ID
            if (npcName.startsWith('char_')) {
                npcName = 'NPC'; // Fallback display name
            }

            // Get portrait - check multiple sources
            let portraitUrl = null;

            // Try character data portrait first
            if (npcSprite?.characterData?.portrait) {
                portraitUrl = npcSprite.characterData.portrait;
            }
            // Try direct portrait path from assets/characters
            else if (npcKey.startsWith('char_')) {
                portraitUrl = `/assets/characters/${npcKey}/portrait.png`;
            }

            console.log('📸 Chat entry - ID:', npcKey, 'Name:', npcName, 'Portrait:', portraitUrl, 'Sprite:', npcSprite);

            html += `
                <div style="margin-bottom: 15px; padding: 12px; background: rgba(26, 26, 46, 0.6); border: 2px solid #00ffff; border-radius: 4px; transition: all 0.2s;">
                    <div style="display: flex; align-items: center; margin-bottom: 10px; padding-bottom: 8px; border-bottom: 1px solid rgba(0, 255, 255, 0.3);">
                        <div style="width: 40px; height: 40px; background: rgba(0, 255, 255, 0.2); border: 2px solid #00ffff; border-radius: 4px; overflow: hidden; margin-right: 10px; flex-shrink: 0; cursor: pointer;"
                             onclick="showChatHistoryModal('${npcKey}', '${npcName.replace(/'/g, "\\'")}', '${portraitUrl || ''}')">
                            ${portraitUrl ? `<img src="${portraitUrl}" style="width: 100%; height: 100%; object-fit: cover;">` : '<div style="display: flex; align-items: center; justify-content: center; height: 100%; font-size: 24px;">👤</div>'}
                        </div>
                        <div style="flex: 1; cursor: pointer;"
                             onclick="showChatHistoryModal('${npcKey}', '${npcName.replace(/'/g, "\\'")}', '${portraitUrl || ''}')">
                            <div style="color: #00ffff; font-weight: bold; font-size: 13px;">${npcName}</div>
                            <div style="color: #888; font-size: 10px;">${history.length} messages</div>
                        </div>
                        <div style="color: #ff4444; font-size: 12px; padding: 5px 8px; cursor: pointer; margin-right: 10px; border: 1px solid #ff4444; border-radius: 3px; transition: all 0.2s;"
                             onclick="event.stopPropagation(); deleteChatHistory('${npcKey}', '${npcName.replace(/'/g, "\\'")}')"
                             onmouseover="this.style.background='#ff4444'; this.style.color='#fff';"
                             onmouseout="this.style.background='transparent'; this.style.color='#ff4444';">
                            🗑️
                        </div>
                        <div style="color: #00ffff; font-size: 18px; cursor: pointer;"
                             onclick="showChatHistoryModal('${npcKey}', '${npcName.replace(/'/g, "\\'")}', '${portraitUrl || ''}')">▶</div>
                    </div>
            `;

            // Show preview of last message
            const lastTurn = history[history.length - 1];
            if (lastTurn) {
                const preview = lastTurn.npc.substring(0, 80) + (lastTurn.npc.length > 80 ? '...' : '');
                html += `
                    <div style="color: #888; font-size: 10px; font-style: italic;">
                        "${preview}"
                    </div>
                `;
            }

            html += '</div>';
        });

        if (html === '') {
            html = '<p style="color: #888;">No conversations yet. Talk to NPCs!</p>';
        }

        container.innerHTML = html;
    }

    async function renderSkills(scene) {
        const container = document.getElementById('tab-skills');
        if (!container) return;

        // Import skill tree
        const { skillTree } = await import('./systems/SkillTree.js');
        const stats = skillTree.getStats();

        let html = `
            <div style="color: #ff00ff; font-weight: bold; font-size: 16px; margin-bottom: 15px; text-shadow: 0 0 10px #ff00ff;">
                TERMINAL SKILLS
            </div>
            <button onclick="openVisualSkillTree()" style="width: 100%; margin-bottom: 20px; padding: 15px; background: linear-gradient(135deg, #00ffff 0%, #00ff00 100%); color: #000; border: none; font-family: 'Courier New', monospace; font-weight: bold; font-size: 14px; cursor: pointer; border-radius: 5px; box-shadow: 0 0 20px rgba(0, 255, 255, 0.6); transition: all 0.3s;"
                    onmouseover="this.style.transform='scale(1.05)'; this.style.boxShadow='0 0 30px rgba(0, 255, 0, 0.8)';"
                    onmouseout="this.style.transform='scale(1)'; this.style.boxShadow='0 0 20px rgba(0, 255, 255, 0.6)';">
                🌐 VIEW SKILL TREE
            </button>
            <div style="margin-bottom: 20px; padding: 10px; background: rgba(0, 255, 255, 0.1); border: 1px solid #00ffff; border-radius: 5px;">
                <div style="color: #00ffff; font-size: 12px;">Commands Learned: ${stats.unlockedCount}/${stats.totalCommands}</div>
                <div style="color: #00ff00; font-size: 12px; margin-top: 3px;">Total XP: ${stats.totalXP}</div>
                <div style="width: 100%; height: 12px; background: rgba(0, 0, 0, 0.5); border: 1px solid #00ffff; border-radius: 2px; overflow: hidden; margin-top: 8px;">
                    <div style="width: ${stats.progressPercent}%; height: 100%; background: linear-gradient(90deg, #00ffff, #00ff00); box-shadow: 0 0 10px rgba(0, 255, 255, 0.5);"></div>
                </div>
            </div>
        `;

        // Categories
        const categories = [
            { id: 'navigation', name: 'Navigation', icon: '🧭' },
            { id: 'file_operations', name: 'File Operations', icon: '📁' },
            { id: 'text_processing', name: 'Text Processing', icon: '📝' },
            { id: 'permissions', name: 'Permissions', icon: '🔐' },
            { id: 'system', name: 'System', icon: '⚙️' },
            { id: 'scripting', name: 'Scripting', icon: '📜' }
        ];

        categories.forEach(cat => {
            const unlocked = skillTree.getUnlockedByCategory(cat.id);
            const total = skillTree.getCommandsByCategory(cat.id);
            const xp = stats.categories[cat.id];

            html += `
                <div style="margin-bottom: 20px; background: rgba(26, 26, 46, 0.6); border: 1px solid #00ffff; border-radius: 5px; padding: 12px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                        <div style="color: #00ffff; font-weight: bold; font-size: 13px;">${cat.icon} ${cat.name}</div>
                        <div style="color: #00ff00; font-size: 11px;">${xp} XP</div>
                    </div>
                    <div style="color: #888; font-size: 11px; margin-bottom: 8px;">${unlocked.length}/${total.length} commands</div>
            `;

            // Show unlocked commands
            if (unlocked.length > 0) {
                unlocked.forEach(cmd => {
                    const usageCount = skillTree.skills.commandUsageCount[cmd.name] || 0;
                    html += `
                        <div style="margin: 5px 0; padding: 8px; background: rgba(0, 255, 0, 0.1); border-left: 3px solid #00ff00; cursor: pointer;"
                             onclick="showCommandDetails('${cmd.name}')"
                             onmouseover="this.style.background='rgba(0, 255, 0, 0.2)'"
                             onmouseout="this.style.background='rgba(0, 255, 0, 0.1)'">
                            <div style="color: #00ff00; font-weight: bold; font-size: 12px;">${cmd.icon} ${cmd.displayName}</div>
                            <div style="color: #aaa; font-size: 10px; margin-top: 2px;">${cmd.description}</div>
                            <div style="color: #666; font-size: 9px; margin-top: 3px;">Used ${usageCount} times</div>
                        </div>
                    `;
                });
            }

            html += '</div>';
        });

        container.innerHTML = html;
    }

    function renderInventory(scene) {
        const container = document.getElementById('tab-inventory');
        if (!container) return;

        const items = [
            { id: 'keycard', name: 'Security Keycard', icon: '🔑', quantity: 1 },
            { id: 'credits', name: 'Credits', icon: '💰', quantity: 500 },
            { id: 'medkit', name: 'Med Kit', icon: '💊', quantity: 3 }
        ];

        let html = '<div style="color: #ffff00; font-weight: bold; font-size: 16px; margin-bottom: 15px;">INVENTORY</div>';
        html += '<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); gap: 10px;">';

        items.forEach(item => {
            html += `
                <div style="background: rgba(26, 26, 46, 0.8); border: 2px solid #00ffff; padding: 10px; text-align: center; cursor: pointer; transition: all 0.2s;"
                     onmouseover="this.style.background='rgba(42, 42, 62, 0.9)'; this.style.borderColor='#00ff00';"
                     onmouseout="this.style.background='rgba(26, 26, 46, 0.8)'; this.style.borderColor='#00ffff';">
                    <div style="font-size: 32px; margin-bottom: 5px;">${item.icon}</div>
                    <div style="font-size: 9px; color: #fff; margin-bottom: 3px;">${item.name}</div>
                    ${item.quantity > 1 ? `<div style="font-size: 10px; color: #00ff00; font-weight: bold;">×${item.quantity}</div>` : ''}
                </div>
            `;
        });

        html += '</div>';
        container.innerHTML = html;
    }

    // Make functions globally accessible for the game to call
    window.toggleCharacterMenu = toggleCharacterMenu;
    window.refreshMenuContent = refreshMenuContent;

    // Chat History Modal Functions
    window.showChatHistoryModal = function(npcKey, npcName, portraitUrl) {
        const scene = game.scene.getScene('GameScene');
        if (!scene?.conversationManager?.conversationHistory) return;

        const history = scene.conversationManager.conversationHistory.getHistory(npcKey);
        if (!history || history.length === 0) return;

        // Set header info
        document.getElementById('chat-modal-name').textContent = npcName;
        document.getElementById('chat-modal-stats').textContent = `${history.length} messages • ${new Date(history[0].timestamp).toLocaleDateString()}`;

        // Set portrait
        const portraitDiv = document.getElementById('chat-modal-portrait');
        if (portraitUrl) {
            portraitDiv.innerHTML = `<img src="${portraitUrl}" style="width: 100%; height: 100%; object-fit: cover;">`;
        } else {
            portraitDiv.innerHTML = '<div style="display: flex; align-items: center; justify-content: center; height: 100%; font-size: 28px;">👤</div>';
        }

        // Render chat messages
        const container = document.getElementById('chat-messages-container');
        let html = '';

        history.forEach((turn, index) => {
            // Player message
            html += `
                <div style="margin-bottom: 20px; display: flex; justify-content: flex-end;">
                    <div style="max-width: 70%; background: linear-gradient(135deg, rgba(0, 255, 255, 0.2) 0%, rgba(0, 255, 255, 0.1) 100%); border: 2px solid #00ffff; border-radius: 8px; padding: 12px; box-shadow: 0 0 15px rgba(0, 255, 255, 0.3);">
                        <div style="color: #00ffff; font-size: 10px; font-weight: bold; margin-bottom: 5px; text-transform: uppercase;">YOU</div>
                        <div style="color: #ffffff; font-size: 13px; line-height: 1.5; font-family: 'Courier New', monospace;">${escapeHtml(turn.player)}</div>
                        <div style="color: #666; font-size: 9px; margin-top: 5px; text-align: right;">${new Date(turn.timestamp).toLocaleTimeString()}</div>
                    </div>
                </div>
            `;

            // NPC message
            html += `
                <div style="margin-bottom: 20px; display: flex; justify-content: flex-start; gap: 10px;">
                    <div style="width: 40px; height: 40px; border: 2px solid #ff00ff; border-radius: 5px; overflow: hidden; background: rgba(255, 0, 255, 0.1); flex-shrink: 0;">
                        ${portraitUrl ? `<img src="${portraitUrl}" style="width: 100%; height: 100%; object-fit: cover;">` : '<div style="display: flex; align-items: center; justify-content: center; height: 100%; font-size: 24px;">👤</div>'}
                    </div>
                    <div style="max-width: 65%; background: linear-gradient(135deg, rgba(255, 0, 255, 0.2) 0%, rgba(255, 0, 255, 0.1) 100%); border: 2px solid #ff00ff; border-radius: 8px; padding: 12px; box-shadow: 0 0 15px rgba(255, 0, 255, 0.3);">
                        <div style="color: #ff00ff; font-size: 10px; font-weight: bold; margin-bottom: 5px; text-transform: uppercase;">${npcName}</div>
                        <div style="color: #ffffff; font-size: 13px; line-height: 1.5; font-family: 'Courier New', monospace; white-space: pre-wrap;">${escapeHtml(turn.npc)}</div>
                        <div style="color: #666; font-size: 9px; margin-top: 5px;">${new Date(turn.timestamp).toLocaleTimeString()}</div>
                    </div>
                </div>
            `;
        });

        container.innerHTML = html;

        // Scroll to bottom
        setTimeout(() => {
            container.scrollTop = container.scrollHeight;
        }, 100);

        // Show modal
        document.getElementById('chat-history-modal').style.display = 'flex';
    };

    window.closeChatHistoryModal = function() {
        document.getElementById('chat-history-modal').style.display = 'none';
    };

    window.deleteChatHistory = function(npcKey, npcName) {
        const confirmed = window.confirm(`Delete all chat history with ${npcName}?\n\nThis cannot be undone.`);
        if (!confirmed) return;

        const scene = game.scene.getScene('GameScene');
        if (!scene?.conversationManager?.conversationHistory) return;

        scene.conversationManager.conversationHistory.clearHistory(npcKey);

        // Refresh the chat list
        renderChatLog(scene);

        console.log(`🗑️ Deleted chat history with ${npcName}`);
    };

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Visual Skill Tree
    window.openVisualSkillTree = async function() {
        const { skillTreeUI } = await import('./ui/SkillTreeUI.js');
        skillTreeUI.show();
    };

    window.showCommandDetails = async function(commandName) {
        const { skillTree } = await import('./systems/SkillTree.js');
        const commandDef = skillTree.commandDefinitions[commandName];
        if (!commandDef) return;

        alert(`${commandDef.icon} ${commandDef.displayName}\n\n${commandDef.description}\n\nUsage: ${commandDef.usage}\n\nExamples:\n${commandDef.examples.join('\n')}`);
    };
});
