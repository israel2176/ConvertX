/**
 * Workbench
 * One screen, three steps: upload a file, pick one of the tools that can
 * handle it, adjust the settings. Nothing navigates away.
 */

const WORKBENCH_TOOLS = {
    'media': { input: 'media-input', remove: 'media-remove' },
    'trim': { input: 'trim-input', remove: 'trim-remove' },
    'img-to-pdf': { input: 'img-input', remove: null },
    'pdf-to-img': { input: 'pdf-img-input', remove: 'pdf-img-remove' },
    'pdf-compress': { input: 'pdf-compress-input', remove: 'pdf-compress-remove' }
};

const MEDIA_EXTENSIONS = ['.mp3', '.mp4', '.wav', '.webm', '.ogg', '.m4a', '.avi', '.mkv', '.mov'];

let workbenchFiles = [];
let workbenchTool = null;
// True while the workbench itself is clearing a tool, so the tool's remove
// button does not also reset the whole workbench.
let workbenchClearing = false;

/**
 * Work out which tools can handle a set of files
 * @param {File[]} files - Dropped or selected files
 * @returns {{tools: string[], files: File[]}} Matching tools and the files to use
 */
function classifyFiles(files) {
    const name = (file) => file.name.toLowerCase();
    const isImage = (file) => file.type.startsWith('image/');
    const isPdf = (file) => file.type === 'application/pdf' || name(file).endsWith('.pdf');
    const isMedia = (file) => file.type.startsWith('audio/') || file.type.startsWith('video/') ||
        MEDIA_EXTENSIONS.some(ext => name(file).endsWith(ext));

    const images = files.filter(isImage);
    if (images.length > 0) {
        return { tools: ['img-to-pdf'], files: images };
    }

    const first = files[0];
    if (isPdf(first)) {
        return { tools: ['pdf-compress', 'pdf-to-img'], files: [first] };
    }
    if (isMedia(first)) {
        return { tools: ['media', 'trim'], files: [first] };
    }
    return { tools: [], files: [] };
}

/**
 * Empty a tool's own file state
 * @param {string} tool - A key of WORKBENCH_TOOLS
 */
function clearTool(tool) {
    workbenchClearing = true;
    if (tool === 'img-to-pdf') {
        imageFiles.length = 0;
        renderImageGrid();
        document.getElementById('img-input').value = '';
    } else {
        document.getElementById(WORKBENCH_TOOLS[tool].remove).click();
    }
    workbenchClearing = false;
}

/**
 * Show the stage and settings of one tool, or none
 * @param {string|null} tool - A key of WORKBENCH_TOOLS, or null
 */
function showTool(tool) {
    document.querySelectorAll('.tool-stage, .tool-settings').forEach(el => {
        el.hidden = el.dataset.tool !== tool;
    });
    document.querySelectorAll('.tool-option').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.tool === tool));
    });
    document.getElementById('settings').hidden = tool === null;
    document.getElementById('file-card').hidden = tool !== null || workbenchFiles.length === 0;
}

/**
 * Pick a tool for the uploaded file
 * @param {string} tool - A key of WORKBENCH_TOOLS
 */
function selectTool(tool) {
    if (tool === workbenchTool || workbenchFiles.length === 0) return;
    if (workbenchTool) clearTool(workbenchTool);
    workbenchTool = tool;

    const input = document.getElementById(WORKBENCH_TOOLS[tool].input);
    const transfer = new DataTransfer();
    workbenchFiles.forEach(file => transfer.items.add(file));
    input.files = transfer.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));

    showTool(tool);
}

/**
 * Return to the empty state, ready for another file
 */
function resetWorkbench() {
    if (workbenchTool) clearTool(workbenchTool);
    workbenchFiles = [];
    workbenchTool = null;

    document.querySelectorAll('.tool-option').forEach(button => {
        button.hidden = false;
        button.disabled = true;
    });
    showTool(null);
    document.getElementById('inbox').hidden = false;
    document.getElementById('side-file').hidden = true;
    document.getElementById('tool-hint').hidden = false;
    document.getElementById('inbox-error').textContent = '';
    document.getElementById('inbox-input').value = '';
    document.getElementById('workbench').classList.remove('has-file');
}

/**
 * Handle files arriving in the inbox
 * @param {FileList} fileList - Dropped or selected files
 */
function onWorkbenchFiles(fileList) {
    const all = Array.from(fileList);
    if (all.length === 0) return;

    const { tools, files } = classifyFiles(all);
    const error = document.getElementById('inbox-error');

    if (tools.length === 0) {
        error.textContent = 'סוג הקובץ הזה לא נתמך. אפשר לבחור וידאו, אודיו, PDF או תמונות.';
        document.getElementById('inbox-input').value = '';
        return;
    }
    error.textContent = '';
    workbenchFiles = files;

    const label = files.length > 1 ? `${files.length} תמונות` : files[0].name;
    const size = formatFileSize(files.reduce((sum, file) => sum + file.size, 0));
    document.getElementById('file-card-name').textContent = label;
    document.getElementById('file-card-size').textContent = size;
    document.getElementById('side-file-name').textContent = label;

    // Only the tools that fit this file stay on screen
    document.querySelectorAll('.tool-option').forEach(button => {
        const fits = tools.includes(button.dataset.tool);
        button.hidden = !fits;
        button.disabled = !fits;
    });

    document.getElementById('inbox').hidden = true;
    document.getElementById('side-file').hidden = false;
    document.getElementById('tool-hint').hidden = true;
    document.getElementById('workbench').classList.add('has-file');
    showTool(null);

    if (tools.length === 1) {
        // Nothing to choose between
        selectTool(tools[0]);
    } else {
        document.querySelector('.tool-option:not([hidden])').focus();
    }
}

/**
 * Initialize the workbench
 */
function initWorkbench() {
    const inbox = document.getElementById('inbox');
    const input = document.getElementById('inbox-input');

    inbox.addEventListener('click', () => input.click());
    input.addEventListener('click', (e) => e.stopPropagation());
    input.addEventListener('change', (e) => onWorkbenchFiles(e.target.files));

    inbox.addEventListener('dragover', (e) => {
        e.preventDefault();
        inbox.classList.add('drag-over');
    });
    inbox.addEventListener('dragleave', (e) => {
        if (!inbox.contains(e.relatedTarget)) {
            inbox.classList.remove('drag-over');
        }
    });
    inbox.addEventListener('drop', (e) => {
        e.preventDefault();
        inbox.classList.remove('drag-over');
        onWorkbenchFiles(e.dataTransfer.files);
    });

    document.querySelectorAll('.tool-option').forEach(button => {
        button.addEventListener('click', () => selectTool(button.dataset.tool));
    });

    document.getElementById('file-reset').addEventListener('click', () => {
        resetWorkbench();
        document.getElementById('inbox-browse').focus();
    });

    // A file picked from inside a tool replaces the uploaded one
    Object.entries(WORKBENCH_TOOLS).forEach(([tool, { input: inputId }]) => {
        if (tool === 'img-to-pdf') return;
        document.getElementById(inputId).addEventListener('change', (e) => {
            if (!e.isTrusted || e.target.files.length === 0) return;
            workbenchFiles = [e.target.files[0]];
            document.getElementById('side-file-name').textContent = workbenchFiles[0].name;
        });
    });

    // Removing the file from inside a tool starts over as well
    Object.values(WORKBENCH_TOOLS).forEach(({ remove }) => {
        if (!remove) return;
        document.getElementById(remove).addEventListener('click', () => {
            if (!workbenchClearing) resetWorkbench();
        });
    });
}
