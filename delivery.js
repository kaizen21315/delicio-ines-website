/*  settings  */
const WHATSAPP_NUMBER = '213557364078';   // international format, no + and no leading 0

// fee: a number in DA, or null while the price is not decided ("À confirmer")
const DELIVERY_POINTS = {
    'la-tour':    { label: 'La Tour Tizi Ouzou',    fee: 300 },
    'ath-douala': { label: 'Ath Douala Tizi Ouzou', fee: 300 }
};


/* ---------- the order saved by the details page ---------- */
let order = null;

try {
    order = JSON.parse(sessionStorage.getItem('delicioOrder'));
} catch {
    order = null;
}

// no order (page opened directly) or an old format: go back and start again
if (!order || order.layerExtra === undefined) {
    window.location.replace('details.html');
}


/* ---------- elements ---------- */
const backLink = document.getElementById('back-link');
const editLink = document.getElementById('edit-link');

const nameInput = document.getElementById('fullname');
const phoneInput = document.getElementById('phone');
const nameError = document.getElementById('name-error');
const phoneError = document.getElementById('phone-error');

const modeInputs = document.querySelectorAll('input[name="mode"]');
const pointsBox = document.getElementById('delivery-points');
const pointOptions = document.getElementById('point-options');

const recapTitle = document.getElementById('recap-title');
const recapLines = document.getElementById('recap-lines');
const recapMeta = document.getElementById('recap-meta');
const subtotalEl = document.getElementById('subtotal');
const feeTextEl = document.getElementById('fee-text');

const depositPriceEl = document.getElementById('deposit-price');
const totalPriceEl = document.getElementById('total-price');
const totalNoteEl = document.getElementById('total-note');
const confirmBtn = document.getElementById('confirm-btn');


/* ---------- helpers ---------- */
function formatDA(amount) {
    return amount.toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ') + ' DA';
}

// "2026-12-28" -> "28 décembre" (the year is added only if it is not this year)
function formatDate(isoDate) {
    const [year, month, day] = isoDate.split('-').map(Number);
    const options = { day: 'numeric', month: 'long' };

    if (year !== new Date().getFullYear()) options.year = 'numeric';

    return new Date(year, month - 1, day).toLocaleDateString('fr-FR', options);
}

// restarts the fade-in on an element (same trick as the details page)
function bump(el) {
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
}

function getMode() {
    return document.querySelector('input[name="mode"]:checked').value;
}

function getPointKey() {
    const checked = document.querySelector('input[name="point"]:checked');
    return checked ? checked.value : Object.keys(DELIVERY_POINTS)[0];
}

// builds the delivery point cards (they reuse the .grid label style)
function buildPoints() {
    pointOptions.innerHTML = '';

    Object.entries(DELIVERY_POINTS).forEach(([key, point], index) => {
        const label = document.createElement('label');

        const input = document.createElement('input');
        input.type = 'radio';
        input.name = 'point';
        input.value = key;
        input.checked = index === 0;

        const span = document.createElement('span');
        span.textContent = point.label;

        if (point.fee !== null) {
            const small = document.createElement('small');
            small.textContent = formatDA(point.fee);
            span.append(' ', small);
        }

        label.append(input, span);
        pointOptions.append(label);
    });
}

// what the customer pays for the trip: text for the recap + amount for the total
function getFee() {
    if (getMode() === 'pickup') {
        return { text: 'Gratuit', amount: 0, note: 'Retrait gratuit à l’atelier' };
    }

    const point = DELIVERY_POINTS[getPointKey()];

    if (point.fee === null) {
        return {
            text: 'À confirmer selon point de livraison',
            amount: 0,
            note: 'Hors frais de livraison éventuels'
        };
    }

    return {
        text: `+ ${formatDA(point.fee)}`,
        amount: point.fee,
        note: `Livraison incluse (${point.label})`
    };
}

function addLine(text, price) {
    const li = document.createElement('li');
    const left = document.createElement('span');
    const right = document.createElement('span');

    left.textContent = text;
    right.textContent = price;

    li.append(left, right);
    recapLines.append(li);
}


/* ---------- display ---------- */
// the part of the recap that never changes on this page
function renderOrder() {
    const shortSize = order.size.split(' (')[0];
    const layers = [
        { number: 1, label: order.layer1 },
        { number: 2, label: order.layer2 }
    ];

    recapTitle.textContent = `Gâteau Personnalisé • ${order.forme} ${shortSize}`;

    recapLines.innerHTML = '';
    addLine(`Base : ${order.forme} ${shortSize}`, formatDA(order.basePrice));

    layers.forEach(({ number, label }) => {
        if (label === 'Simple') {
            addLine(`Couche ${number} : Simple (Crème légère)`, 'Inclus');
        } else {
            addLine(`Couche ${number} : ${label}`, `+${formatDA(order.layerExtra)}`);
        }
    });

    const meta = [`Date : ${formatDate(order.eventDate)}`];
    if (order.message) meta.push(`Message : « ${order.message} »`);
    recapMeta.textContent = meta.join(' • ');

    subtotalEl.textContent = formatDA(order.total);
    depositPriceEl.textContent = formatDA(order.deposit);

    // the way back keeps shape + size, and ?edit=1 brings the rest back
    const backUrl = `details.html?shape=${order.shapeKey}&size=${order.sizeKey}&edit=1`;
    backLink.href = backUrl;
    editLink.href = backUrl;
}

// the part that depends on delivery / pickup
function renderFee(animate) {
    const fee = getFee();

    feeTextEl.textContent = fee.text;
    totalPriceEl.textContent = formatDA(order.total + fee.amount);
    totalNoteEl.textContent = fee.note;

    pointsBox.hidden = getMode() === 'pickup';

    if (animate) [feeTextEl, totalPriceEl].forEach(bump);
}


/* ---------- validation ---------- */
// Algerian mobile: 5 / 6 / 7 + 8 digits, with any of these starts:
// 0557…  |  +213557…  |  +2130557…  |  (213)0557…  |  00213557…
function cleanPhone(value) {
    const digits = value.replace(/[\s.\-()]/g, '');
    const match = digits.match(/^(?:\+?213|00213)?0?([567]\d{8})$/);

    return match ? '0' + match[1] : null;
}

function showError(input, errorEl) {
    input.classList.add('invalid');
    errorEl.hidden = false;
}

function clearError(input, errorEl) {
    input.classList.remove('invalid');
    errorEl.hidden = true;
}

function validate() {
    const name = nameInput.value.trim();
    const phone = cleanPhone(phoneInput.value);
    let firstInvalid = null;

    // two words at least: first name + last name
    if (!/\S+\s+\S+/.test(name)) {
        showError(nameInput, nameError);
        firstInvalid = nameInput;
    }

    if (!phone) {
        showError(phoneInput, phoneError);
        firstInvalid = firstInvalid || phoneInput;
    }

    if (firstInvalid) {
        firstInvalid.focus();
        return null;
    }

    return { name, phone };
}


/* ---------- WhatsApp message ---------- */
function buildMessage(customer) {
    const shortSize = order.size.split(' (')[0];
    const fee = getFee();
    const mode = getMode();

    const lines = [
        '*Nouvelle commande - Délicio Ines*',
        '',
        `*Client :* ${customer.name}`,
        `*Téléphone :* ${customer.phone}`,
        ''
    ];

    if (mode === 'delivery') {
        lines.push(`*Livraison :* ${DELIVERY_POINTS[getPointKey()].label}`);
    } else {
        lines.push('*Retrait à l’atelier* (Tizi Ouzou)');
    }

    lines.push(
        '',
        `*Gâteau :* ${order.forme} ${shortSize}`,
        `- Base : ${formatDA(order.basePrice)}`,
        `- Couche 1 : ${order.layer1 === 'Simple' ? 'Simple (Crème légère)' : `${order.layer1} (+${formatDA(order.layerExtra)})`}`,
        `- Couche 2 : ${order.layer2 === 'Simple' ? 'Simple (Crème légère)' : `${order.layer2} (+${formatDA(order.layerExtra)})`}`,
        `- Date : ${formatDate(order.eventDate)}`
    );

    if (order.message) lines.push(`- Message : « ${order.message} »`);

    lines.push(
        '',
        `*Sous-total :* ${formatDA(order.total)}`,
        `*Livraison :* ${fee.text}`,
        `*Total estimé :* ${formatDA(order.total + fee.amount)}`,
        `*Acompte (50%) :* ${formatDA(order.deposit)}`
    );

    return lines.join('\n');
}


/* ---------- init ---------- */
// (if the order is missing we are already leaving the page)
if (order && order.layerExtra !== undefined) {
    buildPoints();
    renderOrder();
    renderFee();

    modeInputs.forEach((input) => {
        input.addEventListener('change', () => renderFee(true));
    });

    pointOptions.addEventListener('change', () => renderFee(true));

    nameInput.addEventListener('input', () => clearError(nameInput, nameError));
    phoneInput.addEventListener('input', () => clearError(phoneInput, phoneError));

    confirmBtn.addEventListener('click', () => {
        const customer = validate();
        if (!customer) return;

        const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildMessage(customer))}`;
        window.open(url, '_blank', 'noopener');
    });
}