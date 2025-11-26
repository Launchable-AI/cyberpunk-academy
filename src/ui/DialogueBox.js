/**
 * DialogueBox - JRPG-style dialogue system with typewriter effect
 */
export default class DialogueBox {
  constructor(scene) {
    this.scene = scene;
    this.container = null;
    this.textObject = null;
    this.portraitImage = null;
    this.nameText = null;

    this.currentText = "";
    this.targetText = "";
    this.textIndex = 0;
    this.typewriterSpeed = 30;
    this.typewriterTimer = null;
    this.isTyping = false;
    this.isVisible = false;

    // Expand/collapse state (set before creating UI)
    this.isExpanded = true; // Default to expanded
    this.normalHeight = 150;
    this.expandedHeight = 300;

    // Scrolling
    this.scrollOffset = 0;
    this.maxVisibleLines = 12; // Default to expanded (12 lines)
    this.autoScrolling = true; // Auto-scroll during streaming

    // Streaming state - prevents closing during AI response
    this.isStreaming = false;

    // Keyboard controls
    this.cursors = null;

    // Callbacks
    this.onComplete = null;

    this.create();
  }

  create() {
    // Size will be calculated dynamically based on camera
    console.log("Creating dialogue box");

    // Elements will be positioned dynamically in show()
    const boxX = 0;
    const boxY = 0;

    // Background box - size will be set dynamically
    this.bgBox = this.scene.add.rectangle(boxX, boxY, 600, 150, 0x000000, 0.95);
    this.bgBox.setStrokeStyle(4, 0x00ffff);
    this.bgBox.setOrigin(0, 0);
    this.bgBox.setDepth(1001);
    this.bgBox.setVisible(false);
    this.bgBox.setInteractive(); // Make interactive for mouse wheel

    // Mouse wheel scrolling
    this.bgBox.on("wheel", (pointer, deltaX, deltaY) => {
      this.scroll(deltaY > 0 ? 1 : -1);
    });

    // Portrait background
    this.portraitBg = this.scene.add.rectangle(
      boxX + 10,
      boxY + 10,
      110,
      110,
      0x001a1a,
    );
    this.portraitBg.setStrokeStyle(2, 0xff00ff);
    this.portraitBg.setOrigin(0, 0);
    this.portraitBg.setDepth(1002);
    this.portraitBg.setVisible(false);

    // Portrait image
    this.portraitImage = this.scene.add.image(
      boxX + 65,
      boxY + 65,
      "player-walk-south-0",
    );
    this.portraitImage.setDisplaySize(100, 100);
    this.portraitImage.setDepth(1003);
    this.portraitImage.setVisible(false);

    // Name text
    this.nameText = this.scene.add.text(boxX + 140, boxY + 10, "HACKER", {
      font: "bold 18px monospace",
      fill: "#00ffff",
      stroke: "#000000",
      strokeThickness: 4,
    });
    this.nameText.setDepth(1003);
    this.nameText.setVisible(false);

    // Trust display (hearts/bar)
    this.trustContainer = this.scene.add.container(boxX + 400, boxY + 12);
    this.trustContainer.setDepth(1003);
    this.trustContainer.setVisible(false);

    // Trust bar background
    this.trustBarBg = this.scene.add.rectangle(0, 0, 100, 12, 0x000000);
    this.trustBarBg.setStrokeStyle(1, 0x00ffff);
    this.trustBarBg.setOrigin(0, 0);

    // Trust bar fill (green)
    this.trustBarFill = this.scene.add.rectangle(2, 2, 96, 8, 0x00ff00);
    this.trustBarFill.setOrigin(0, 0);

    // Trust text
    this.trustText = this.scene.add.text(50, 6, "50%", {
      font: "bold 10px monospace",
      fill: "#ffffff",
      stroke: "#000000",
      strokeThickness: 2,
    });
    this.trustText.setOrigin(0.5);

    this.trustContainer.add([
      this.trustBarBg,
      this.trustBarFill,
      this.trustText,
    ]);

    // Dialogue text (scrollable)
    this.textObject = this.scene.add.text(boxX + 140, boxY + 40, "", {
      font: "12px monospace",
      fill: "#ffffff",
      wordWrap: { width: 400 },
      lineSpacing: 6, // More spacing to prevent cutoff
    });
    this.textObject.setDepth(1003);
    this.textObject.setVisible(false);

    // Create mask for text area (prevents overflow)
    this.textMaskShape = this.scene.make.graphics({ x: 0, y: 0, add: false });
    this.textMaskShape.fillStyle(0xffffff);
    this.textMaskShape.fillRect(0, 0, 400, 85);
    this.textMask = this.textMaskShape.createGeometryMask();

    // Scroll indicators
    this.scrollUpArrow = this.scene.add.text(0, 0, "▲", {
      font: "bold 16px monospace",
      fill: "#00ffff",
    });
    this.scrollUpArrow.setDepth(1003);
    this.scrollUpArrow.setVisible(false);
    this.scrollUpArrow.setInteractive({ useHandCursor: true });
    this.scrollUpArrow.on("pointerdown", () => this.scroll(-1));

    this.scrollDownArrow = this.scene.add.text(0, 0, "▼", {
      font: "bold 16px monospace",
      fill: "#00ffff",
    });
    this.scrollDownArrow.setDepth(1003);
    this.scrollDownArrow.setVisible(false);
    this.scrollDownArrow.setInteractive({ useHandCursor: true });
    this.scrollDownArrow.on("pointerdown", () => this.scroll(1));

    // Scrollbar indicator (visual feedback)
    this.scrollbarBg = this.scene.add.rectangle(0, 0, 6, 200, 0x000000, 0.8);
    this.scrollbarBg.setStrokeStyle(1, 0x00ffff);
    this.scrollbarBg.setOrigin(0, 0);
    this.scrollbarBg.setDepth(1003);
    this.scrollbarBg.setVisible(false);

    this.scrollbarThumb = this.scene.add.rectangle(0, 0, 4, 30, 0x00ffff, 0.9);
    this.scrollbarThumb.setOrigin(0, 0);
    this.scrollbarThumb.setDepth(1004);
    this.scrollbarThumb.setVisible(false);

    // Cyberpunk loading spinner
    this.loadingSpinner = this.scene.add.graphics();
    this.loadingSpinner.setDepth(2000); // High depth
    this.loadingSpinner.setVisible(false);
    this.loadingAngle = 0;

    this.loadingTimer = null;

    // Close button (cyberpunk styled)
    this.closeButtonBg = this.scene.add.rectangle(0, 0, 32, 32, 0x1a0000, 0.9);
    this.closeButtonBg.setStrokeStyle(2, 0xff0000);
    this.closeButtonBg.setDepth(1004);
    this.closeButtonBg.setVisible(false);
    this.closeButtonBg.setInteractive({ useHandCursor: true });

    this.closeButton = this.scene.add.text(0, 0, "✕", {
      font: "bold 20px monospace",
      fill: "#ff0000",
      stroke: "#000000",
      strokeThickness: 2,
    });
    this.closeButton.setOrigin(0.5);
    this.closeButton.setDepth(1005);
    this.closeButton.setVisible(false);

    // Click handlers for both background and text
    const closeHandler = () => {
      // Don't allow closing during streaming - must wait for response
      if (this.isStreaming) {
        console.log('⏳ Cannot close during AI streaming');
        return;
      }
      // Skip the onComplete callback - we're force-closing, not continuing conversation
      this.hide(true);
      if (this.scene.conversationManager) {
        this.scene.conversationManager.endConversation();
      }
    };

    this.closeButtonBg.on("pointerdown", closeHandler);
    this.closeButton.setInteractive({ useHandCursor: true });
    this.closeButton.on("pointerdown", closeHandler);

    // Hover effects
    this.closeButtonBg.on("pointerover", () => {
      this.closeButtonBg.setFillStyle(0x330000);
      this.closeButtonBg.setStrokeStyle(2, 0xff6666);
      this.closeButton.setStyle({ fill: "#ff6666" });
    });

    this.closeButtonBg.on("pointerout", () => {
      this.closeButtonBg.setFillStyle(0x1a0000);
      this.closeButtonBg.setStrokeStyle(2, 0xff0000);
      this.closeButton.setStyle({ fill: "#ff0000" });
    });

    // Expand button (for long messages)
    this.expandButtonBg = this.scene.add.rectangle(0, 0, 32, 32, 0x001a1a, 0.9);
    this.expandButtonBg.setStrokeStyle(2, 0x00ffff);
    this.expandButtonBg.setDepth(1004);
    this.expandButtonBg.setVisible(false);
    this.expandButtonBg.setInteractive({ useHandCursor: true });

    this.expandButton = this.scene.add.text(0, 0, "⛶", {
      font: "bold 18px monospace",
      fill: "#00ffff",
      stroke: "#000000",
      strokeThickness: 2,
    });
    this.expandButton.setOrigin(0.5);
    this.expandButton.setDepth(1005);
    this.expandButton.setVisible(false);

    // Click handlers for expand button
    const expandHandler = () => {
      this.toggleExpand();
    };

    this.expandButtonBg.on("pointerdown", expandHandler);
    this.expandButton.setInteractive({ useHandCursor: true });
    this.expandButton.on("pointerdown", expandHandler);

    // Hover effects
    this.expandButtonBg.on("pointerover", () => {
      this.expandButtonBg.setFillStyle(0x003333);
      this.expandButtonBg.setStrokeStyle(2, 0x00ff00);
      this.expandButton.setStyle({ fill: "#00ff00" });
    });

    this.expandButtonBg.on("pointerout", () => {
      this.expandButtonBg.setFillStyle(0x001a1a);
      this.expandButtonBg.setStrokeStyle(2, 0x00ffff);
      this.expandButton.setStyle({ fill: "#00ffff" });
    });

    // Store all elements for easy show/hide
    this.elements = [
      this.bgBox,
      this.portraitBg,
      this.portraitImage,
      this.nameText,
      this.textObject,
      this.scrollUpArrow,
      this.scrollDownArrow,
      this.scrollbarBg,
      this.scrollbarThumb,
      this.closeButton,
      this.closeButtonBg,
      this.expandButton,
      this.expandButtonBg,
      this.loadingSpinner,
      this.trustContainer,
    ];
  }

  /**
   * Show dialogue with typewriter effect
   * @param {string} text - The text to display
   * @param {string} characterName - Name of speaking character
   * @param {string} portraitKey - Texture key for portrait
   * @param {function} onComplete - Callback when text finishes
   */
  show(
    text,
    characterName = "Unknown",
    portraitKey = "player-walk-south-0",
    onComplete = null,
  ) {
    console.log("Showing dialogue:", text.substring(0, 30) + "...");

    this.targetText = text;
    this.currentText = "";
    this.textIndex = 0;
    this.scrollOffset = 0; // Reset scroll
    this.autoScrolling = true; // Re-enable auto-scroll
    this.isVisible = true;
    this.onComplete = onComplete;

    // Responsive size based on viewport
    const cam = this.scene.cameras.main;
    const viewportWidth = cam.worldView.width; // Actual visible world width
    const maxWidth = 600; // Reasonable max
    const minWidth = 400; // Minimum readable width

    // Use 70% of viewport width, clamped between min and max
    const width = Math.max(minWidth, Math.min(viewportWidth * 0.7, maxWidth));

    // Use expanded height if currently expanded, otherwise normal
    const height = this.isExpanded ? this.expandedHeight : this.normalHeight;

    // Position in WORLD space, centered above the player
    const player = this.scene.player;
    const boxX = player.x - width / 2;
    const boxY = player.y - 180;

    console.log("Dialogue:", width, "x", height, "Viewport:", viewportWidth);

    // Update box size
    this.bgBox.setSize(width, height);

    // Update positions - all in world space
    this.bgBox.setPosition(boxX, boxY);
    this.bgBox.setScrollFactor(1); // Follow world

    this.portraitBg.setPosition(boxX + 10, boxY + 10);
    this.portraitBg.setScrollFactor(1);

    this.portraitImage.setPosition(boxX + 65, boxY + 65);
    this.portraitImage.setScrollFactor(1);

    this.nameText.setPosition(boxX + 140, boxY + 10);
    this.nameText.setScrollFactor(1);

    this.textObject.setPosition(boxX + 140, boxY + 40);
    this.textObject.setScrollFactor(1);

    // Update word wrap to fit box
    const textWidth = width - 160;
    this.textObject.setWordWrapWidth(textWidth);

    // Update and position mask (adjust height based on expanded state)
    const maskHeight = height - 55; // Dynamic based on current height
    this.textMaskShape.clear();
    this.textMaskShape.fillStyle(0xffffff);
    this.textMaskShape.fillRect(boxX + 140, boxY + 40, textWidth, maskHeight);
    this.textObject.setMask(this.textMask);

    // Position scroll arrows
    this.scrollUpArrow.setPosition(boxX + width - 20, boxY + 40);
    this.scrollUpArrow.setScrollFactor(1);

    this.scrollDownArrow.setPosition(boxX + width - 20, boxY + height - 50);
    this.scrollDownArrow.setScrollFactor(1);

    // Position loading spinner
    this.loadingSpinnerX = boxX + 200;
    this.loadingSpinnerY = boxY + 75;

    // Position close button (X) in top-right corner
    const closeX = boxX + width - 20;
    const closeY = boxY + 20;
    this.closeButtonBg.setPosition(closeX, closeY);
    this.closeButtonBg.setScrollFactor(1);
    this.closeButton.setPosition(closeX, closeY);
    this.closeButton.setScrollFactor(1);

    // Position expand button (⬇) next to close button
    const expandX = boxX + width - 60;
    const expandY = boxY + 20;
    this.expandButtonBg.setPosition(expandX, expandY);
    this.expandButtonBg.setScrollFactor(1);
    this.expandButton.setPosition(expandX, expandY);
    this.expandButton.setScrollFactor(1);

    // Position scrollbar between up/down arrows
    const scrollbarX = boxX + width - 19;
    const scrollbarY = boxY + 64; // Below up arrow
    const scrollbarHeight = height - 120; // Between arrows
    this.scrollbarBg.setPosition(scrollbarX, scrollbarY);
    this.scrollbarBg.setDisplaySize(6, scrollbarHeight);
    this.scrollbarBg.setScrollFactor(1);

    this.scrollbarThumb.setPosition(scrollbarX + 1, scrollbarY);
    this.scrollbarThumb.setScrollFactor(1);

    // Update name and portrait
    this.nameText.setText(characterName.toUpperCase());

    // Try to set portrait
    console.log(
      "🖼️ Setting portrait:",
      portraitKey,
      "exists:",
      this.scene.textures.exists(portraitKey),
    );

    if (
      this.scene.textures.exists(portraitKey) &&
      portraitKey !== "__MISSING"
    ) {
      this.portraitImage.setTexture(portraitKey);

      // Scale based on texture size - high-res player portraits need to be scaled down
      const texture = this.scene.textures.get(portraitKey);
      const sourceWidth = texture.source[0].width;
      const sourceHeight = texture.source[0].height;

      console.log("========== PORTRAIT DEBUG ==========");
      console.log("Portrait key:", portraitKey);
      console.log("Source texture size:", sourceWidth, "×", sourceHeight);
      console.log(
        "Is large texture (>300px)?",
        sourceWidth > 300 || sourceHeight > 300,
      );

      // Check if it's a walking sprite (character animation frame) vs a portrait
      const isWalkingSprite =
        portraitKey.includes("-walk-") ||
        portraitKey.includes("-down-") ||
        portraitKey.includes("-up-") ||
        portraitKey.includes("-left-") ||
        portraitKey.includes("-right-");

      console.log("Is walking sprite:", isWalkingSprite);

      if (isWalkingSprite) {
        // NPC walking sprite - keep at 100x100
        this.portraitImage.setDisplaySize(100, 100);
        console.log("✓ Walking sprite - 100×100");
      } else {
        // High-res portrait (player or NPC portrait.png)
        // 100x100 in world space = 250px screen with 2.5x zoom
        this.portraitImage.setDisplaySize(100, 100);
        console.log(
          "✓ Portrait image - 100×100 (will be ~250px on screen with 2.5x zoom)",
        );
      }

      console.log(
        "Display size:",
        this.portraitImage.displayWidth,
        "×",
        this.portraitImage.displayHeight,
      );
      console.log("Camera zoom:", this.scene.cameras.main.zoom);
      console.log(
        "EFFECTIVE screen size:",
        this.portraitImage.displayWidth * this.scene.cameras.main.zoom,
      );
      console.log("====================================");
    } else {
      // Use first frame of player sprite as fallback
      const fallback = "player-walk-south-0";
      console.warn(
        "⚠️ Portrait not found:",
        portraitKey,
        "using fallback:",
        fallback,
      );
      this.portraitImage.setTexture(fallback);
      this.portraitImage.setDisplaySize(100, 100);
    }

    // Show all elements except special ones
    this.elements.forEach((el) => {
      if (
        el === this.closeButton ||
        el === this.closeButtonBg ||
        el === this.loadingSpinner ||
        el === this.expandButton ||
        el === this.expandButtonBg
      ) {
        el.setVisible(false);
      } else if (el === this.trustContainer) {
        // Trust container will be shown when updateTrust() is called
        el.setVisible(false);
      } else {
        el.setVisible(true);
      }
    });

    // Show close and expand buttons (always visible in dialogue)
    this.closeButton.setVisible(true);
    this.closeButtonBg.setVisible(true);
    this.expandButton.setVisible(true);
    this.expandButtonBg.setVisible(true);

    console.log("📦 Dialogue elements after show:", {
      bgBoxVisible: this.bgBox?.visible,
      portraitVisible: this.portraitImage?.visible,
      textVisible: this.textObject?.visible,
      nameVisible: this.nameText?.visible,
      totalElements: this.elements.length,
    });

    console.log("Dialogue box shown, elements visible");

    // Set up keyboard controls
    if (!this.cursors) {
      this.cursors = this.scene.input.keyboard.createCursorKeys();
    }

    // Start typewriter effect
    this.startTypewriter();
  }

  startTypewriter() {
    this.isTyping = true;

    if (this.typewriterTimer) {
      this.typewriterTimer.remove();
    }

    this.typewriterTimer = this.scene.time.addEvent({
      delay: this.typewriterSpeed,
      callback: () => {
        if (this.textIndex < this.targetText.length) {
          this.currentText += this.targetText[this.textIndex];
          this.updateTextDisplay();
          this.textIndex++;
        } else {
          this.finishTypewriter();
        }
      },
      loop: true,
    });
  }

  /**
   * Scroll text up/down
   */
  scroll(direction) {
    const lines = this.textObject.getWrappedText(this.currentText);
    const maxScroll = Math.max(0, lines.length - this.maxVisibleLines);

    this.scrollOffset = Math.max(
      0,
      Math.min(maxScroll, this.scrollOffset + direction),
    );
    this.updateTextDisplay();

    console.log("Scrolled to offset:", this.scrollOffset, "/", maxScroll);
  }

  /**
   * Update text with scrolling
   */
  updateTextDisplay() {
    const lines = this.textObject.getWrappedText(this.currentText);
    const maxScroll = Math.max(0, lines.length - this.maxVisibleLines);

    console.log("updateTextDisplay:", {
      totalLines: lines.length,
      maxVisibleLines: this.maxVisibleLines,
      isExpanded: this.isExpanded,
      scrollOffset: this.scrollOffset,
    });

    // Clamp scroll offset to valid range
    this.scrollOffset = Math.max(0, Math.min(maxScroll, this.scrollOffset));

    if (lines.length > this.maxVisibleLines) {
      // Show lines based on scroll offset
      const startLine = this.scrollOffset;
      const endLine = startLine + this.maxVisibleLines;
      const visibleLines = lines.slice(startLine, endLine);
      this.textObject.setText(visibleLines.join("\n"));

      console.log(`  Showing lines ${startLine}-${endLine} of ${lines.length}`);

      // Always show both arrows when there's scrollable content
      this.scrollUpArrow.setVisible(this.scrollOffset > 0);
      this.scrollDownArrow.setVisible(this.scrollOffset < maxScroll);

      // Update scrollbar thumb position and size
      const scrollbarHeight = this.scrollbarBg.displayHeight;
      const thumbHeight = Math.max(
        20,
        (this.maxVisibleLines / lines.length) * scrollbarHeight,
      );
      const thumbY =
        this.scrollbarBg.y +
        (this.scrollOffset / maxScroll) * (scrollbarHeight - thumbHeight);

      this.scrollbarThumb.setDisplaySize(4, thumbHeight);
      this.scrollbarThumb.setY(thumbY);

      this.scrollbarBg.setVisible(true);
      this.scrollbarThumb.setVisible(true);
    } else {
      // Short text - show all
      this.textObject.setText(this.currentText);
      this.scrollUpArrow.setVisible(false);
      this.scrollDownArrow.setVisible(false);
      this.scrollbarBg.setVisible(false);
      this.scrollbarThumb.setVisible(false);
    }
  }

  /**
   * Show cyberpunk loading spinner
   */
  showLoading() {
    console.log(
      "🔄 DialogueBox: Showing loading animation at",
      this.loadingSpinnerX,
      this.loadingSpinnerY,
    );
    this.isStreaming = true; // Prevent speedUp() from closing during streaming
    this.loadingSpinner.setVisible(true);
    this.textObject.setVisible(false);
    this.loadingAngle = 0;

    console.log("🔄 Loading spinner state:", {
      visible: this.loadingSpinner.visible,
      depth: this.loadingSpinner.depth,
      scrollFactorX: this.loadingSpinner.scrollFactorX,
      scrollFactorY: this.loadingSpinner.scrollFactorY,
    });

    // Animate cyberpunk spinner
    if (this.loadingTimer) {
      this.loadingTimer.remove();
    }

    this.loadingTimer = this.scene.time.addEvent({
      delay: 50,
      callback: () => {
        this.loadingAngle += 15;
        this.drawCyberpunkSpinner();
      },
      loop: true,
    });

    // Draw initial frame immediately
    this.drawCyberpunkSpinner();
  }

  /**
   * Draw cyberpunk-themed loading spinner
   */
  drawCyberpunkSpinner() {
    if (!this.loadingSpinner) return;

    this.loadingSpinner.clear();

    const x = this.loadingSpinnerX;
    const y = this.loadingSpinnerY;
    const radius = 20;

    // Make spinner follow world and render on TOP
    this.loadingSpinner.setScrollFactor(1);
    this.loadingSpinner.setDepth(2000); // Very high depth to ensure visibility

    // Outer ring (cyan)
    this.loadingSpinner.lineStyle(4, 0x00ffff, 1);
    this.loadingSpinner.beginPath();
    this.loadingSpinner.arc(
      x,
      y,
      radius,
      Phaser.Math.DegToRad(this.loadingAngle),
      Phaser.Math.DegToRad(this.loadingAngle + 270),
    );
    this.loadingSpinner.strokePath();

    // Inner ring (magenta, counter-rotating)
    this.loadingSpinner.lineStyle(3, 0xff00ff, 1);
    this.loadingSpinner.beginPath();
    this.loadingSpinner.arc(
      x,
      y,
      radius - 10,
      Phaser.Math.DegToRad(-this.loadingAngle * 1.5),
      Phaser.Math.DegToRad(-this.loadingAngle * 1.5 + 180),
    );
    this.loadingSpinner.strokePath();

    // Center dot (cyan pulse)
    const pulseSize = 3 + Math.sin(this.loadingAngle * 0.1) * 1.5;
    this.loadingSpinner.fillStyle(0x00ffff, 1);
    this.loadingSpinner.fillCircle(x, y, pulseSize);

    // Data "particles" (green)
    for (let i = 0; i < 3; i++) {
      const angle = this.loadingAngle + i * 120;
      const particleX =
        x + Math.cos(Phaser.Math.DegToRad(angle)) * (radius + 8);
      const particleY =
        y + Math.sin(Phaser.Math.DegToRad(angle)) * (radius + 8);
      this.loadingSpinner.fillStyle(0x00ff00, 1);
      this.loadingSpinner.fillCircle(particleX, particleY, 3);
    }
  }

  /**
   * Hide loading indicator
   */
  hideLoading() {
    this.loadingSpinner.setVisible(false);
    // Only show text if dialogue box is still visible (not closed mid-stream)
    if (this.isVisible) {
      this.textObject.setVisible(true);
    }

    if (this.loadingTimer) {
      this.loadingTimer.remove();
      this.loadingTimer = null;
    }
    // Note: isStreaming is cleared in finishTypewriter() when streaming is fully done
  }

  /**
   * Append text in real-time (for streaming)
   */
  appendText(text, fullMessage = null) {
    // Ignore if dialogue was closed mid-stream
    if (!this.isVisible) {
      return;
    }

    // If fullMessage provided (final cleanup), replace current text
    if (fullMessage !== null) {
      this.currentText = fullMessage;
      this.targetText = fullMessage;
      this.textIndex = fullMessage.length;
      this.updateTextDisplay();
      return;
    }

    // Hide loading on first character
    if (this.currentText.length === 0) {
      console.log("🔄 First token received, hiding loading animation");
      this.hideLoading();
    }

    this.currentText += text;
    this.targetText = this.currentText;
    this.textIndex = this.currentText.length;

    // NO auto-scroll - stay at current position
    // User can scroll down manually if needed

    this.updateTextDisplay();
  }

  finishTypewriter() {
    this.isTyping = false;
    this.isStreaming = false; // Streaming complete, allow speedUp() to close
    this.hideLoading();

    // Only show close button if dialogue box is still visible
    if (this.isVisible) {
      this.closeButton.setVisible(true);
    }

    if (this.typewriterTimer) {
      this.typewriterTimer.remove();
    }

    // Show full text immediately
    this.currentText = this.targetText;

    // Use updateTextDisplay to properly handle scrolling/wrapping - only if visible
    if (this.isVisible) {
      this.updateTextDisplay();
    }
  }

  /**
   * Speed up or skip typewriter effect
   */
  speedUp() {
    // Don't close during AI streaming - wait for response to complete
    if (this.isStreaming) {
      console.log('⏳ Still streaming AI response, ignoring speedUp()');
      return;
    }

    if (this.isTyping) {
      // Complete text immediately
      this.finishTypewriter();
    } else if (this.isVisible) {
      // Close dialogue - this triggers onComplete callback to continue conversation
      this.hide();
    }
  }

  /**
   * Update trust display
   * @param {number} trustLevel - Trust level (0-100)
   * @param {number} delta - Change amount (optional, for animation)
   */
  updateTrust(trustLevel, delta = 0) {
    console.log("💖 Updating trust display:", trustLevel, "delta:", delta);

    // Update bar fill width (96px max)
    const fillWidth = (trustLevel / 100) * 96;
    this.trustBarFill.setDisplaySize(fillWidth, 8);

    // Update bar color based on trust level
    let color;
    if (trustLevel >= 80)
      color = 0x00ff00; // Green - Trusted
    else if (trustLevel >= 60)
      color = 0x00ffff; // Cyan - Friendly
    else if (trustLevel >= 40)
      color = 0xffff00; // Yellow - Neutral
    else if (trustLevel >= 20)
      color = 0xff8800; // Orange - Suspicious
    else color = 0xff0000; // Red - Hostile

    this.trustBarFill.setFillStyle(color);

    // Update text
    this.trustText.setText(`${trustLevel}%`);

    // Show delta if provided (floating text animation)
    if (delta !== 0) {
      const deltaText = this.scene.add.text(
        this.trustContainer.x + 50,
        this.trustContainer.y - 10,
        delta > 0 ? `+${delta}` : `${delta}`,
        {
          font: "bold 14px monospace",
          fill: delta > 0 ? "#00ff00" : "#ff0000",
          stroke: "#000000",
          strokeThickness: 3,
        },
      );
      deltaText.setDepth(1004);
      deltaText.setOrigin(0.5);

      // Animate delta text floating up and fading
      this.scene.tweens.add({
        targets: deltaText,
        y: deltaText.y - 30,
        alpha: 0,
        duration: 1500,
        ease: "Cubic.easeOut",
        onComplete: () => deltaText.destroy(),
      });
    }

    this.trustContainer.setVisible(true);
  }

  /**
   * Toggle expanded/collapsed state
   */
  toggleExpand() {
    this.isExpanded = !this.isExpanded;

    const height = this.isExpanded ? this.expandedHeight : this.normalHeight;
    const maxLines = this.isExpanded ? 12 : 4;

    // Update box height
    this.bgBox.setDisplaySize(this.bgBox.displayWidth, height);

    // Update max visible lines
    this.maxVisibleLines = maxLines;

    // Update button icon (minimize vs maximize)
    this.expandButton.setText(this.isExpanded ? "▬" : "⛶");

    // Update mask height for text
    const player = this.scene.player;
    const width = this.bgBox.displayWidth;
    const boxX = player.x - width / 2;
    const boxY = player.y - 180;
    const textWidth = width - 160;
    const maskHeight = height - 55; // Adjust mask to new height

    this.textMaskShape.clear();
    this.textMaskShape.fillStyle(0xffffff);
    this.textMaskShape.fillRect(boxX + 140, boxY + 40, textWidth, maskHeight);

    // Reposition scroll arrows
    this.scrollDownArrow.setY(boxY + height - 50);

    // Reposition and resize scrollbar
    const scrollbarX = boxX + width - 19;
    const scrollbarY = boxY + 64;
    const scrollbarHeight = height - 120;
    this.scrollbarBg.setPosition(scrollbarX, scrollbarY);
    this.scrollbarBg.setDisplaySize(6, scrollbarHeight);
    this.scrollbarThumb.setX(scrollbarX + 1);

    // Update text display to recalculate scrollbar thumb
    this.updateTextDisplay();

    console.log(
      `Dialogue ${this.isExpanded ? "expanded" : "collapsed"} - max lines: ${maxLines}`,
    );
  }

  hide(skipCallback = false) {
    console.log("DialogueBox: hiding, skipCallback:", skipCallback);
    this.elements.forEach((el) => el.setVisible(false));
    this.trustContainer.setVisible(false);
    // Don't reset isExpanded - keep user's preference across conversations
    this.isVisible = false;
    this.isStreaming = false; // Reset streaming state

    if (this.typewriterTimer) {
      this.typewriterTimer.remove();
    }

    if (this.loadingTimer) {
      this.loadingTimer.remove();
      this.loadingTimer = null;
    }

    const callback = this.onComplete;
    this.onComplete = null; // Clear callback

    // Only call callback if not skipping (e.g., not force-closing via X button)
    if (callback && !skipCallback) {
      callback();
    }
  }

  isActive() {
    return this.isVisible;
  }

  /**
   * Update method to handle keyboard input
   * Should be called from scene's update loop
   */
  update() {
    if (!this.isVisible || !this.cursors) return;

    // Handle up/down arrow keys for scrolling
    if (Phaser.Input.Keyboard.JustDown(this.cursors.up)) {
      this.scroll(-1);
    } else if (Phaser.Input.Keyboard.JustDown(this.cursors.down)) {
      this.scroll(1);
    }
  }
}
