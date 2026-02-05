let count = 0;
let patterns = []; // Array to store all patterns
let currentPatternId = null; // ID of currently active pattern
let currentPattern = null; // Currently active pattern object
let draggedElement = null;

const counterDisplay = document.getElementById('counter');
const incrementBtn = document.getElementById('incrementBtn');
const decrementBtn = document.getElementById('decrementBtn');
const resetBtn = document.getElementById('resetBtn');
const newPatternBtn = document.getElementById('newPatternBtn');
const loadPatternBtn = document.getElementById('loadPatternBtn');
const editPatternBtn = document.getElementById('editPatternBtn');
const patternModal = document.getElementById('patternModal');
const loadPatternModal = document.getElementById('loadPatternModal');
const closeModal = document.getElementById('closeModal');
const closeLoadModal = document.getElementById('closeLoadModal');
const addSectionBtn = document.getElementById('addSectionBtn');
const patternList = document.getElementById('patternList');
const patternQueue = document.getElementById('patternQueue');
const patternName = document.getElementById('patternName');
const patternDescription = document.getElementById('patternDescription');
const patternNameInput = document.getElementById('patternNameInput');
const patternDescriptionInput = document.getElementById('patternDescriptionInput');
const patternsList = document.getElementById('patternsList');

const lastRowWarning = document.getElementById('lastRowWarning');
const firstRowNotice = document.getElementById('firstRowNotice');
const completionMessage = document.getElementById('completionMessage');
const totalRowsCounter = document.getElementById('totalRowsCounter');

// Counter functionality
function updateDisplay() {
    counterDisplay.textContent = count;
    counterDisplay.classList.add('updated');
    setTimeout(() => {
        counterDisplay.classList.remove('updated');
    }, 200);
    checkAndAdvanceColor();
    checkLastRowWarning();
    updateTotalRowsCounter();
    saveCount();
}

function saveCount() {
    if (currentPatternId) {
        try {
            localStorage.setItem(`count_${currentPatternId}`, count.toString());
        } catch (e) {
            console.error('Error saving count:', e);
        }
    }
}

function loadCount() {
    if (currentPatternId) {
        try {
            const savedCount = localStorage.getItem(`count_${currentPatternId}`);
            if (savedCount !== null) {
                count = parseInt(savedCount, 10) || 0;
            }
            // Always update display to show current count
            updateDisplay();
        } catch (e) {
            console.error('Error loading count:', e);
            // Still update display even if there's an error
            updateDisplay();
        }
    }
}

function checkAndAdvanceColor() {
    if (!currentPattern || !currentPattern.sections || currentPattern.sections.length === 0) {
        return;
    }
    
    const currentSection = currentPattern.sections[0];
    if (currentSection && count >= currentSection.rows) {
        // Remove the completed section (pop from stack)
        currentPattern.sections.shift();
        
        // Reset counter
        count = 0;
        saveCount(); // Save the reset count
        
        // Update display and save
        renderPatternQueue();
        saveCurrentPattern();
        
        // Update counter display
        counterDisplay.textContent = count;
    }
}

function checkLastRowWarning() {
    if (!currentPattern || !currentPattern.originalSections || currentPattern.originalSections.length === 0) {
        lastRowWarning.style.display = 'none';
        firstRowNotice.style.display = 'none';
        completionMessage.style.display = 'none';
        return;
    }
    
    // Check if pattern is complete
    const totalRows = currentPattern.originalSections.reduce((sum, section) => sum + section.rows, 0);
    const completedSections = currentPattern.originalSections.length - (currentPattern.sections ? currentPattern.sections.length : 0);
    let completedRows = 0;
    
    for (let i = 0; i < completedSections; i++) {
        completedRows += currentPattern.originalSections[i].rows;
    }
    completedRows += count;
    
    // Show completion message if all rows are done
    if (completedRows >= totalRows && totalRows > 0) {
        completionMessage.style.display = 'block';
        lastRowWarning.style.display = 'none';
        firstRowNotice.style.display = 'none';
        return;
    }
    
    // If no sections remaining, don't show other messages
    if (!currentPattern.sections || currentPattern.sections.length === 0) {
        lastRowWarning.style.display = 'none';
        firstRowNotice.style.display = 'none';
        completionMessage.style.display = 'none';
        return;
    }
    
    const currentSection = currentPattern.sections[0];
    completionMessage.style.display = 'none';
    
    // Show first row notice when counter is 0
    if (count === 0) {
        firstRowNotice.style.display = 'block';
        lastRowWarning.style.display = 'none';
    }
    // Show last row warning when on second-to-last row
    else if (currentSection && count === currentSection.rows - 1) {
        firstRowNotice.style.display = 'none';
        lastRowWarning.style.display = 'block';
    } else {
        firstRowNotice.style.display = 'none';
        lastRowWarning.style.display = 'none';
    }
}

incrementBtn.addEventListener('click', () => {
    count++;
    updateDisplay();
});

decrementBtn.addEventListener('click', () => {
    if (count > 0) {
        count--;
        updateDisplay();
    }
});

resetBtn.addEventListener('click', () => {
    if (!currentPattern) {
        alert('No pattern loaded to reset.');
        return;
    }
    
    // Restore all original sections
    if (currentPattern.originalSections) {
        currentPattern.sections = JSON.parse(JSON.stringify(currentPattern.originalSections));
        count = 0;
        saveCount(); // Save the reset count
        renderPatternList();
        renderPatternQueue();
        updateDisplay();
        updateTotalRowsCounter();
        saveCurrentPattern();
    } else {
        // Fallback: try to reload from saved patterns
        const savedPattern = patterns.find(p => p.id === currentPattern.id);
        if (savedPattern && savedPattern.sections) {
            currentPattern.sections = JSON.parse(JSON.stringify(savedPattern.sections));
            currentPattern.originalSections = JSON.parse(JSON.stringify(savedPattern.sections));
            count = 0;
            saveCount(); // Save the reset count
            renderPatternList();
            renderPatternQueue();
            updateDisplay();
            updateTotalRowsCounter();
            saveCurrentPattern();
        }
    }
});

// Modal functionality
editPatternBtn.addEventListener('click', () => {
    if (!currentPattern) {
        alert('Please create or load a pattern first.');
        return;
    }
    patternNameInput.value = currentPattern.name || '';
    patternDescriptionInput.value = currentPattern.description || '';
    patternModal.classList.add('show');
});

newPatternBtn.addEventListener('click', () => {
    createNewPattern();
});

loadPatternBtn.addEventListener('click', () => {
    renderPatternsList();
    loadPatternModal.classList.add('show');
});

closeModal.addEventListener('click', () => {
    patternModal.classList.remove('show');
    saveCurrentPattern();
});

closeLoadModal.addEventListener('click', () => {
    loadPatternModal.classList.remove('show');
});

// Close modal when clicking outside
patternModal.addEventListener('click', (e) => {
    if (e.target === patternModal) {
        patternModal.classList.remove('show');
        saveCurrentPattern();
    }
});

loadPatternModal.addEventListener('click', (e) => {
    if (e.target === loadPatternModal) {
        loadPatternModal.classList.remove('show');
    }
});

// Update pattern name and description
patternNameInput.addEventListener('input', () => {
    if (currentPattern) {
        currentPattern.name = patternNameInput.value;
        updatePatternInfo();
        saveAllPatterns();
    }
});

patternDescriptionInput.addEventListener('input', () => {
    if (currentPattern) {
        currentPattern.description = patternDescriptionInput.value;
        updatePatternInfo();
        saveAllPatterns();
    }
});

// Pattern persistence
function saveAllPatterns() {
    try {
        localStorage.setItem('knittingPatterns', JSON.stringify(patterns));
        localStorage.setItem('currentPatternId', currentPatternId);
    } catch (e) {
        console.error('Error saving patterns:', e);
    }
}

function loadAllPatterns() {
    try {
        const savedPatterns = localStorage.getItem('knittingPatterns');
        if (savedPatterns) {
            patterns = JSON.parse(savedPatterns);
            // Ensure originalSections is set for all patterns
            patterns.forEach(pattern => {
                if (pattern.sections && !pattern.originalSections) {
                    pattern.originalSections = JSON.parse(JSON.stringify(pattern.sections));
                }
            });
        }
        
        const savedCurrentId = localStorage.getItem('currentPatternId');
        if (savedCurrentId) {
            currentPatternId = savedCurrentId;
            const pattern = patterns.find(p => p.id === savedCurrentId);
            if (pattern) {
                setCurrentPattern(pattern);
            }
        }
    } catch (e) {
        console.error('Error loading patterns:', e);
    }
}

function createNewPattern() {
    const newPattern = {
        id: Date.now().toString(),
        name: 'New Pattern',
        description: '',
        sections: []
    };
    
    patterns.push(newPattern);
    count = 0; // Reset count for new pattern
    setCurrentPattern(newPattern);
    saveAllPatterns();
    
    // Open edit modal
    patternNameInput.value = newPattern.name;
    patternDescriptionInput.value = newPattern.description;
    patternModal.classList.add('show');
}

function setCurrentPattern(pattern) {
    currentPattern = pattern;
    currentPatternId = pattern.id;
    
    // Store original sections for reset functionality
    if (!currentPattern.originalSections && currentPattern.sections) {
        currentPattern.originalSections = JSON.parse(JSON.stringify(currentPattern.sections));
    }
    
    // Load saved count for this pattern
    loadCount();
    
    renderPatternList();
    renderPatternQueue();
    updatePatternInfo();
    checkLastRowWarning();
    updateTotalRowsCounter();
}

function updatePatternInfo() {
    if (currentPattern) {
        patternName.textContent = currentPattern.name || 'Unnamed Pattern';
        patternDescription.textContent = currentPattern.description || '';
    } else {
        patternName.textContent = 'No Pattern Loaded';
        patternDescription.textContent = '';
    }
}

function saveCurrentPattern() {
    if (currentPattern) {
        const index = patterns.findIndex(p => p.id === currentPattern.id);
        if (index !== -1) {
            // Preserve originalSections when saving
            if (currentPattern.originalSections) {
                patterns[index].originalSections = JSON.parse(JSON.stringify(currentPattern.originalSections));
            }
            patterns[index] = currentPattern;
            saveAllPatterns();
        }
    }
}

// Pattern management
function addPatternSection(section = null) {
    if (!currentPattern) {
        alert('Please create or load a pattern first.');
        return;
    }
    
    if (!currentPattern.sections) {
        currentPattern.sections = [];
    }
    
    const newSection = section || {
        id: Date.now(),
        color: '',
        rows: 1,
        stitch: 'knit'
    };
    
    currentPattern.sections.push(newSection);
    // Update originalSections when pattern is edited
    if (currentPattern.sections) {
        currentPattern.originalSections = JSON.parse(JSON.stringify(currentPattern.sections));
    }
    renderPatternList();
    renderPatternQueue();
    saveCurrentPattern();
}

function deletePatternSection(id) {
    if (!currentPattern || !currentPattern.sections) return;
    
    currentPattern.sections = currentPattern.sections.filter(section => section.id !== id);
    // Update originalSections when pattern is edited
    if (currentPattern.sections) {
        currentPattern.originalSections = JSON.parse(JSON.stringify(currentPattern.sections));
    }
    renderPatternList();
    renderPatternQueue();
    saveCurrentPattern();
}

function updatePatternSection(id, field, value) {
    if (!currentPattern || !currentPattern.sections) return;
    
    const section = currentPattern.sections.find(s => s.id === id);
    if (section) {
        section[field] = value;
        // Update originalSections when pattern is edited
        if (currentPattern.sections) {
            currentPattern.originalSections = JSON.parse(JSON.stringify(currentPattern.sections));
        }
    }
    renderPatternQueue();
    checkLastRowWarning();
    saveCurrentPattern();
}

function renderPatternList() {
    patternList.innerHTML = '';
    
    if (!currentPattern || !currentPattern.sections) {
        return;
    }
    
    currentPattern.sections.forEach((section, index) => {
        const item = document.createElement('div');
        item.className = 'pattern-item';
        item.draggable = true;
        item.dataset.id = section.id;
        item.dataset.index = index;
        
        item.innerHTML = `
            <div class="drag-handle">☰</div>
            <div class="pattern-item-fields">
                <div class="pattern-field">
                    <label>Color</label>
                    <input type="text" value="${section.color}" data-field="color" placeholder="#667eea">
                </div>
                <div class="pattern-field">
                    <label>Rows</label>
                    <input type="number" min="1" value="${section.rows}" data-field="rows">
                </div>
                <div class="pattern-field">
                    <label>Stitch</label>
                    <select data-field="stitch">
                        <option value="knit" ${section.stitch === 'knit' ? 'selected' : ''}>Knit</option>
                        <option value="purl" ${section.stitch === 'purl' ? 'selected' : ''}>Purl</option>
                        <option value="crochet" ${section.stitch === 'crochet' ? 'selected' : ''}>Crochet</option>
                        <option value="double crochet" ${section.stitch === 'double crochet' ? 'selected' : ''}>Double Crochet</option>
                        <option value="triple crochet" ${section.stitch === 'triple crochet' ? 'selected' : ''}>Triple Crochet</option>
                    </select>
                </div>
            </div>
            <button class="delete-btn" data-id="${section.id}" aria-label="Delete section">×</button>
        `;
        
        // Add event listeners for inputs
        const inputs = item.querySelectorAll('input, select');
        inputs.forEach(input => {
            input.addEventListener('change', (e) => {
                const field = e.target.dataset.field;
                const value = e.target.type === 'number' ? parseInt(e.target.value) : e.target.value;
                updatePatternSection(section.id, field, value);
            });
        });
        
        // Add delete button listener
        const deleteBtn = item.querySelector('.delete-btn');
        deleteBtn.addEventListener('click', () => {
            deletePatternSection(section.id);
        });
        
        // Drag and drop handlers
        item.addEventListener('dragstart', handleDragStart);
        item.addEventListener('dragend', handleDragEnd);
        item.addEventListener('dragover', handleDragOver);
        item.addEventListener('drop', handleDrop);
        item.addEventListener('dragenter', handleDragEnter);
        item.addEventListener('dragleave', handleDragLeave);
        
        patternList.appendChild(item);
    });
}

// Drag and drop functionality
function handleDragStart(e) {
    draggedElement = this;
    this.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', this.innerHTML);
}

function handleDragEnd(e) {
    this.classList.remove('dragging');
    const items = document.querySelectorAll('.pattern-item');
    items.forEach(item => item.classList.remove('drag-over'));
}

function handleDragOver(e) {
    if (e.preventDefault) {
        e.preventDefault();
    }
    e.dataTransfer.dropEffect = 'move';
    return false;
}

function handleDragEnter(e) {
    if (this !== draggedElement) {
        this.classList.add('drag-over');
    }
}

function handleDragLeave(e) {
    this.classList.remove('drag-over');
}

function handleDrop(e) {
    if (e.stopPropagation) {
        e.stopPropagation();
    }
    
    if (draggedElement !== this) {
        const draggedIndex = parseInt(draggedElement.dataset.index);
        const targetIndex = parseInt(this.dataset.index);
        
        // Reorder pattern array
        if (!currentPattern || !currentPattern.sections) return;
        
        const [removed] = currentPattern.sections.splice(draggedIndex, 1);
        currentPattern.sections.splice(targetIndex, 0, removed);
        
        // Update originalSections when pattern is edited
        if (currentPattern.sections) {
            currentPattern.originalSections = JSON.parse(JSON.stringify(currentPattern.sections));
        }
        
        renderPatternList();
        renderPatternQueue();
        saveCurrentPattern();
    }
    
    this.classList.remove('drag-over');
    return false;
}

// Helper function to get color value
function getColorValue(color) {
    if (!color) return '#e0e0e0';
    
    if (color.startsWith('#')) {
        return color;
    } else {
        const colorMap = {
            'red': '#ff0000', 'blue': '#0000ff', 'green': '#008000',
            'yellow': '#ffff00', 'orange': '#ffa500', 'purple': '#800080',
            'pink': '#ffc0cb', 'black': '#000000', 'white': '#ffffff',
            'gray': '#808080', 'grey': '#808080', 'brown': '#a52a2a'
        };
        return colorMap[color.toLowerCase()] || color;
    }
}

// Render pattern queue display
function renderPatternQueue() {
    if (!currentPattern || !currentPattern.sections || currentPattern.sections.length === 0) {
        patternQueue.classList.add('empty');
        checkLastRowWarning();
        return;
    }
    
    patternQueue.classList.remove('empty');
    
    // Separate current color (first item)
    const currentSection = currentPattern.sections[0];
    const remainingSections = currentPattern.sections.slice(1);
    
    // Create current color section
    const currentColorSection = document.createElement('div');
    currentColorSection.className = 'current-color-section';
    
    let colorValue = getColorValue(currentSection.color);
    let displayColor = currentSection.color || 'No color';
    const stitchLabel = currentSection.stitch.charAt(0).toUpperCase() + currentSection.stitch.slice(1);
    const rowLabel = currentSection.rows === 1 ? 'row' : 'rows';
    
    currentColorSection.innerHTML = `
        <div class="current-color-label">Current Color</div>
        <div class="queue-item current-color-item">
            <div class="queue-color-indicator" style="background-color: ${colorValue}"></div>
            <div class="queue-item-details">
                <div class="queue-item-color">${displayColor}</div>
                <div class="queue-item-info">
                    <span>${currentSection.rows} ${rowLabel}</span>
                    <span>•</span>
                    <span>${stitchLabel}</span>
                </div>
            </div>
        </div>
    `;
    
    // Create remaining sections
    const queueItems = document.createElement('div');
    queueItems.className = 'pattern-queue-items';
    
    if (remainingSections.length > 0) {
        const remainingTitle = document.createElement('div');
        remainingTitle.className = 'pattern-queue-title';
        remainingTitle.textContent = 'Upcoming Colors';
        queueItems.appendChild(remainingTitle);
        
        remainingSections.forEach((section, index) => {
            const item = document.createElement('div');
            item.className = 'queue-item';
            
            colorValue = getColorValue(section.color);
            displayColor = section.color || 'No color';
            const stitchLabel2 = section.stitch.charAt(0).toUpperCase() + section.stitch.slice(1);
            const rowLabel2 = section.rows === 1 ? 'row' : 'rows';
            
            item.innerHTML = `
                <div class="queue-color-indicator" style="background-color: ${colorValue}"></div>
                <div class="queue-item-details">
                    <div class="queue-item-color">${displayColor}</div>
                    <div class="queue-item-info">
                        <span>${section.rows} ${rowLabel2}</span>
                        <span>•</span>
                        <span>${stitchLabel2}</span>
                    </div>
                </div>
            `;
            
            queueItems.appendChild(item);
        });
    }
    
    patternQueue.innerHTML = '';
    patternQueue.appendChild(currentColorSection);
    if (remainingSections.length > 0) {
        patternQueue.appendChild(queueItems);
    }
    
    checkLastRowWarning();
    updateTotalRowsCounter();
}

// Update total rows counter
function updateTotalRowsCounter() {
    if (!currentPattern || !currentPattern.originalSections || currentPattern.originalSections.length === 0) {
        totalRowsCounter.style.display = 'none';
        return;
    }
    
    // Calculate total rows in the pattern
    const totalRows = currentPattern.originalSections.reduce((sum, section) => sum + section.rows, 0);
    
    // Calculate completed rows
    // Count rows from completed sections (sections that were removed)
    const completedSections = currentPattern.originalSections.length - currentPattern.sections.length;
    let completedRows = 0;
    
    // Add rows from completed sections
    for (let i = 0; i < completedSections; i++) {
        completedRows += currentPattern.originalSections[i].rows;
    }
    
    // Add current count
    completedRows += count;
    
    totalRowsCounter.style.display = 'block';
    totalRowsCounter.textContent = `${completedRows} / ${totalRows} rows completed`;
}

// Render patterns list for load modal
function renderPatternsList() {
    patternsList.innerHTML = '';
    
    if (patterns.length === 0) {
        patternsList.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">No saved patterns. Create a new pattern to get started!</p>';
        return;
    }
    
    patterns.forEach(pattern => {
        const item = document.createElement('div');
        item.className = 'saved-pattern-item';
        
        const sectionCount = pattern.sections ? pattern.sections.length : 0;
        const sectionText = sectionCount === 1 ? 'section' : 'sections';
        
        item.innerHTML = `
            <div class="saved-pattern-info">
                <h3>${pattern.name || 'Unnamed Pattern'}</h3>
                <p class="saved-pattern-desc">${pattern.description || 'No description'}</p>
                <p class="saved-pattern-meta">${sectionCount} ${sectionText}</p>
            </div>
            <div class="saved-pattern-actions">
                <button class="load-pattern-item-btn" data-id="${pattern.id}">Load</button>
                <button class="delete-pattern-item-btn" data-id="${pattern.id}">Delete</button>
            </div>
        `;
        
        const loadBtn = item.querySelector('.load-pattern-item-btn');
        loadBtn.addEventListener('click', () => {
            // Ensure originalSections is set before loading
            if (pattern.sections && !pattern.originalSections) {
                pattern.originalSections = JSON.parse(JSON.stringify(pattern.sections));
            }
            setCurrentPattern(pattern);
            loadPatternModal.classList.remove('show');
            saveAllPatterns();
        });
        
        const deleteBtn = item.querySelector('.delete-pattern-item-btn');
        deleteBtn.addEventListener('click', () => {
            if (confirm(`Are you sure you want to delete "${pattern.name || 'this pattern'}"?`)) {
                patterns = patterns.filter(p => p.id !== pattern.id);
                if (currentPatternId === pattern.id) {
                    currentPattern = null;
                    currentPatternId = null;
                    updatePatternInfo();
                    renderPatternList();
                    renderPatternQueue();
                }
                renderPatternsList();
                saveAllPatterns();
            }
        });
        
        patternsList.appendChild(item);
    });
}

// Add section button
addSectionBtn.addEventListener('click', () => {
    addPatternSection();
});

// Keyboard support
document.addEventListener('keydown', (e) => {
    // Don't trigger shortcuts if user is typing in an input field
    const target = e.target;
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
        return;
    }
    
    if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        incrementBtn.click();
    } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        decrementBtn.click();
    } else if (e.key === 'Escape') {
        if (patternModal.classList.contains('show')) {
            patternModal.classList.remove('show');
            saveCurrentPattern();
        } else if (loadPatternModal.classList.contains('show')) {
            loadPatternModal.classList.remove('show');
        }
    }
});

// Load patterns on page load
loadAllPatterns();
updatePatternInfo();

// Load count if pattern is already loaded
if (currentPatternId) {
    loadCount();
}

