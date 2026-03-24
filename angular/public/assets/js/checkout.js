const API_BASE_URL = 'http://localhost:3000/api';

let concertData = null;
let selectionData = null;

// Load concert and selection data
async function loadCheckoutData() {
  // Get selection from sessionStorage
  const selectionJSON = sessionStorage.getItem('concertSelection');

  if (!selectionJSON) {
    showError('Ni podatkov o izbiri koncerta. Prosim izberite koncert.');
    return;
  }

  try {
    selectionData = JSON.parse(selectionJSON);

    // Fetch full concert details
    const response = await fetch(`${API_BASE_URL}/concerts/${selectionData.concertId}`);
    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || 'Koncert ni bil najden');
    }

    concertData = result.concert;
    renderCheckoutSummary();
  } catch (error) {
    console.error('Error loading checkout data:', error);
    showError('Napaka pri nalaganju podatkov: ' + error.message);
  }
}

// Render checkout summary
function renderCheckoutSummary() {
  const imageUrl =
    concertData.image && concertData.image.length > 0
      ? concertData.image[0]
      : '/img/concerts/default.jpg';

  const formattedDate = new Date(concertData.date).toLocaleDateString('sl-SI', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  // Find selected ticket type details
  const selectedTicket = concertData.ticketTypes.find((t) => t.type === selectionData.ticketType);
  const ticketPrice = selectedTicket ? selectedTicket.price : 0;

  // Find transport details if selected
  let transportInfo = '';
  let transportPrice = 0;
  let transportStopInfo = '';

  if (selectionData.transportLine && selectionData.transportLine !== '') {
    const transportIndex = parseInt(selectionData.transportLine);
    const transport = concertData.transportOptions[transportIndex];

    if (transport) {
      transportPrice = transport.price;
      transportInfo = transport.lineName;

      if (selectionData.transportStop) {
        const stop = transport.stops.find((s) => s.order === parseInt(selectionData.transportStop));
        if (stop) {
          transportStopInfo = `${stop.city} - ${stop.address}`;
        }
      }
    }
  }

  // Update concert info section
  document.querySelector('.card .d-flex').innerHTML = `
    <img
      src="${imageUrl}"
      alt="${concertData.title}"
      class="img-fluid rounded me-3"
      width="100"
      onerror="this.src='/img/concerts/default.jpg'"
    />
    <div>
      <h5 class="mb-1">${concertData.title}</h5>
      <p class="text-muted small mb-0">${concertData.venue.city}, ${concertData.venue.country} — ${formattedDate}</p>
      ${transportStopInfo ? `<p class="text-muted small mb-0">Vstopna točka: <strong>${transportStopInfo}</strong></p>` : ''}
      <p class="text-muted small mb-0">
        Vrsta vstopnice: <strong>${selectionData.ticketType.toUpperCase()}</strong>
        ${transportInfo ? ` + Prevoz: <strong>${transportInfo}</strong>` : ''}
      </p>
    </div>
  `;

  // Update quantity
  const quantityInput = document.getElementById('ticketQuantity');
  quantityInput.value = selectionData.quantity;
  quantityInput.max = selectedTicket ? selectedTicket.available : 10;

  // Calculate and display prices
  updatePrices(ticketPrice, transportPrice, selectionData.quantity);

  // Setup event listeners
  setupEventListeners(ticketPrice, transportPrice);
}

// Update prices
function updatePrices(ticketPrice, transportPrice, quantity, useLoyalty = false) {
  const processingFee = 3.0;
  const perTicketPrice = ticketPrice + transportPrice;
  const subtotal = perTicketPrice * quantity;
  const loyaltyDiscount = useLoyalty ? 6.0 : 0;
  const total = subtotal + processingFee - loyaltyDiscount;

  // Update price breakdown
  document.querySelector('.list-group').innerHTML = `
    <li class="list-group-item d-flex justify-content-between">
      <span>Cena vstopnice (${quantity}x €${ticketPrice.toFixed(2)})</span>
      <span>€${(ticketPrice * quantity).toFixed(2)}</span>
    </li>
    ${
      transportPrice > 0
        ? `
      <li class="list-group-item d-flex justify-content-between">
        <span>Prevoz (${quantity}x €${transportPrice.toFixed(2)})</span>
        <span>€${(transportPrice * quantity).toFixed(2)}</span>
      </li>
    `
        : ''
    }
    <li class="list-group-item d-flex justify-content-between">
      <span>Strošek obdelave</span>
      <span>€${processingFee.toFixed(2)}</span>
    </li>
    ${
      loyaltyDiscount > 0
        ? `
      <li class="list-group-item d-flex justify-content-between text-success">
        <span>Popust (točke zvestobe)</span>
        <span>-€${loyaltyDiscount.toFixed(2)}</span>
      </li>
    `
        : ''
    }
    <li class="list-group-item d-flex justify-content-between fw-bold">
      <span>Skupaj</span>
      <span id="totalPrice">€${total.toFixed(2)}</span>
    </li>
  `;
}

// Setup event listeners
function setupEventListeners(ticketPrice, transportPrice) {
  const quantityInput = document.getElementById('ticketQuantity');
  const loyaltyCheckbox = document.getElementById('useLoyalty');
  const checkoutForm = document.getElementById('checkoutForm');

  // Quantity change
  quantityInput.addEventListener('change', () => {
    const quantity = parseInt(quantityInput.value) || 1;
    const useLoyalty = loyaltyCheckbox.checked;
    updatePrices(ticketPrice, transportPrice, quantity, useLoyalty);

    // Update selection data
    selectionData.quantity = quantity;
    sessionStorage.setItem('concertSelection', JSON.stringify(selectionData));
  });

  // Loyalty checkbox
  loyaltyCheckbox.addEventListener('change', () => {
    const quantity = parseInt(quantityInput.value) || 1;
    updatePrices(ticketPrice, transportPrice, quantity, loyaltyCheckbox.checked);
  });

  // Form submission
  checkoutForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const activeTab = document.querySelector('.nav-link.active').id;
    const paymentMethod = activeTab === 'stripe-tab' ? 'card' : 'blockchain';

    // Validate terms checkbox
    const termsCheckbox =
      paymentMethod === 'card'
        ? document.getElementById('pogojiUporabeStripe')
        : document.getElementById('pogojiUporabeBlockchain');

    if (!termsCheckbox.checked) {
      alert('Prosim potrdite pogoje uporabe');
      return;
    }

    // Process payment
    await processPayment(paymentMethod);
  });
}

// Process payment
async function processPayment(method) {
  const quantity = parseInt(document.getElementById('ticketQuantity').value);
  const useLoyalty = document.getElementById('useLoyalty').checked;
  const totalPrice = document.getElementById('totalPrice').textContent;

  const paymentData = {
    concertId: selectionData.concertId,
    ticketType: selectionData.ticketType,
    quantity: quantity,
    transportLine: selectionData.transportLine || null,
    transportStop: selectionData.transportStop || null,
    paymentMethod: method,
    useLoyaltyPoints: useLoyalty,
    totalAmount: parseFloat(totalPrice.replace('€', '')),
  };

  console.log('Processing payment:', paymentData);

  // Simulate payment processing
  const submitButton = document.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  submitButton.textContent = 'Obdelovanje...';

  setTimeout(() => {
    // Clear session storage
    sessionStorage.removeItem('concertSelection');

    // Redirect to success page
    window.location.href = `payment_success.html?concert=${encodeURIComponent(concertData.title)}&quantity=${quantity}`;
  }, 2000);
}

// Show error message
function showError(message) {
  const container = document.querySelector('.container.py-5');
  container.innerHTML = `
    <div class="alert alert-danger">
      <i class="bi bi-exclamation-triangle"></i> ${message}
      <br><a href="concert_list.html" class="alert-link mt-2 d-inline-block">Nazaj na seznam koncertov</a>
    </div>
  `;
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  loadCheckoutData();
});
