/*  the ONLY place to edit prices and her number  */
const LAYER_EXTRA = 250;
const DEPOSIT_RATE = 0.5;
const MIN_DAYS = 7;
const DELIVERY_FEE = 300;
const WHATSAPP_NUMBER = '213557364078';

function formatDA(amount) {
    return amount.toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ') + ' DA';
}

/*  fill the texts that show these values  */
document.querySelectorAll('[data-layer-extra]').forEach((el) => {
    el.textContent = `+${formatDA(LAYER_EXTRA)}`;
});

document.querySelectorAll('[data-delivery-fee]').forEach((el) => {
    el.textContent = formatDA(DELIVERY_FEE);
});

document.querySelectorAll('[data-whatsapp]').forEach((el) => {
    el.href = `https://wa.me/${WHATSAPP_NUMBER}`;
});