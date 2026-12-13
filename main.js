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