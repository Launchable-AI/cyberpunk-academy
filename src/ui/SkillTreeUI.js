/**
 * SkillTreeUI - Visual skill tree with glowing nodes and connections
 * Cyberpunk-styled interactive display
 */

import { skillTree } from '../systems/SkillTree.js';

export class SkillTreeUI {
    constructor() {
        this.canvas = null;
        this.ctx = null;
        this.modal = null;
        this.animationFrame = null;
        this.time = 0;
        this.hoveredNode = null;
        this.selectedNode = null;

        // Node layout (positions in canvas space)
        this.nodeLayout = this.createNodeLayout();
    }

    /**
     * Create node positions for skill tree layout
     * Organizes commands into a visual tree structure
     */
    createNodeLayout() {
        const layout = {
            // Navigation - Top left branch
            navigation: {
                x: 200, y: 150,
                children: [
                    { command: 'ls', x: 150, y: 250 },
                    { command: 'cd', x: 250, y: 250 },
                    { command: 'pwd', x: 200, y: 320 }
                ]
            },

            // File Operations - Top center branch
            file_operations: {
                x: 450, y: 150,
                children: [
                    { command: 'cat', x: 350, y: 250 },
                    { command: 'mkdir', x: 450, y: 250 },
                    { command: 'touch', x: 550, y: 250 },
                    { command: 'rm', x: 350, y: 350 },
                    { command: 'cp', x: 450, y: 350 },
                    { command: 'mv', x: 550, y: 350 }
                ]
            },

            // Text Processing - Top right branch
            text_processing: {
                x: 700, y: 150,
                children: [
                    { command: 'grep', x: 650, y: 250 },
                    { command: 'head', x: 750, y: 250 },
                    { command: 'tail', x: 850, y: 250 },
                    { command: 'wc', x: 700, y: 350 },
                    { command: 'sort', x: 800, y: 350 }
                ]
            },

            // System - Bottom left branch
            system: {
                x: 200, y: 450,
                children: [
                    { command: 'echo', x: 150, y: 550 },
                    { command: 'whoami', x: 250, y: 550 },
                    { command: 'clear', x: 150, y: 620 },
                    { command: 'ps', x: 250, y: 620 },
                    { command: 'exit', x: 200, y: 690 }
                ]
            },

            // Permissions - Bottom center
            permissions: {
                x: 450, y: 450,
                children: [
                    { command: 'chmod', x: 450, y: 550 }
                ]
            },

            // Scripting - Bottom right
            scripting: {
                x: 700, y: 450,
                children: [
                    { command: 'bash', x: 700, y: 550 }
                ]
            }
        };

        return layout;
    }

    /**
     * Show the skill tree modal
     */
    show() {
        this.createModal();
        this.startAnimation();
    }

    /**
     * Create and show the modal
     */
    createModal() {
        // Create modal overlay
        this.modal = document.createElement('div');
        this.modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100vw;
            height: 100vh;
            background: rgba(0, 0, 0, 0.98);
            z-index: 15000;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            animation: fadeIn 0.3s ease-out;
        `;

        // Header
        const header = document.createElement('div');
        header.style.cssText = `
            color: #00ffff;
            font-size: 32px;
            font-weight: bold;
            font-family: 'Courier New', monospace;
            text-shadow: 0 0 20px #00ffff;
            margin-bottom: 20px;
            text-align: center;
        `;

        const stats = skillTree.getStats();
        header.innerHTML = `
            <div>🌐 SKILL TREE</div>
            <div style="font-size: 14px; color: #00ff00; margin-top: 10px; text-shadow: 0 0 10px #00ff00;">
                ${stats.unlockedCount}/${stats.totalCommands} Commands • ${stats.totalXP} XP
            </div>
        `;

        // Canvas container
        const canvasContainer = document.createElement('div');
        canvasContainer.style.cssText = `
            border: 3px solid #00ffff;
            box-shadow: 0 0 40px rgba(0, 255, 255, 0.6), inset 0 0 30px rgba(0, 255, 255, 0.1);
            border-radius: 10px;
            overflow: hidden;
        `;

        // Canvas for drawing
        this.canvas = document.createElement('canvas');
        this.canvas.width = 1000;
        this.canvas.height = 750;
        this.canvas.style.cssText = `
            display: block;
            background: linear-gradient(135deg, #0a0a1a 0%, #0f0f2e 50%, #0a0a1a 100%);
        `;

        this.ctx = this.canvas.getContext('2d');

        // Mouse interaction
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('click', (e) => this.handleClick(e));

        // Close button
        const closeBtn = document.createElement('button');
        closeBtn.textContent = 'CLOSE';
        closeBtn.style.cssText = `
            margin-top: 20px;
            background: #ff0000;
            color: #fff;
            border: none;
            padding: 12px 30px;
            font-family: 'Courier New', monospace;
            font-weight: bold;
            font-size: 14px;
            cursor: pointer;
            border-radius: 5px;
            box-shadow: 0 0 20px rgba(255, 0, 0, 0.5);
            transition: all 0.3s;
        `;
        closeBtn.onmouseover = () => {
            closeBtn.style.background = '#ff3333';
            closeBtn.style.boxShadow = '0 0 30px rgba(255, 0, 0, 0.8)';
        };
        closeBtn.onmouseout = () => {
            closeBtn.style.background = '#ff0000';
            closeBtn.style.boxShadow = '0 0 20px rgba(255, 0, 0, 0.5)';
        };
        closeBtn.onclick = () => this.close();

        // Detail panel (shows when node is clicked)
        this.detailPanel = document.createElement('div');
        this.detailPanel.style.cssText = `
            position: absolute;
            right: 50px;
            top: 50%;
            transform: translateY(-50%);
            width: 300px;
            background: rgba(10, 10, 26, 0.95);
            border: 2px solid #ff00ff;
            border-radius: 8px;
            padding: 20px;
            box-shadow: 0 0 30px rgba(255, 0, 255, 0.6);
            display: none;
        `;

        // Assemble
        canvasContainer.appendChild(this.canvas);
        this.modal.appendChild(header);
        this.modal.appendChild(canvasContainer);
        this.modal.appendChild(closeBtn);
        this.modal.appendChild(this.detailPanel);

        document.body.appendChild(this.modal);

        // Keyboard handler
        this.keyHandler = (e) => {
            if (e.key === 'Escape') {
                this.close();
            }
        };
        document.addEventListener('keydown', this.keyHandler);
    }

    /**
     * Handle mouse movement for hover effects
     */
    handleMouseMove(e) {
        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        // Check if hovering over any node
        let foundHover = null;

        Object.entries(this.nodeLayout).forEach(([category, data]) => {
            // Check category node
            if (this.isPointInNode(mouseX, mouseY, data.x, data.y, 40)) {
                foundHover = { type: 'category', category, data };
            }

            // Check command nodes
            data.children.forEach(child => {
                if (this.isPointInNode(mouseX, mouseY, child.x, child.y, 30)) {
                    foundHover = { type: 'command', command: child.command, data: child };
                }
            });
        });

        this.hoveredNode = foundHover;
        this.canvas.style.cursor = foundHover ? 'pointer' : 'default';
    }

    /**
     * Handle click on nodes
     */
    handleClick(e) {
        if (!this.hoveredNode) {
            this.selectedNode = null;
            this.detailPanel.style.display = 'none';
            return;
        }

        if (this.hoveredNode.type === 'command') {
            this.showCommandDetail(this.hoveredNode.command);
        }
    }

    /**
     * Show detailed info for a command
     */
    showCommandDetail(commandName) {
        const commandDef = skillTree.commandDefinitions[commandName];
        if (!commandDef) return;

        const isUnlocked = skillTree.isUnlocked(commandName);
        const usageCount = skillTree.skills.commandUsageCount[commandName] || 0;

        if (!isUnlocked) {
            // Locked - show mysterious panel
            this.detailPanel.innerHTML = `
                <div style="color: #ff0000; font-size: 14px; font-weight: bold; margin-bottom: 10px;">
                    🔒 LOCKED
                </div>
                <div style="color: #666; font-size: 24px; margin-bottom: 15px;">
                    ❓ ??? ???
                </div>
                <div style="color: #666; font-size: 12px; line-height: 1.6; margin-bottom: 15px;">
                    This skill is locked. Use the command in a terminal to unlock and reveal its secrets.
                </div>
                <div style="padding: 15px; background: rgba(255, 0, 0, 0.1); border: 1px solid #ff0000; border-radius: 5px; text-align: center;">
                    <div style="color: #ff0000; font-size: 11px; margin-bottom: 8px;">CLASSIFIED INFORMATION</div>
                    <div style="color: #666; font-size: 10px;">Access denied until command is executed</div>
                </div>
            `;
        } else {
            // Unlocked - show full details
            this.detailPanel.innerHTML = `
                <div style="color: #00ff00; font-size: 14px; font-weight: bold; margin-bottom: 10px;">
                    ✓ UNLOCKED
                </div>
                <div style="color: #00ffff; font-size: 24px; margin-bottom: 15px;">
                    ${commandDef.icon} ${commandDef.displayName}
                </div>
                <div style="color: #aaa; font-size: 12px; line-height: 1.6; margin-bottom: 15px;">
                    ${commandDef.description}
                </div>
                <div style="background: rgba(0, 255, 255, 0.1); padding: 10px; border-radius: 5px; margin-bottom: 15px;">
                    <div style="color: #00ffff; font-size: 10px; margin-bottom: 5px;">USAGE:</div>
                    <div style="color: #00ff00; font-family: 'Courier New', monospace; font-size: 11px;">
                        ${commandDef.usage}
                    </div>
                </div>
                <div style="margin-bottom: 15px;">
                    <div style="color: #ff00ff; font-size: 10px; margin-bottom: 5px;">EXAMPLES:</div>
                    ${commandDef.examples.map(ex => `
                        <div style="color: #ffff00; font-family: 'Courier New', monospace; font-size: 10px; margin: 3px 0;">
                            $ ${ex}
                        </div>
                    `).join('')}
                </div>
                <div style="padding: 10px; background: rgba(0, 255, 0, 0.1); border: 1px solid #00ff00; border-radius: 5px;">
                    <div style="color: #00ff00; font-size: 11px;">Used ${usageCount} times</div>
                    <div style="color: #00ff00; font-size: 11px; margin-top: 3px;">XP Earned: ${commandDef.xpValue}</div>
                </div>
            `;
        }

        this.detailPanel.style.display = 'block';
    }

    /**
     * Check if point is inside node circle
     */
    isPointInNode(px, py, nx, ny, radius) {
        const dx = px - nx;
        const dy = py - ny;
        return Math.sqrt(dx * dx + dy * dy) <= radius;
    }

    /**
     * Start animation loop
     */
    startAnimation() {
        const animate = () => {
            this.time += 0.016; // ~60fps
            this.render();
            this.animationFrame = requestAnimationFrame(animate);
        };
        animate();
    }

    /**
     * Render the skill tree
     */
    render() {
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;

        // Clear with gradient background
        ctx.clearRect(0, 0, w, h);

        // Draw grid pattern
        this.drawGrid();

        // Draw connections first (under nodes)
        this.drawConnections();

        // Draw category nodes
        Object.entries(this.nodeLayout).forEach(([category, data]) => {
            this.drawCategoryNode(category, data);

            // Draw command nodes
            data.children.forEach(child => {
                this.drawCommandNode(child);
            });
        });

        // Draw hover tooltip
        if (this.hoveredNode) {
            this.drawTooltip();
        }
    }

    /**
     * Draw cyberpunk grid background
     */
    drawGrid() {
        const ctx = this.ctx;

        ctx.strokeStyle = 'rgba(0, 255, 255, 0.1)';
        ctx.lineWidth = 1;

        // Vertical lines
        for (let x = 0; x < this.canvas.width; x += 50) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, this.canvas.height);
            ctx.stroke();
        }

        // Horizontal lines
        for (let y = 0; y < this.canvas.height; y += 50) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(this.canvas.width, y);
            ctx.stroke();
        }
    }

    /**
     * Draw connections between category nodes and command nodes
     */
    drawConnections() {
        const ctx = this.ctx;

        Object.entries(this.nodeLayout).forEach(([category, data]) => {
            data.children.forEach(child => {
                const commandDef = skillTree.commandDefinitions[child.command];
                if (!commandDef) return;

                const isUnlocked = skillTree.isUnlocked(child.command);

                // Connection line
                ctx.save();
                ctx.strokeStyle = isUnlocked ?
                    `rgba(0, 255, 0, ${0.4 + Math.sin(this.time * 2) * 0.2})` :
                    'rgba(100, 100, 100, 0.3)';
                ctx.lineWidth = isUnlocked ? 3 : 1;

                if (isUnlocked) {
                    // Animated glow for unlocked
                    ctx.shadowBlur = 10 + Math.sin(this.time * 3) * 5;
                    ctx.shadowColor = '#00ff00';
                }

                ctx.beginPath();
                ctx.moveTo(data.x, data.y);
                ctx.lineTo(child.x, child.y);
                ctx.stroke();

                // Draw flowing particles on unlocked connections
                if (isUnlocked) {
                    this.drawFlowingParticle(data.x, data.y, child.x, child.y);
                }

                ctx.restore();
            });
        });
    }

    /**
     * Draw flowing particle along connection
     */
    drawFlowingParticle(x1, y1, x2, y2) {
        const ctx = this.ctx;
        const progress = (this.time % 2) / 2; // 0 to 1
        const px = x1 + (x2 - x1) * progress;
        const py = y1 + (y2 - y1) * progress;

        ctx.fillStyle = '#00ff00';
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#00ff00';
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
    }

    /**
     * Draw category node (larger, represents a category)
     */
    drawCategoryNode(category, data) {
        const ctx = this.ctx;
        const xp = skillTree.getCategoryXP(category);
        const unlocked = skillTree.getUnlockedByCategory(category);
        const total = skillTree.getCommandsByCategory(category);
        const progress = total.length > 0 ? unlocked.length / total.length : 0;

        const radius = 40;
        const isHovered = this.hoveredNode?.category === category;

        // Outer glow
        ctx.save();
        ctx.shadowBlur = isHovered ? 30 : 15 + Math.sin(this.time * 2 + data.x) * 5;
        ctx.shadowColor = progress > 0 ? '#00ff00' : '#00ffff';

        // Circle
        ctx.fillStyle = progress > 0 ?
            `rgba(0, 255, 0, ${0.2 + Math.sin(this.time + data.x) * 0.1})` :
            'rgba(0, 100, 100, 0.3)';
        ctx.strokeStyle = progress > 0 ? '#00ff00' : '#00ffff';
        ctx.lineWidth = isHovered ? 4 : 2;

        ctx.beginPath();
        ctx.arc(data.x, data.y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Progress ring
        if (progress > 0) {
            ctx.strokeStyle = '#00ff00';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(data.x, data.y, radius + 5, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * progress));
            ctx.stroke();
        }

        ctx.restore();

        // Category icon/name
        ctx.fillStyle = '#00ffff';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const categoryNames = {
            navigation: '🧭',
            file_operations: '📁',
            text_processing: '📝',
            permissions: '🔐',
            system: '⚙️',
            scripting: '📜'
        };
        ctx.fillText(categoryNames[category] || '?', data.x, data.y - 10);

        // XP text
        ctx.font = 'bold 10px monospace';
        ctx.fillStyle = '#00ff00';
        ctx.fillText(`${xp} XP`, data.x, data.y + 10);
    }

    /**
     * Draw command node (smaller, represents a specific command)
     */
    drawCommandNode(nodeData) {
        const ctx = this.ctx;
        const commandDef = skillTree.commandDefinitions[nodeData.command];
        if (!commandDef) return;

        const isUnlocked = skillTree.isUnlocked(nodeData.command);
        const isHovered = this.hoveredNode?.command === nodeData.command;
        const radius = 30;

        // Outer glow
        ctx.save();
        if (isUnlocked) {
            ctx.shadowBlur = isHovered ? 25 : 12 + Math.sin(this.time * 3 + nodeData.x) * 4;
            ctx.shadowColor = '#00ff00';
        }

        // Circle
        ctx.fillStyle = isUnlocked ?
            `rgba(0, 255, 0, ${0.3 + Math.sin(this.time * 2 + nodeData.x) * 0.15})` :
            'rgba(50, 50, 50, 0.5)';
        ctx.strokeStyle = isUnlocked ? '#00ff00' : '#666666';
        ctx.lineWidth = isHovered ? 3 : 2;

        ctx.beginPath();
        ctx.arc(nodeData.x, nodeData.y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Inner ring animation for unlocked
        if (isUnlocked) {
            const pulseRadius = radius - 8 + Math.sin(this.time * 4 + nodeData.x) * 3;
            ctx.strokeStyle = 'rgba(0, 255, 0, 0.5)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(nodeData.x, nodeData.y, pulseRadius, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.restore();

        // Command icon
        ctx.font = '20px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isUnlocked ? '#00ff00' : '#666666';
        ctx.fillText(commandDef.icon, nodeData.x, nodeData.y - 5);

        // Command name (hidden if locked)
        ctx.font = 'bold 10px monospace';
        ctx.fillStyle = isUnlocked ? '#00ffff' : '#555555';
        ctx.fillText(isUnlocked ? commandDef.name : '???', nodeData.x, nodeData.y + 15);
    }

    /**
     * Draw tooltip on hover
     */
    drawTooltip() {
        if (!this.hoveredNode) return;

        const ctx = this.ctx;
        const mouseX = this.hoveredNode.data.x || this.hoveredNode.data.x;
        const mouseY = this.hoveredNode.data.y || this.hoveredNode.data.y;

        if (this.hoveredNode.type === 'command') {
            const commandDef = skillTree.commandDefinitions[this.hoveredNode.command];
            const isUnlocked = skillTree.isUnlocked(this.hoveredNode.command);

            // Tooltip background
            const tooltipX = mouseX + 40;
            const tooltipY = mouseY - 30;
            const tooltipW = 200;
            const tooltipH = isUnlocked ? 80 : 50;

            ctx.fillStyle = 'rgba(10, 10, 26, 0.95)';
            ctx.strokeStyle = isUnlocked ? '#00ff00' : '#666666';
            ctx.lineWidth = 2;
            ctx.fillRect(tooltipX, tooltipY, tooltipW, tooltipH);
            ctx.strokeRect(tooltipX, tooltipY, tooltipW, tooltipH);

            if (isUnlocked) {
                // Show full info
                ctx.fillStyle = '#00ffff';
                ctx.font = 'bold 12px monospace';
                ctx.textAlign = 'left';
                ctx.fillText(commandDef.displayName, tooltipX + 10, tooltipY + 20);

                ctx.fillStyle = '#aaa';
                ctx.font = '10px monospace';
                this.wrapText(ctx, commandDef.description, tooltipX + 10, tooltipY + 40, tooltipW - 20, 12);
            } else {
                // Show mysterious locked message
                ctx.fillStyle = '#666666';
                ctx.font = 'bold 12px monospace';
                ctx.textAlign = 'left';
                ctx.fillText('??? LOCKED ???', tooltipX + 10, tooltipY + 20);

                ctx.fillStyle = '#888';
                ctx.font = '10px monospace';
                ctx.fillText('Use this command in a', tooltipX + 10, tooltipY + 40);
                ctx.fillText('terminal to unlock', tooltipX + 10, tooltipY + 52);
            }
        }
    }

    /**
     * Wrap text to fit width
     */
    wrapText(ctx, text, x, y, maxWidth, lineHeight) {
        const words = text.split(' ');
        let line = '';
        let yOffset = 0;

        words.forEach(word => {
            const testLine = line + word + ' ';
            const metrics = ctx.measureText(testLine);

            if (metrics.width > maxWidth && line) {
                ctx.fillText(line, x, y + yOffset);
                line = word + ' ';
                yOffset += lineHeight;
            } else {
                line = testLine;
            }
        });

        ctx.fillText(line, x, y + yOffset);
    }

    /**
     * Close the modal
     */
    close() {
        if (this.animationFrame) {
            cancelAnimationFrame(this.animationFrame);
        }

        if (this.keyHandler) {
            document.removeEventListener('keydown', this.keyHandler);
        }

        if (this.modal && this.modal.parentNode) {
            this.modal.remove();
        }

        this.modal = null;
        this.canvas = null;
        this.ctx = null;
    }
}

// Export singleton for global access
export const skillTreeUI = new SkillTreeUI();
