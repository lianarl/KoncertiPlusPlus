const API_BASE_URL = 'http://localhost:3000/api';

let currentPage = 1;
let totalPages = 1;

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

// Truncate description to max length
function truncateText(text, maxLength = 150) {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

// Create concert card HTML
function createConcertCard(concert) {
  const imageUrl =
    concert.image && concert.image.length > 0 ? concert.image[0] : '/img/concerts/default.jpg';
  const concertDate = new Date(concert.date);
  const formattedDate = `${concert.venue.city} — ${concertDate.toLocaleDateString('sl-SI')}`;

  return `
    <div class="col-md-6 col-lg-4 concert-card">
      <div class="card shadow-sm border-0 h-100 text-center">
        <img
          src="${imageUrl}"
          class="card-img img-fluid mb-3 mx-auto mt-3"
          alt="${concert.title}"
          style="max-height: 200px; object-fit: cover;"
          onerror="this.src='/img/concerts/default.jpg'"
        />
        <div class="card-body d-flex flex-column">
          <h5 class="fw-semibold mb-1">${concert.title}</h5>
          <p class="text-muted small mb-0">${formattedDate}</p>
          <p class="text-muted small mb-2">
            ${truncateText(concert.description)}
          </p>
          <div class="mt-auto d-flex gap-2 flex-wrap">
            <a href="concert_detail.html?id=${concert._id}" class="btn btn-primary btn-sm w-100 mt-2">
              Podrobnosti & vstopnice
            </a>
          </div>
        </div>
      </div>
    </div>
  `;
}

// Load concerts from API
async function loadConcerts(page = 1) {
  const container = document.getElementById('concertsContainer');

  try {
    // Show loading spinner
    container.innerHTML = `
      <div class="col-12 text-center">
        <div class="spinner-border text-primary" role="status">
          <span class="visually-hidden">Nalaganje...</span>
        </div>
      </div>
    `;

    const response = await fetch(`${API_BASE_URL}/concerts?page=${page}&limit=12`);
    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || 'Napaka pri nalaganju koncertov');
    }

    const concerts = result.concerts || [];

    if (concerts.length === 0) {
      container.innerHTML = `
        <div class="col-12 text-center">
          <div class="alert alert-info">
            <i class="bi bi-info-circle"></i> Trenutno ni koncertov na voljo.
          </div>
        </div>
      `;
      return;
    }

    // Update pagination info
    if (result.pagination) {
      currentPage = result.pagination.page || 1;
      totalPages = result.pagination.pages || 1;
    }

    // Render concert cards
    container.innerHTML = concerts.map((concert) => createConcertCard(concert)).join('');

    // Update pagination
    updatePagination();
  } catch (error) {
    console.error('Error loading concerts:', error);
    container.innerHTML = `
      <div class="col-12 text-center">
        <div class="alert alert-danger">
          <i class="bi bi-exclamation-triangle"></i> Napaka pri nalaganju koncertov: ${error.message}
        </div>
      </div>
    `;
  }
}

// Update pagination buttons
function updatePagination() {
  const paginationList = document.querySelector('.pagination');

  let paginationHTML = '';

  // Previous button
  paginationHTML += `
    <li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
      <a class="page-link" href="#" data-page="${currentPage - 1}">Prejšnja</a>
    </li>
  `;

  // Page numbers
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
      paginationHTML += `
        <li class="page-item ${i === currentPage ? 'active' : ''}">
          <a class="page-link" href="#" data-page="${i}">${i}</a>
        </li>
      `;
    } else if (i === currentPage - 2 || i === currentPage + 2) {
      paginationHTML += `<li class="page-item disabled"><span class="page-link">...</span></li>`;
    }
  }

  // Next button
  paginationHTML += `
    <li class="page-item ${currentPage === totalPages ? 'disabled' : ''}">
      <a class="page-link" href="#" data-page="${currentPage + 1}">Naslednja</a>
    </li>
  `;

  paginationList.innerHTML = paginationHTML;

  // Add click handlers
  paginationList.querySelectorAll('a.page-link').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const page = parseInt(e.target.dataset.page);
      if (page && page !== currentPage) {
        loadConcerts(page);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  });
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  loadConcerts();
});
