/* ---------- settings ---------- */
const LAYER_EXTRA = 250;      // DA added for each layer that has a garniture
const DEPOSIT_RATE = 0.5;     // 50% deposit
const MIN_DAYS = 7;           // minimum days before the event


/* ---------- product info (from the URL, with defaults) ---------- */
// Example link from the menu page:
// details.html?forme=Rond&size=7%20cm%20(2%20%C3%A0%203%20parts)&price=1000
const params = new URLSearchParams(window.location.search);

const forme = params.get('forme') || 'Rond';
const size = params.get('size') || '7 cm (2 à 3 parts)';
const basePrice = Number(params.get('price')) || 1000;

const shortSize = size.split(' (')[0];   // "7 cm (2 à 3 parts)" -> "7 cm"


/* ---------- elements ---------- */
const formeEl = document.getElementById('Forme');
const sizeEl = document.getElementById('size');
const startingPriceEl = document.querySelector('.starting-price');

const totalPriceEl = document.getElementById('total-price');
const totalDetailsEl = document.getElementById('total-details');
const depositPriceEl = document.getElementById('deposit-price');

const messageInput = document.getElementById('message');
const dateInput = document.getElementById('event-date');
const dateError = document.getElementById('date-error');

const editBtn = document.querySelector('.edit-btn');
const deliveryBtn = document.querySelector('.delivery-button');


/* ---------- helpers ---------- */
function formatDA(amount) {
    // 1250 -> "1 250 DA"
    return amount.toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ') + ' DA';
}

function toInputDate(date) {
    // local date -> "YYYY-MM-DD" (toISOString() would shift the day in some timezones)
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getLayer(name) {
    const checked = document.querySelector(`input[name="${name}"]:checked`);

    if (!checked || checked.value === 'simple') {
        return { label: null, extra: 0 };
    }

    // <span>Noix + Chocolat tartiné <small>+250 DA</small></span>
    // the first child of the span is the text without the price
    const label = checked.nextElementSibling.firstChild.textContent.trim();
    return { label, extra: LAYER_EXTRA };
}


/* ---------- price calculation ---------- */
function updateSummary() {
    const layer1 = getLayer('couche1');
    const layer2 = getLayer('couche2');

    const total = basePrice + layer1.extra + layer2.extra;
    const deposit = Math.round(total * DEPOSIT_RATE);

    const details = [`Base ${shortSize} (${formatDA(basePrice)})`];

    if (layer1.label) {
        details.push(`Couche 1 ${layer1.label} (+${formatDA(layer1.extra)})`);
    }

    if (layer2.label) {
        details.push(`Couche 2 ${layer2.label} (+${formatDA(layer2.extra)})`);
    }

    totalPriceEl.textContent = formatDA(total);
    depositPriceEl.textContent = formatDA(deposit);
    totalDetailsEl.textContent = details.join(' + ');

    return { total, deposit, layer1, layer2 };
}


/* ---------- init ---------- */
formeEl.textContent = forme;
sizeEl.textContent = size;
startingPriceEl.textContent = formatDA(basePrice);

// earliest date = today + 7 days
const minDate = new Date();
minDate.setDate(minDate.getDate() + MIN_DAYS);
dateInput.min = toInputDate(minDate);

updateSummary();


/* ---------- events ---------- */
document.querySelectorAll('input[type="radio"]').forEach((radio) => {
    radio.addEventListener('change', updateSummary);
});

dateInput.addEventListener('input', () => {
    dateInput.classList.remove('invalid');
    dateError.hidden = true;
});

editBtn.addEventListener('click', () => {
    if (window.history.length > 1) {
        window.history.back();
    } else {
        window.location.href = 'index.html';
    }
});

deliveryBtn.addEventListener('click', () => {
    // the date is required and must respect the 7 days minimum
    if (!dateInput.value || dateInput.value < dateInput.min) {
        dateInput.classList.add('invalid');
        dateError.hidden = false;
        dateInput.focus();
        return;
    }

    const { total, deposit, layer1, layer2 } = updateSummary();

    const order = {
        forme,
        size,
        basePrice,
        layer1: layer1.label || 'Simple',
        layer2: layer2.label || 'Simple',
        message: messageInput.value.trim(),
        eventDate: dateInput.value,
        total,
        deposit
    };

    sessionStorage.setItem('delicioOrder', JSON.stringify(order));
    window.location.href = 'delivery.html';
});