/*  product info (from the URL, with defaults) */

const params = new URLSearchParams(window.location.search);

const SHAPES = {
    rond: 'Rond',
    rectangulaire: 'Rectangulaire',
    carre: 'Carré'
};

const SIZES = {
    7:  { label: '7 cm (2 à 3 parts)',    price: 1000, layer: 250 },
    12: { label: '12 cm (5 à 7 parts)',   price: 2000, layer: 300 },
    16: { label: '16 cm (11 à 13 parts)', price: 3000, layer: 500 },
    21: { label: '21 cm (15 à 18 parts)', price: 4500, layer: 750 },
    26: { label: '26 cm (21 à 23 parts)', price: 6000, layer: 950 },
    31: { label: '31 cm (26 à 28 parts)', price: 7500, layer: 1100 }
};
/* ---------- current choice (shape + size) ---------- */
let shapeKey = SHAPES[params.get('shape')] ? params.get('shape') : 'rond';
let sizeKey = SIZES[params.get('size')] ? params.get('size') : '7';

let forme, size, basePrice, shortSize, layerExtra;

function readChoice() {
    forme = SHAPES[shapeKey];
    size = SIZES[sizeKey].label;
    basePrice = SIZES[sizeKey].price;
    layerExtra = SIZES[sizeKey].layer;
    shortSize = size.split(' (')[0];
}

readChoice();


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

const editDialog = document.getElementById('edit-dialog');
const shapeOptions = document.getElementById('shape-options');
const sizeOptions = document.getElementById('size-options');
const applyBtn = document.getElementById('dialog-apply');
const cancelBtn = document.getElementById('dialog-cancel');


/* ---------- helpers ---------- */
function toInputDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function getLayer(name) {
    const checked = document.querySelector(`input[name="${name}"]:checked`);

    if (!checked || checked.value === 'simple') {
        return { label: null, extra: 0, value: 'simple' };
    }

    const label = checked.nextElementSibling.firstChild.textContent.trim();
    return { label, extra: layerExtra, value: checked.value };
}

// coming back from the delivery page (?edit=1): put the old choices back
function restoreOrder() {
    if (params.get('edit') !== '1') return;

    let saved = null;

    try {
        saved = JSON.parse(sessionStorage.getItem('delicioOrder'));
    } catch {
        return;
    }

    if (!saved) return;

    [['couche1', saved.layer1Value], ['couche2', saved.layer2Value]].forEach(([name, value]) => {
        const radio = document.querySelector(`input[name="${name}"][value="${value}"]`);
        if (radio) radio.checked = true;
    });

    messageInput.value = saved.message || '';

    // keep the old date only if it is still allowed
    if (saved.eventDate && saved.eventDate >= dateInput.min) {
        dateInput.value = saved.eventDate;
    }
}

// the two layers must match: both simple, or both customized
function syncLayers(changedRadio) {
    const otherName = changedRadio.name === 'couche1' ? 'couche2' : 'couche1';
    const other = document.querySelector(`input[name="${otherName}"]:checked`);

    const changedIsSimple = changedRadio.value === 'simple';
    const otherIsSimple = other.value === 'simple';

    if (changedIsSimple === otherIsSimple) return;

   const targetValue = changedIsSimple ? 'simple' : changedRadio.value;
    document.querySelector(`input[name="${otherName}"][value="${targetValue}"]`).checked = true;
}

// builds the radio cards inside the dialog from SHAPES / SIZES
function buildOptions(container, name, items, selectedKey) {
    container.innerHTML = '';

    Object.entries(items).forEach(([key, item]) => {
        const isShape = typeof item === 'string';

        const label = document.createElement('label');

        const input = document.createElement('input');
        input.type = 'radio';
        input.name = name;
        input.value = key;
        input.checked = key === selectedKey;

        const span = document.createElement('span');
        span.textContent = isShape ? item : item.label;

        if (!isShape && item.price > 0) {
            const small = document.createElement('small');
            small.textContent = formatDA(item.price);
            span.append(' ', small);
        }

        label.append(input, span);
        container.append(label);
    });
}

// closes the dialog with an animation
function closeDialog() {
    if (!editDialog.open || editDialog.classList.contains('closing')) return;

    // no animation for people who turned it off
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        editDialog.close();
        return;
    }

    editDialog.classList.add('closing');

    editDialog.addEventListener('animationend', () => {
        editDialog.classList.remove('closing');
        editDialog.close();
    }, { once: true });
}

// restarts the fade-in on an element
function bump(el) {
    el.classList.remove('bump');
    void el.offsetWidth;   // forces the browser to restart the animation
    el.classList.add('bump');
}

/* ---------- display ---------- */
function renderChoice() {
    formeEl.textContent = forme;
    sizeEl.textContent = size;
    startingPriceEl.textContent = formatDA(basePrice);

    // the price under each filling depends on the size
    document.querySelectorAll('[data-layer-extra]').forEach((el) => {
        el.textContent = `+${formatDA(layerExtra)}`;
    });
}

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
renderChoice();

// earliest date = today + 7 days
const minDate = new Date();
minDate.setDate(minDate.getDate() + MIN_DAYS);
dateInput.min = toInputDate(minDate);

restoreOrder();

updateSummary();


/* ---------- events ---------- */
// only the layer radios (not the ones inside the dialog)
document.querySelectorAll('.choices input[type="radio"]').forEach((radio) => {
    radio.addEventListener('change', () => {
        syncLayers(radio);
        updateSummary();
    });});

dateInput.addEventListener('input', () => {
    dateInput.classList.remove('invalid');
    dateError.hidden = true;
});

/* pen button: open the dialog with the current choice selected */
editBtn.addEventListener('click', () => {
    buildOptions(shapeOptions, 'edit-shape', SHAPES, shapeKey);
    buildOptions(sizeOptions, 'edit-size', SIZES, sizeKey);
    editDialog.showModal();
});

cancelBtn.addEventListener('click', closeDialog);

// Escape key: use our animated close instead of the instant one
editDialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    closeDialog();
});

// click on the dark backdrop closes it
editDialog.addEventListener('click', (e) => {
    if (e.target === editDialog) {
        closeDialog();
    }
});

applyBtn.addEventListener('click', () => {
    const newShape = editDialog.querySelector('input[name="edit-shape"]:checked');
    const newSize = editDialog.querySelector('input[name="edit-size"]:checked');

    if (newShape) shapeKey = newShape.value;
    if (newSize) sizeKey = newSize.value;

    readChoice();
    renderChoice();
    updateSummary();

    [formeEl, sizeEl, startingPriceEl, totalPriceEl, depositPriceEl].forEach(bump);

    // keep the choice if the page is refreshed
    const url = new URL(window.location.href);
    url.searchParams.set('shape', shapeKey);
    url.searchParams.set('size', sizeKey);
    window.history.replaceState(null, '', url);

    closeDialog();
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
        shapeKey,
        sizeKey,
        basePrice,
        layerExtra,
        layer1: layer1.label || 'Simple',
        layer2: layer2.label || 'Simple',
        layer1Value: layer1.value,
        layer2Value: layer2.value,
        message: messageInput.value.trim(),
        eventDate: dateInput.value,
        total,
        deposit
    };

    try {
        sessionStorage.setItem('delicioOrder', JSON.stringify(order));
    } catch {
        alert('Votre navigateur bloque l’enregistrement de la commande. Ouvrez le site dans Chrome ou Safari, ou contactez-nous sur WhatsApp.');
        return;
    }

    window.location.href = 'delivery.html';
});