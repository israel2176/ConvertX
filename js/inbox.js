/**
 * Universal inbox on the home screen
 * Accepts any supported file, works out which tools apply to it, and hands
 * the file to the chosen tool.
 */

const INBOX_TOOLS = {
    'media': { input: 'media-input', title: 'המרת פורמט', desc: 'ל-MP3, MP4, WAV ועוד' },
    'trim': { input: 'trim-input', title: 'חיתוך קטע', desc: 'שמירת חלק מהקובץ' },
    'img-to-pdf': { input: 'img-input', title: 'יצירת PDF', desc: 'מהתמונות שנבחרו' },
    'pdf-to-img': { input: 'pdf-img-input', title: 'המרה לתמונות', desc: 'PNG או JPG לכל עמוד' },
    'pdf-compress': { input: 'pdf-compress-input', title: 'דחיסה', desc: 'הקטנת נפח הקובץ' }
};

const MEDIA_EXTENSIONS = ['.mp3', '.mp4', '.wav', '.webm', '.ogg', '.m4a', '.avi', '.mkv', '.mov'];

let inboxFiles = [];

/**
 * Work out which tools can handle a set of files
 * @param {File[]} files - Dropped or selected files
 * @returns {{tools: string[], files: File[]}} Matching tools and the files to pass on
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
 * Hand files to a tool and open it
 * @param {string} tool - A key of INBOX_TOOLS
 * @param {File[]} files - Files to pass on
 */
function sendToTool(tool, files) {
    const input = document.getElementById(INBOX_TOOLS[tool].input);
    const transfer = new DataTransfer();
    files.forEach(file => transfer.items.add(file));
    input.files = transfer.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));

    resetInbox();
    navigateTo(tool);
}

/**
 * Return the inbox to its empty state
 */
function resetInbox() {
    inboxFiles = [];
    document.getElementById('inbox-choice').hidden = true;
    document.getElementById('inbox-idle').hidden = false;
    document.getElementById('inbox-error').textContent = '';
    document.getElementById('inbox-input').value = '';
}

/**
 * Handle files arriving in the inbox
 * @param {FileList} fileList - Dropped or selected files
 */
function onInboxFiles(fileList) {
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

    // Only one thing can be done with images, so skip the question
    if (tools.length === 1) {
        sendToTool(tools[0], files);
        return;
    }

    inboxFiles = files;
    document.getElementById('inbox-file-name').textContent = files[0].name;
    document.getElementById('inbox-file-size').textContent = formatFileSize(files[0].size);

    const actions = document.getElementById('inbox-actions');
    actions.replaceChildren(...tools.map(tool => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'inbox-action';

        const title = document.createElement('span');
        title.className = 'inbox-action-title';
        title.textContent = INBOX_TOOLS[tool].title;

        const desc = document.createElement('span');
        desc.className = 'inbox-action-desc';
        desc.textContent = INBOX_TOOLS[tool].desc;

        button.append(title, desc);
        button.addEventListener('click', () => sendToTool(tool, inboxFiles));
        return button;
    }));

    document.getElementById('inbox-idle').hidden = true;
    document.getElementById('inbox-choice').hidden = false;
    actions.firstElementChild.focus();
}

/**
 * Initialize the inbox
 */
function initInbox() {
    const inbox = document.getElementById('inbox');
    const input = document.getElementById('inbox-input');

    document.getElementById('inbox-browse').addEventListener('click', () => input.click());
    document.getElementById('inbox-cancel').addEventListener('click', () => {
        resetInbox();
        document.getElementById('inbox-browse').focus();
    });
    input.addEventListener('change', (e) => onInboxFiles(e.target.files));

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
        onInboxFiles(e.dataTransfer.files);
    });
}
