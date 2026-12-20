const header = document.querySelector('header');
const stripe = header.querySelector('.stripe');
const nav = header.querySelector('nav');
const root = document.documentElement;

// 1. Give CSS the real heights (they change with screen size)
new ResizeObserver(() => {
    root.style.setProperty('--header-h', `${header.offsetHeight}px`);
    root.style.setProperty('--stripe-h', `${stripe.offsetHeight}px`);
    root.style.setProperty('--nav-h', `${nav.offsetHeight}px`);
}).observe(header);

// 2. Show / hide based on scroll direction
let lastY = window.scrollY;

window.addEventListener('scroll', () => {
    const y = Math.max(window.scrollY, 0); // iPhone bounce can go negative

    // ignore tiny movements, but never ignore reaching the very top
    if (y > 0 && Math.abs(y - lastY) < 5) return;

    const goingDown = y > lastY;

    header.classList.toggle('hide', goingDown && y > header.offsetHeight);
    header.classList.toggle('nav-only', !goingDown && y > 0);

    lastY = y;
}, { passive: true });

// 3. Hamburger menu
const menuButton = nav.querySelector('.menu-toggle');
const navLinks = nav.querySelector('.nav-links');

// only run the menu code on pages that have a menu (details page has none)
if (menuButton && navLinks) {

    function setMenu(open) {
        menuButton.setAttribute('aria-expanded', open);
        menuButton.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
        navLinks.classList.toggle('open', open);
    }

    menuButton.addEventListener('click', () => {
        setMenu(!navLinks.classList.contains('open'));
    });

    // close after choosing a link
    navLinks.addEventListener('click', (e) => {
        if (e.target.closest('a')) setMenu(false);
    });

    // close when clicking outside
    document.addEventListener('click', (e) => {
        if (!nav.contains(e.target)) setMenu(false);
    });

    // close with Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navLinks.classList.contains('open')) {
            setMenu(false);
            menuButton.focus();
        }
    });

    // close on scroll, so it doesn't stay open while the header hides
    window.addEventListener('scroll', () => setMenu(false), { passive: true });

}