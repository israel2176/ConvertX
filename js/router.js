/**
 * View router
 * The app is a home screen plus one full workspace per tool. The current
 * view lives in the URL hash (#media, #trim, ...), so tools are linkable
 * and the browser back button works.
 */

const VIEW_TITLES = {
    'home': 'ConvertX - המרת קבצים חכמה',
    'media': 'המרת מדיה - ConvertX',
    'trim': 'חיתוך מדיה - ConvertX',
    'img-to-pdf': 'תמונות ל-PDF - ConvertX',
    'pdf-to-img': 'PDF לתמונות - ConvertX',
    'pdf-compress': 'דחיסת PDF - ConvertX'
};

let currentView = null;

/**
 * Resolve the view named by the current URL hash
 * @returns {string} A key of VIEW_TITLES
 */
function viewFromHash() {
    const name = location.hash.slice(1);
    return Object.hasOwn(VIEW_TITLES, name) ? name : 'home';
}

/**
 * Show a view
 * @param {string} name - A key of VIEW_TITLES
 * @param {boolean} [isInitial] - First render: no animation, no focus move
 */
function showView(name, isInitial = false) {
    if (name === currentView) return;
    currentView = name;

    const apply = () => {
        document.querySelectorAll('.view').forEach(view => {
            view.classList.toggle('active', view.dataset.view === name);
        });
        document.querySelectorAll('[data-nav]').forEach(link => {
            if (link.dataset.nav === name) {
                link.setAttribute('aria-current', 'page');
            } else {
                link.removeAttribute('aria-current');
            }
        });
        document.title = VIEW_TITLES[name];
        window.scrollTo(0, 0);

        if (!isInitial) {
            // Move focus to the new view's heading so keyboard and screen
            // reader users land in the right place.
            const heading = document.getElementById('title-' + name);
            if (heading) heading.focus({ preventScroll: true });
        }
    };

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isInitial || !document.startViewTransition || reduceMotion) {
        apply();
    } else {
        document.startViewTransition(apply);
    }

}

/**
 * Navigate to a view
 * @param {string} name - A key of VIEW_TITLES
 */
function navigateTo(name) {
    const hash = '#' + name;
    if (location.hash === hash) {
        showView(name);
    } else {
        location.hash = hash;
    }
}

/**
 * Initialize routing
 */
function initRouter() {
    showView(viewFromHash(), true);
    window.addEventListener('hashchange', () => showView(viewFromHash()));
}
