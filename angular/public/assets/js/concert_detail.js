const API_BASE_URL = 'http://localhost:3000/api';

let currentConcert = null;

// Get concert ID from URL
function getConcertIdFromURL() {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get('id');
}

// Format date to readable format
function formatDate(dateString) {
  const date = new Date(dateString);
  const options = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  };
  return date.toLocaleDateString('sl-SI', options);
}

// Calculate total available tickets
function getTotalAvailableTickets(ticketTypes) {
  return ticketTypes.reduce((sum, ticket) => sum + ticket.available, 0);
}

// Load concert details
async function loadConcertDetails() {
  const concertId = getConcertIdFromURL();
  const container = document.getElementById('concertDetailContainer');

  if (!concertId) {
    container.innerHTML = `
      <div class="alert alert-warning">
        <i class="bi bi-exclamation-triangle"></i> ID koncerta ni bil najden v URL-ju.
        <a href="concert_list.html" class="alert-link">Nazaj na seznam koncertov</a>
      </div>
    `;
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/concerts/${concertId}`);
    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || 'Koncert ni bil najden');
    }

    currentConcert = result.concert;
    renderConcertDetail(currentConcert);
  } catch (error) {
    console.error('Error loading concert:', error);
    container.innerHTML = `
      <div class="alert alert-danger">
        <i class="bi bi-exclamation-triangle"></i> Napaka pri nalaganju koncerta: ${error.message}
        <br><a href="concert_list.html" class="alert-link mt-2 d-inline-block">Nazaj na seznam koncertov</a>
      </div>
    `;
  }
}

// Render concert detail page
function renderConcertDetail(concert) {
  const container = document.getElementById('concertDetailContainer');
  const imageUrl =
    concert.image && concert.image.length > 0 ? concert.image[0] : '/img/concerts/default.jpg';
  const totalTickets = getTotalAvailableTickets(concert.ticketTypes || []);
  const formattedDate = formatDate(concert.date);

  container.innerHTML = `
    <!-- Concert Overview -->
    <div class="row align-items-center mb-4">
      <div class="col-md-6">
        <img
          src="${imageUrl}"
          alt="${concert.title}"
          class="img-fluid rounded shadow-sm"
          style="max-height: 400px; object-fit: cover; width: 100%;"
          onerror="this.src='/img/concerts/default.jpg'"
        />
      </div>
      <div class="col-md-6">
        <h2 class="fw-bold mb-2">${concert.title}</h2>
        <p class="text-muted mb-2">📍 ${concert.venue.city}, ${concert.venue.country}</p>
        <p class="text-muted mb-2">📅 Datum: ${formattedDate}</p>
        <p class="text-muted mb-2">🎵 Žanr: ${concert.genre.join(', ')}</p>
        <p class="text-muted mb-3">💺 Preostala mesta: <strong>${totalTickets}</strong></p>
        <p class="badge bg-${getStatusBadgeClass(concert.status)} mb-3">${getStatusText(concert.status)}</p>

        <div class="mt-4 d-flex flex-wrap gap-2">
          <button class="btn btn-primary" onclick="scrollToArrangement()">Kupi vstopnico</button>
          <button class="btn btn-outline-secondary">Dodaj med priljubljene</button>
        </div>
      </div>
    </div>

    <!-- Description -->
    <section class="mb-4">
      <h4 class="fw-bold mb-3">Opis</h4>
      <p>${concert.description}</p>
    </section>

    <!-- Program -->
    <section class="mb-4">
      <h4 class="fw-bold mb-3">Program</h4>
      <p>${concert.program}</p>
    </section>

    <!-- Venue Details -->
    <section class="mb-4">
      <h4 class="fw-bold mb-3">Lokacija</h4>
      <p class="mb-1"><strong>${concert.venue.name}</strong></p>
      <p class="mb-1">${concert.venue.address}</p>
      <p class="mb-3">${concert.venue.city}, ${concert.venue.country}</p>
      ${renderMap(concert.venue.coordinates)}
    </section>

    <!-- Ticket Selection -->
    <section class="mb-5" id="arrangementSection">
      <h4 class="fw-bold mb-3">Izbira vstopnice</h4>
      <form id="arrangementForm" class="card border-0 shadow-sm p-4 bg-white">
        <div class="row g-3">
          <!-- Ticket Type -->
          <div class="col-md-6">
            <label class="form-label fw-semibold">Vrsta vstopnice *</label>
            <select class="form-select" id="ticketType" required>
              <option value="">Izberi...</option>
              ${concert.ticketTypes
                .map(
                  (ticket) => `
                <option value="${ticket.type}" data-price="${ticket.price}" data-available="${ticket.available}">
                  ${ticket.type.toUpperCase()} - €${ticket.price.toFixed(2)} (${ticket.available} razpoložljivih)
                </option>
              `,
                )
                .join('')}
            </select>
          </div>

          <!-- Quantity -->
          <div class="col-md-3">
            <label class="form-label fw-semibold">Količina *</label>
            <input type="number" class="form-control" id="quantity" min="1" max="10" value="1" required />
          </div>

          <!-- Total Price -->
          <div class="col-md-3">
            <label class="form-label fw-semibold">Skupaj</label>
            <div class="form-control bg-light fw-bold" id="totalPrice">€0.00</div>
          </div>

          <!-- Transport Options -->
          ${
            concert.transportOptions && concert.transportOptions.length > 0
              ? `
            <div class="col-12">
              <hr>
              <h5 class="fw-bold mb-3">Dodaj prevoz (opcijsko)</h5>
            </div>
            <div class="col-md-6">
              <label class="form-label fw-semibold">Prevozna linija</label>
              <select class="form-select" id="transportLine">
                <option value="">Brez prevoza</option>
                ${concert.transportOptions
                  .map(
                    (transport, index) => `
                  <option value="${index}" data-price="${transport.price}" data-available="${transport.available}">
                    ${transport.lineName} - €${transport.price.toFixed(2)} (${transport.available} razpoložljivih)
                  </option>
                `,
                  )
                  .join('')}
              </select>
            </div>
            <div class="col-md-6" id="transportStopsContainer" style="display: none;">
              <label class="form-label fw-semibold">Postaja</label>
              <select class="form-select" id="transportStop">
                <option value="">Izberi postajo...</option>
              </select>
            </div>
          `
              : ''
          }

          <!-- Submit Button -->
          <div class="col-12 text-center mt-4">
            <button type="submit" class="btn btn-primary btn-lg px-5">Nadaljuj na plačilo</button>
          </div>
        </div>
      </form>
    </section>

    <!-- Latest Concerts -->
    <div id="latestConcertsContainer"></div>
  `;

  // Setup form handlers
  setupFormHandlers();

  // Load latest concerts
  loadLatestConcerts();
}

// Setup form event handlers
function setupFormHandlers() {
  const ticketTypeSelect = document.getElementById('ticketType');
  const quantityInput = document.getElementById('quantity');
  const transportLineSelect = document.getElementById('transportLine');
  const form = document.getElementById('arrangementForm');

  // Update total price when selections change
  [ticketTypeSelect, quantityInput, transportLineSelect].forEach((element) => {
    if (element) {
      element.addEventListener('change', updateTotalPrice);
    }
  });

  // Handle transport line selection
  if (transportLineSelect) {
    transportLineSelect.addEventListener('change', (e) => {
      const selectedIndex = e.target.value;
      const stopsContainer = document.getElementById('transportStopsContainer');
      const stopSelect = document.getElementById('transportStop');

      if (selectedIndex !== '') {
        const transport = currentConcert.transportOptions[selectedIndex];
        stopsContainer.style.display = 'block';

        stopSelect.innerHTML =
          '<option value="">Izberi postajo...</option>' +
          transport.stops
            .map(
              (stop) => `
            <option value="${stop.order}">
              ${stop.city} - ${stop.address} (${new Date(stop.departureTime).toLocaleTimeString('sl-SI', { hour: '2-digit', minute: '2-digit' })})
            </option>
          `,
            )
            .join('');
      } else {
        stopsContainer.style.display = 'none';
      }

      updateTotalPrice();
    });
  }

  // Handle form submission
  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const ticketType = ticketTypeSelect.value;
    const quantity = parseInt(quantityInput.value);

    if (!ticketType) {
      alert('Prosim izberite tip vstopnice');
      return;
    }

    // Validate transport stop selection if transport is chosen
    const transportLine = transportLineSelect ? transportLineSelect.value : '';
    const transportStop = document.getElementById('transportStop');

    if (transportLine && transportStop && !transportStop.value) {
      alert('Prosim izberite postajo za izbrani prevoz');
      return;
    }

    // Store selection in session storage and redirect to checkout
    const selection = {
      concertId: currentConcert._id,
      concertTitle: currentConcert.title,
      ticketType: ticketType,
      quantity: quantity,
      transportLine: transportLine || null,
      transportStop: transportLine && transportStop ? transportStop.value : null,
      totalPrice: document.getElementById('totalPrice').textContent,
    };

    sessionStorage.setItem('concertSelection', JSON.stringify(selection));
    window.location.href = 'checkout.html';
  });
}

// Update total price based on selections
function updateTotalPrice() {
  const ticketTypeSelect = document.getElementById('ticketType');
  const quantityInput = document.getElementById('quantity');
  const transportLineSelect = document.getElementById('transportLine');
  const totalPriceDiv = document.getElementById('totalPrice');

  let total = 0;
  const quantity = parseInt(quantityInput.value) || 1;

  // Add ticket price
  if (ticketTypeSelect.value) {
    const selectedOption = ticketTypeSelect.options[ticketTypeSelect.selectedIndex];
    const ticketPrice = parseFloat(selectedOption.dataset.price || 0);
    total += ticketPrice * quantity;
  }

  // Add transport price
  if (transportLineSelect && transportLineSelect.value) {
    const selectedOption = transportLineSelect.options[transportLineSelect.selectedIndex];
    const transportPrice = parseFloat(selectedOption.dataset.price || 0);
    total += transportPrice * quantity;
  }

  totalPriceDiv.textContent = `€${total.toFixed(2)}`;
}

// Helper functions
function getStatusBadgeClass(status) {
  const classes = {
    active: 'success',
    cancelled: 'danger',
    'sold-out': 'warning',
    past: 'secondary',
  };
  return classes[status] || 'secondary';
}

function getStatusText(status) {
  const texts = {
    active: 'Aktiven',
    cancelled: 'Preklican',
    'sold-out': 'Razprodano',
    past: 'Preteklo',
  };
  return texts[status] || status;
}

function renderMap(coordinates) {
  return `
    <div class="ratio ratio-16x9">
      <iframe
        src="https://maps.google.com/maps?q=${coordinates.lat},${coordinates.lng}&hl=sl&z=14&output=embed"
        style="border:0;"
        allowfullscreen=""
        loading="lazy"
        referrerpolicy="no-referrer-when-downgrade">
      </iframe>
    </div>
  `;
}

function scrollToArrangement() {
  document.getElementById('arrangementSection').scrollIntoView({ behavior: 'smooth' });
}

// Load latest concerts for recommendations
async function loadLatestConcerts() {
  try {
    const response = await fetch(`${API_BASE_URL}/concerts?limit=3&sort=-createdAt`);
    const result = await response.json();

    if (result.success && result.concerts && result.concerts.length > 0) {
      renderLatestConcerts(result.concerts.filter((c) => c._id !== currentConcert._id).slice(0, 3));
    }
  } catch (error) {
    console.error('Error loading latest concerts:', error);
  }
}

// Render latest concerts section
function renderLatestConcerts(concerts) {
  const container = document.getElementById('latestConcertsContainer');
  if (!container || concerts.length === 0) return;

  container.innerHTML = `
    <section class="mb-5">
      <h4 class="fw-bold mb-3">Najnovejši koncerti</h4>
      <div class="row g-4">
        ${concerts.map((concert) => createConcertCard(concert)).join('')}
      </div>
    </section>
  `;
}

// Create concert card HTML
function createConcertCard(concert) {
  const imageUrl =
    concert.image && concert.image.length > 0 ? concert.image[0] : '/img/concerts/default.jpg';
  const formattedDate = new Date(concert.date).toLocaleDateString('sl-SI', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return `
    <div class="col-md-6 col-lg-4">
      <div class="card shadow-sm border-0 h-100">
        <img
          src="${imageUrl}"
          class="card-img-top"
          alt="${concert.title}"
          style="height: 200px; object-fit: cover;"
          onerror="this.src='/img/concerts/default.jpg'"
        />
        <div class="card-body d-flex flex-column">
          <h6 class="fw-semibold mb-1">${concert.title}</h6>
          <p class="text-muted small mb-3">${concert.venue.city} — ${formattedDate}</p>
          <a href="concert_detail.html?id=${concert._id}" class="btn btn-primary btn-sm mt-auto">Poglej podrobnosti</a>
        </div>
      </div>
    </div>
  `;
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  loadConcertDetails();
});
