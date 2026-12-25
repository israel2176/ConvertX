/**
 * Tab switching functionality
 * - ARIA tabs pattern with roving tabindex and arrow-key navigation
 * - Deep links (#trim, #pdf-compress, ...)
 * - Animated with the View Transition API where available
 */

/**
 * Activate a tab and its panel
 * @param {HTMLElement} btn - The tab button to activate
 * @param {Object} [opts]
 * @param {boolean} [opts.focus] - Move focus to the tab
 * @param {boolean} [opts.updateHash] - Reflect the tab in the URL
 */
function activateTab(btn, opts = {}) {
    if (!btn || btn.classList.contains('active')) return;

    const apply = () => {
        document.querySelectorAll('.tab-btn').forEach(b => {
            const selected = b === btn;
            b.classList.toggle('active', selected);
            b.setAttribute('aria-selected', String(selected));
            b.tabIndex = selected ? 0 : -1;
        });
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        document.getElementById(btn.dataset.tab + '-tab').classList.add('active');
    };

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (document.startViewTransition && !reduceMotion) {
        document.startViewTransition(apply);
    } else {
        apply();
    }

    if (opts.focus) btn.focus();
    btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });

    if (opts.updateHash !== false) {
        history.replaceState(null, '', '#' + btn.dataset.tab);
    }
}

/**
 * Initialize tab switching
 */
function initTabs() {
    const tabs = Array.from(document.querySelectorAll('.tab-btn'));
    const isRtl = getComputedStyle(document.documentElement).direction === 'rtl';

    tabs.forEach((btn, index) => {
        btn.addEventListener('click', () => activateTab(btn));

        btn.addEventListener('keydown', (e) => {
            let target = null;
            const next = tabs[(index + 1) % tabs.length];
            const prev = tabs[(index - 1 + tabs.length) % tabs.length];

            if (e.key === 'ArrowLeft') target = isRtl ? next : prev;
            else if (e.key === 'ArrowRight') target = isRtl ? prev : next;
            else if (e.key === 'Home') target = tabs[0];
            else if (e.key === 'End') target = tabs[tabs.length - 1];

            if (target) {
                e.preventDefault();
                activateTab(target, { focus: true });
            }
        });
    });

    const fromHash = () => {
        const btn = tabs.find(b => b.dataset.tab === location.hash.slice(1));
        if (btn) activateTab(btn, { updateHash: false });
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
}
