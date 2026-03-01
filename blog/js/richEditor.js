/**
 * Rich Text Editor Module
 * Provides word-like formatting capabilities including text styling, colors, tables, and advertisements
 */

class RichTextEditor {
    constructor() {
        this.editor = null;
        this.currentSelection = null;
        this.fontColorInput = null;
        this.highlightColorInput = null;
        this.init();
    }

    /**
     * Initialize the rich text editor
     */
    init() {
        this.editor = document.getElementById('blogContent');
        
        if (!this.editor) return;

        // Store references to color inputs
        this.fontColorInput = document.getElementById('fontColorInput');
        this.highlightColorInput = document.getElementById('highlightColorInput');

        // Setup event listeners for toolbar buttons
        this.setupToolbarListeners();
        
        // Setup advertisement toggle
        this.setupAdvertisementListeners();

        // Restore selection on click
        this.editor.addEventListener('click', () => this.saveSelection());
        this.editor.addEventListener('keyup', () => this.saveSelection());
        this.editor.addEventListener('mouseup', () => this.saveSelection());
    }

    /**
     * Save current text selection
     */
    saveSelection() {
        const selection = window.getSelection();
        if (selection.rangeCount > 0) {
            this.currentSelection = selection.getRangeAt(0);
            return true;
        }
        return false;
    }

    /**
     * Restore previously saved selection
     */
    restoreSelection() {
        const selection = window.getSelection();
        if (this.currentSelection) {
            try {
                selection.removeAllRanges();
                selection.addRange(this.currentSelection);
                return true;
            } catch (e) {
                console.error('Error restoring selection:', e);
                return false;
            }
        }
        return false;
    }

    /**
     * Setup toolbar button listeners
     */
    setupToolbarListeners() {
        // Text formatting buttons
        document.getElementById('boldBtn').addEventListener('click', (e) => {
            e.preventDefault();
            this.restoreSelection();
            document.execCommand('bold', false, null);
            this.editor.focus();
        });

        document.getElementById('italicBtn').addEventListener('click', (e) => {
            e.preventDefault();
            this.restoreSelection();
            document.execCommand('italic', false, null);
            this.editor.focus();
        });

        document.getElementById('underlineBtn').addEventListener('click', (e) => {
            e.preventDefault();
            this.restoreSelection();
            document.execCommand('underline', false, null);
            this.editor.focus();
        });

        document.getElementById('strikeBtn').addEventListener('click', (e) => {
            e.preventDefault();
            this.restoreSelection();
            document.execCommand('strikethrough', false, null);
            this.editor.focus();
        });

        // Font family
        document.getElementById('fontFamilySelect').addEventListener('change', (e) => {
            if (e.target.value) {
                this.restoreSelection();
                document.execCommand('fontName', false, e.target.value);
                this.editor.focus();
                e.target.value = '';
            }
        });

        // Font size
        document.getElementById('fontSizeSelect').addEventListener('change', (e) => {
            if (e.target.value) {
                this.restoreSelection();
                const sizeMap = {
                    '12px': '1',
                    '14px': '2',
                    '16px': '3',
                    '18px': '4',
                    '20px': '5',
                    '24px': '6',
                    '28px': '7',
                    '32px': '7'
                };
                document.execCommand('fontSize', false, sizeMap[e.target.value]);
                this.editor.focus();
                e.target.value = '';
            }
        });

        // Font color
        document.getElementById('fontColorBtn').addEventListener('click', (e) => {
            e.preventDefault();
            this.restoreSelection();
            const color = this.fontColorInput.value;
            document.execCommand('foreColor', false, color);
            this.editor.focus();
        });

        // Highlight color
        document.getElementById('highlightBtn').addEventListener('click', (e) => {
            e.preventDefault();
            this.restoreSelection();
            const color = this.highlightColorInput.value;
            document.execCommand('backColor', false, color);
            this.editor.focus();
        });

        // Headings
        document.getElementById('h1Btn').addEventListener('click', (e) => {
            e.preventDefault();
            this.restoreSelection();
            document.execCommand('formatBlock', false, '<h1>');
            this.editor.focus();
        });

        document.getElementById('h2Btn').addEventListener('click', (e) => {
            e.preventDefault();
            this.restoreSelection();
            document.execCommand('formatBlock', false, '<h2>');
            this.editor.focus();
        });

        document.getElementById('h3Btn').addEventListener('click', (e) => {
            e.preventDefault();
            this.restoreSelection();
            document.execCommand('formatBlock', false, '<h3>');
            this.editor.focus();
        });

        // Additional heading levels
        document.getElementById('h4Btn').addEventListener('click', (e) => {
            e.preventDefault();
            this.restoreSelection();
            document.execCommand('formatBlock', false, '<h4>');
            this.editor.focus();
        });
        document.getElementById('h5Btn').addEventListener('click', (e) => {
            e.preventDefault();
            this.restoreSelection();
            document.execCommand('formatBlock', false, '<h5>');
            this.editor.focus();
        });
        document.getElementById('h6Btn').addEventListener('click', (e) => {
            e.preventDefault();
            this.restoreSelection();
            document.execCommand('formatBlock', false, '<h6>');
            this.editor.focus();
        });

        document.getElementById('paraBtn').addEventListener('click', (e) => {
            e.preventDefault();
            this.restoreSelection();
            document.execCommand('formatBlock', false, '<p>');
            this.editor.focus();
        });

        // Lists
        document.getElementById('ulBtn').addEventListener('click', (e) => {
            e.preventDefault();
            this.restoreSelection();
            document.execCommand('insertUnorderedList', false, null);
            this.editor.focus();
        });

        document.getElementById('olBtn').addEventListener('click', (e) => {
            e.preventDefault();
            this.restoreSelection();
            document.execCommand('insertOrderedList', false, null);
            this.editor.focus();
        });

        // Table
        document.getElementById('tableBtn').addEventListener('click', (e) => {
            e.preventDefault();
            this.showTableModal();
        });

        // Alignment
        document.getElementById('alignLeftBtn').addEventListener('click', (e) => {
            e.preventDefault();
            this.restoreSelection();
            document.execCommand('justifyLeft', false, null);
            this.editor.focus();
        });

        document.getElementById('alignCenterBtn').addEventListener('click', (e) => {
            e.preventDefault();
            this.restoreSelection();
            document.execCommand('justifyCenter', false, null);
            this.editor.focus();
        });

        document.getElementById('alignRightBtn').addEventListener('click', (e) => {
            e.preventDefault();
            this.restoreSelection();
            document.execCommand('justifyRight', false, null);
            this.editor.focus();
        });

        // Justify full width
        document.getElementById('justifyBtn').addEventListener('click', (e) => {
            e.preventDefault();
            this.restoreSelection();
            document.execCommand('justifyFull', false, null);
            this.editor.focus();
        });

        // Clear formatting
        document.getElementById('clearFormatBtn').addEventListener('click', (e) => {
            e.preventDefault();
            this.restoreSelection();
            document.execCommand('removeFormat', false, null);
            this.editor.focus();
        });
    }

    /**
     * Show table insertion modal
     */
    showTableModal() {
        // Create modal if it doesn't exist
        let modal = document.getElementById('tableInsertModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'tableInsertModal';
            modal.className = 'modal';
            modal.innerHTML = `
                <div class="modal-content table-modal">
                    <span class="close" id="closeTableModal">&times;</span>
                    <h3>Insert Table</h3>
                    <div class="table-input-group">
                        <div>
                            <label for="tableRows">Rows:</label>
                            <input type="number" id="tableRows" min="1" max="20" value="3">
                        </div>
                        <div>
                            <label for="tableCols">Columns:</label>
                            <input type="number" id="tableCols" min="1" max="10" value="3">
                        </div>
                    </div>
                    <div class="form-actions">
                        <button class="btn btn-primary" id="insertTableBtn">Insert Table</button>
                        <button class="btn btn-secondary" id="cancelTableBtn">Cancel</button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);

            // Event listeners
            document.getElementById('closeTableModal').addEventListener('click', () => {
                modal.classList.remove('show');
            });

            document.getElementById('cancelTableBtn').addEventListener('click', () => {
                modal.classList.remove('show');
            });

            document.getElementById('insertTableBtn').addEventListener('click', () => {
                const rows = parseInt(document.getElementById('tableRows').value);
                const cols = parseInt(document.getElementById('tableCols').value);
                this.insertTable(rows, cols);
                modal.classList.remove('show');
            });

            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.remove('show');
                }
            });
        }

        modal.classList.add('show');
        this.saveSelection();
    }

    /**
     * Insert a table into the editor
     */
    insertTable(rows, cols) {
        this.restoreSelection();

        let html = '<table style="width: 100%; border-collapse: collapse; margin: 1rem 0;"><tbody>';
        
        // Create header row
        html += '<tr style="background-color: var(--secondary-color); color: white;">';
        for (let i = 0; i < cols; i++) {
            html += '<th style="padding: 0.75rem; border: 1px solid #ccc; text-align: left;">Header ' + (i + 1) + '</th>';
        }
        html += '<th style="padding: 0.75rem; border: 1px solid #ccc; width: 60px; text-align: center;">Actions</th>';
        html += '</tr>';

        // Create data rows
        for (let r = 1; r < rows; r++) {
            html += '<tr>';
            for (let c = 0; c < cols; c++) {
                html += '<td style="padding: 0.75rem; border: 1px solid #ccc;" contenteditable="true">Cell</td>';
            }
            html += '<td style="padding: 0.5rem; border: 1px solid #ccc; text-align: center; white-space: nowrap;">';
            html += '<button type="button" class="add-row-btn" onclick="addTableRow(this)" style="background-color: #2ecc71; color: white; border: none; padding: 0.4rem 0.6rem; border-radius: 0.25rem; cursor: pointer; font-size: 0.75rem; margin-right: 0.25rem;">+</button>';
            html += '<button type="button" class="delete-row-btn" onclick="deleteTableRow(this)" style="background-color: #E36A6A; color: white; border: none; padding: 0.4rem 0.6rem; border-radius: 0.25rem; cursor: pointer; font-size: 0.75rem;">✕</button>';
            html += '</td>';
            html += '</tr>';
        }

        html += '</tbody></table>';
        document.execCommand('insertHTML', false, html);
        this.editor.focus();
    }

    /**
     * Setup advertisement section listeners
     */
    setupAdvertisementListeners() {
        const enableAdCheckbox = document.getElementById('enableAd');
        const adSettings = document.getElementById('adSettings');

        if (enableAdCheckbox && adSettings) {
            enableAdCheckbox.addEventListener('change', (e) => {
                adSettings.style.display = e.target.checked ? 'block' : 'none';
            });
        }
    }

    /**
     * Get the editor content with formatting preserved
     */
    getContent() {
        return this.editor ? this.editor.innerHTML : '';
    }

    /**
     * Set the editor content
     */
    setContent(html) {
        if (this.editor) {
            this.editor.innerHTML = html;
        }
    }

    /**
     * Clear the editor
     */
    clear() {
        if (this.editor) {
            this.editor.innerHTML = '';
        }
    }

    /**
     * Get advertisement data
     */
    getAdvertisementData() {
        const enableAd = document.getElementById('enableAd').checked;
        
        if (!enableAd) {
            return null;
        }

        return {
            enabled: true,
            code: document.getElementById('adCode').value || ''
        };
    }

    /**
     * Set advertisement data
     */
    setAdvertisementData(adData) {
        if (!adData) {
            document.getElementById('enableAd').checked = false;
            document.getElementById('adSettings').style.display = 'none';
            return;
        }

        document.getElementById('enableAd').checked = true;
        document.getElementById('adSettings').style.display = 'block';
        document.getElementById('adCode').value = adData.code || '';
    }

    /**
     * Clear the editor and reset advertisement
     */
    reset() {
        this.clear();
        document.getElementById('enableAd').checked = false;
        document.getElementById('adSettings').style.display = 'none';
        document.getElementById('adCode').value = '';
    }
}

/**
 * Add a new table row
 */
window.addTableRow = function(button) {
    const row = button.closest('tr');
    if (!row) return;
    
    const table = row.closest('table');
    if (!table) return;
    
    // Get the number of columns from the header row
    const headerRow = table.querySelector('tbody tr:first-child');
    const colCount = headerRow.querySelectorAll('th').length - 1; // Subtract 1 for action column
    
    // Create new row
    const newRow = document.createElement('tr');
    let html = '';
    for (let i = 0; i < colCount; i++) {
        html += '<td style="padding: 0.75rem; border: 1px solid #ccc;" contenteditable="true">Cell</td>';
    }
    html += '<td style="padding: 0.5rem; border: 1px solid #ccc; text-align: center; white-space: nowrap;">';
    html += '<button type="button" class="add-row-btn" onclick="addTableRow(this)" style="background-color: #2ecc71; color: white; border: none; padding: 0.4rem 0.6rem; border-radius: 0.25rem; cursor: pointer; font-size: 0.75rem; margin-right: 0.25rem;">+</button>';
    html += '<button type="button" class="delete-row-btn" onclick="deleteTableRow(this)" style="background-color: #E36A6A; color: white; border: none; padding: 0.4rem 0.6rem; border-radius: 0.25rem; cursor: pointer; font-size: 0.75rem;">✕</button>';
    html += '</td>';
    
    newRow.innerHTML = html;
    row.insertAdjacentElement('afterend', newRow);
};

/**
 * Delete a table row (function called from delete button)
 */
window.deleteTableRow = function(button) {
    const row = button.closest('tr');
    if (!row) return;
    
    const table = row.closest('table');
    if (!table) return;
    
    // Don't allow deleting the header row
    if (row === table.querySelector('tbody tr:first-child')) {
        alert('Cannot delete the header row');
        return;
    }
    
    // Confirm deletion
    if (confirm('Are you sure you want to delete this row?')) {
        row.remove();
    }
};

// Initialize the editor when the DOM is ready
export const initializeRichEditor = () => {
    return new RichTextEditor();
};

export { RichTextEditor };
