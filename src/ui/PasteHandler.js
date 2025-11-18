/**
 * PasteHandler - Enable clipboard paste in input box
 */
export default class PasteHandler {
    static init(textInput) {
        // Listen for paste events on document
        document.addEventListener('paste', (event) => {
            if (!textInput.isActive) return;

            event.preventDefault();
            const pasteText = (event.clipboardData || window.clipboardData).getData('text');

            if (pasteText) {
                // Add to text (up to limit)
                const remaining = 500 - textInput.text.length;
                const toAdd = pasteText.substring(0, remaining);
                textInput.text += toAdd;
                textInput.updateDisplay();
                console.log('Pasted:', toAdd.length, 'characters');
            }
        });

        console.log('✓ Paste handler initialized');
    }
}
