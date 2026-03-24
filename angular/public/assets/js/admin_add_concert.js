const API_BASE_URL = 'http://localhost:3000/api';

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('addConcertForm');
  const addTicketTypeBtn = document.getElementById('addTicketTypeBtn');
  const addTransportLineBtn = document.getElementById('addTransportLineBtn');
  const ticketTypesContainer = document.getElementById('ticketTypesContainer');
  const transportLinesContainer = document.getElementById('transportLinesContainer');

  // Artist management
  const artistInput = document.getElementById('artistInput');
  const addArtistBtn = document.getElementById('addArtistBtn');
  const selectedArtistsContainer = document.getElementById('selectedArtists');
  const artistSuggestions = document.getElementById('artistSuggestions');
  const selectedArtists = new Map(); // name -> { id, name, isNew }

  // Image preview
  const imageInput = document.getElementById('concertImage');
  const imagePreview = document.getElementById('imagePreview');

  // Handle image preview
  imageInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        imagePreview.innerHTML = `
          <img src="${event.target.result}" alt="Preview" class="img-thumbnail" style="max-width: 300px; max-height: 200px;">
          <p class="text-muted small mt-1">${file.name} (${(file.size / 1024).toFixed(2)} KB)</p>
        `;
      };
      reader.readAsDataURL(file);
    } else {
      imagePreview.innerHTML = '';
    }
  });

  // Fetch existing artists for autocomplete
  async function loadArtists() {
    try {
      const response = await fetch(`${API_BASE_URL}/artists`);
      if (response.ok) {
        const result = await response.json();
        const artists = result.artists || [];

        // Populate datalist
        artistSuggestions.innerHTML = '';
        artists.forEach((artist) => {
          const option = document.createElement('option');
          option.value = artist.name;
          option.dataset.id = artist._id;
          artistSuggestions.appendChild(option);
        });
      }
    } catch (error) {
      console.error('Error loading artists:', error);
    }
  }

  // Add artist tag
  function addArtistTag(name, id = null, isNew = false) {
    if (!name || selectedArtists.has(name)) return;

    selectedArtists.set(name, { id, name, isNew });

    const tag = document.createElement('span');
    tag.className = 'badge bg-danger d-inline-flex align-items-center gap-1 p-2';
    tag.style.fontSize = '0.9rem';
    tag.innerHTML = `
      ${name}
      ${isNew ? '<small>(nov)</small>' : ''}
      <button type="button" class="btn-close btn-close-white" style="font-size: 0.6rem;" data-artist="${name}"></button>
    `;
    selectedArtistsContainer.appendChild(tag);
    artistInput.value = '';
  }

  // Remove artist tag
  selectedArtistsContainer.addEventListener('click', (e) => {
    if (e.target.classList.contains('btn-close')) {
      const artistName = e.target.dataset.artist;
      selectedArtists.delete(artistName);
      e.target.closest('.badge').remove();
    }
  });

  // Add artist on button click or Enter key
  function handleAddArtist() {
    const name = artistInput.value.trim();
    if (!name) return;

    // Check if artist exists in suggestions
    const options = Array.from(artistSuggestions.options);
    const existingArtist = options.find((opt) => opt.value.toLowerCase() === name.toLowerCase());

    if (existingArtist) {
      addArtistTag(existingArtist.value, existingArtist.dataset.id, false);
    } else {
      // New artist - will be created
      addArtistTag(name, null, true);
    }
  }

  addArtistBtn.addEventListener('click', handleAddArtist);
  artistInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddArtist();
    }
  });

  // Load artists on page load
  loadArtists();

  // Add new ticket type row
  addTicketTypeBtn.addEventListener('click', () => {
    const newRow = document.createElement('div');
    newRow.className = 'row g-2 align-items-end ticket-type mt-2';
    newRow.innerHTML = `
      <div class="col-md-3">
        <label class="form-label">Tip vstopnice</label>
        <select class="form-select ticket-type-name" required>
          <option value="">Izberi tip...</option>
          <option value="standard">Standard</option>
          <option value="vip">VIP</option>
          <option value="standing">Standing</option>
          <option value="seated">Seated</option>
        </select>
      </div>
      <div class="col-md-3">
        <label class="form-label">Cena (€)</label>
        <input type="number" class="form-control ticket-price" min="0" step="0.01" required />
      </div>
      <div class="col-md-2">
        <label class="form-label">Razpoložljive</label>
        <input type="number" class="form-control ticket-available" min="0" required />
      </div>
      <div class="col-md-2">
        <label class="form-label">Skupaj</label>
        <input type="number" class="form-control ticket-total" min="1" required />
      </div>
      <div class="col-md-2 text-end">
        <button type="button" class="btn btn-outline-danger btn-sm remove-ticket">Odstrani</button>
      </div>
    `;
    ticketTypesContainer.appendChild(newRow);
  });

  // Add new transport line
  addTransportLineBtn.addEventListener('click', () => {
    const newLine = document.createElement('div');
    newLine.className = 'transport-line border rounded p-3 mb-3';
    newLine.innerHTML = `
      <div class="row g-2 mb-2">
        <div class="col-md-4">
          <label class="form-label">Ime linije</label>
          <input type="text" class="form-control transport-line-name" placeholder="Avtobus 1" />
        </div>
        <div class="col-md-3">
          <label class="form-label">Cena (€)</label>
          <input type="number" class="form-control transport-price" min="0" step="0.01" />
        </div>
        <div class="col-md-2">
          <label class="form-label">Razpoložljiva</label>
          <input type="number" class="form-control transport-available" min="0" value="50" />
        </div>
        <div class="col-md-2">
          <label class="form-label">Skupaj</label>
          <input type="number" class="form-control transport-total" min="1" value="50" />
        </div>
        <div class="col-md-1 text-end">
          <label class="form-label">&nbsp;</label>
          <button type="button" class="btn btn-outline-danger btn-sm w-100 remove-transport-line">✕</button>
        </div>
      </div>
      <div class="transport-stops-container">
        <label class="form-label fw-semibold">Postaje:</label>
        <div class="row g-2 align-items-end transport-stop mb-2">
          <div class="col-md-4">
            <input type="text" class="form-control transport-city" placeholder="Mesto" />
          </div>
          <div class="col-md-4">
            <input type="text" class="form-control transport-address" placeholder="Naslov postaje" />
          </div>
          <div class="col-md-3">
            <input type="time" class="form-control transport-time" value="18:00" />
          </div>
          <div class="col-md-1 text-end">
            <button type="button" class="btn btn-outline-danger btn-sm remove-stop">✕</button>
          </div>
        </div>
      </div>
      <button type="button" class="btn btn-outline-secondary btn-sm add-stop">+ Dodaj postajo</button>
    `;
    transportLinesContainer.appendChild(newLine);
  });

  // Remove ticket type (event delegation)
  ticketTypesContainer.addEventListener('click', (e) => {
    if (e.target.classList.contains('remove-ticket') || e.target.closest('.remove-ticket')) {
      const row = e.target.closest('.ticket-type');
      if (ticketTypesContainer.querySelectorAll('.ticket-type').length > 1) {
        row.remove();
      } else {
        alert('Mora biti vsaj en tip vstopnice');
      }
    }
  });

  // Remove transport line (event delegation)
  transportLinesContainer.addEventListener('click', (e) => {
    if (e.target.classList.contains('remove-transport-line')) {
      e.target.closest('.transport-line').remove();
    }
  });

  // Add stop to transport line (event delegation)
  transportLinesContainer.addEventListener('click', (e) => {
    if (e.target.classList.contains('add-stop')) {
      const stopsContainer = e.target.previousElementSibling;
      const newStop = document.createElement('div');
      newStop.className = 'row g-2 align-items-end transport-stop mb-2';
      newStop.innerHTML = `
        <div class="col-md-4">
          <input type="text" class="form-control transport-city" placeholder="Mesto" />
        </div>
        <div class="col-md-4">
          <input type="text" class="form-control transport-address" placeholder="Naslov postaje" />
        </div>
        <div class="col-md-3">
          <input type="time" class="form-control transport-time" value="18:00" />
        </div>
        <div class="col-md-1 text-end">
          <button type="button" class="btn btn-outline-danger btn-sm remove-stop">✕</button>
        </div>
      `;
      stopsContainer.appendChild(newStop);
    }
  });

  // Remove stop from transport line (event delegation)
  transportLinesContainer.addEventListener('click', (e) => {
    if (e.target.classList.contains('remove-stop')) {
      const stopsContainer = e.target.closest('.transport-stops-container');
      if (stopsContainer.querySelectorAll('.transport-stop').length > 1) {
        e.target.closest('.transport-stop').remove();
      } else {
        alert('Mora biti vsaj ena postaja');
      }
    }
  });

  // Handle form submission
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Collect form data
    const title = document.getElementById('concertTitle').value.trim();
    const status = document.getElementById('status').value;
    const date = document.getElementById('date').value;
    const description = document.getElementById('description').value.trim();
    const program = document.getElementById('programKoncerta').value.trim();
    const featured = document.getElementById('featured').value === 'true';

    // Venue data
    const venueName = document.getElementById('venueName').value.trim();
    const venueAddress = document.getElementById('venueAddress').value.trim();
    const venueCity = document.getElementById('venueCity').value.trim();
    const venueCountry = document.getElementById('venueCountry').value.trim();
    const coords = document.getElementById('coords').value.trim();

    // Genre (multiple select)
    const genreSelect = document.getElementById('genre');
    const selectedGenres = Array.from(genreSelect.selectedOptions).map((opt) => opt.value);

    // Validate required fields
    if (
      !title ||
      !date ||
      !description ||
      !program ||
      !venueName ||
      !venueAddress ||
      !venueCity ||
      !venueCountry ||
      !coords
    ) {
      alert('Prosim izpolnite vsa obvezna polja');
      return;
    }

    if (selectedGenres.length === 0) {
      alert('Prosim izberite vsaj en žanr');
      return;
    }

    // Validate at least one artist is selected
    if (selectedArtists.size === 0) {
      alert('Prosim dodajte vsaj enega izvajalca');
      return;
    }

    let coordinates = { lat: 0, lng: 0 };
    if (coords) {
      const coordsParts = coords.split(',').map((c) => parseFloat(c.trim()));
      if (coordsParts.length === 2 && !isNaN(coordsParts[0]) && !isNaN(coordsParts[1])) {
        coordinates = { lat: coordsParts[0], lng: coordsParts[1] };
      } else {
        alert('Koordinate morajo biti v formatu: latitude, longitude (npr. 46.0569, 14.5058)');
        return;
      }
    }

    // Collect ticket types
    const ticketTypes = [];
    const ticketRows = ticketTypesContainer.querySelectorAll('.ticket-type');
    ticketRows.forEach((row) => {
      const type = row.querySelector('.ticket-type-name').value;
      const price = parseFloat(row.querySelector('.ticket-price').value || 0);
      const available = parseInt(row.querySelector('.ticket-available').value || 0);
      const total = parseInt(row.querySelector('.ticket-total').value || 0);

      if (type && price >= 0 && available >= 0 && total > 0) {
        if (available > total) {
          alert('Razpoložljive vstopnice ne smejo presegati skupnega števila');
          return;
        }
        ticketTypes.push({
          type: type,
          price: price,
          available: available,
          total: total,
        });
      }
    });

    if (ticketTypes.length === 0) {
      alert('Prosim dodajte vsaj en tip vstopnice');
      return;
    }

    const transportOptions = [];
    const transportLines = transportLinesContainer.querySelectorAll('.transport-line');

    transportLines.forEach((line) => {
      const lineName = line.querySelector('.transport-line-name').value.trim() || 'Avtobus';
      const price = parseFloat(line.querySelector('.transport-price').value || 0);
      const available = parseInt(line.querySelector('.transport-available').value || 0);
      const total = parseInt(line.querySelector('.transport-total').value || 0);

      const stops = [];
      const stopRows = line.querySelectorAll('.transport-stop');
      let order = 1;

      stopRows.forEach((stop) => {
        const city = stop.querySelector('.transport-city').value.trim();
        const address = stop.querySelector('.transport-address').value.trim();
        const time = stop.querySelector('.transport-time').value;

        if (city) {
          const departureDateTime = new Date(date);
          if (time) {
            const [hours, minutes] = time.split(':');
            departureDateTime.setHours(parseInt(hours), parseInt(minutes), 0);
          }

          stops.push({
            city: city,
            address: address || city + ' - Postaja',
            departureTime: departureDateTime.toISOString(),
            order: order++,
          });
        }
      });

      if (stops.length > 0 && lineName && price >= 0) {
        if (available > total) {
          alert('Razpoložljiva mesta ne smejo presegati skupnega števila');
          return;
        }
        transportOptions.push({
          lineName: lineName,
          stops: stops,
          price: price,
          available: available,
          total: total,
        });
      }
    });
    const artistIds = [];
    try {
      for (const [key, artist] of selectedArtists) {
        if (artist.isNew) {
          const artistResponse = await fetch(`${API_BASE_URL}/artists`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              name: artist.name,
              genre: selectedGenres,
              image: '/img/default-avatar.png',
            }),
          });

          const artistResult = await artistResponse.json();

          if (artistResponse.ok && artistResult.success) {
            artistIds.push(artistResult.data._id);
          } else {
            throw new Error(
              `Napaka pri ustvarjanju izvajalca ${artist.name}: ${artistResult.message}`,
            );
          }
        } else {
          artistIds.push(artist.id);
        }
      }
    } catch (error) {
      console.error('Error processing artists:', error);
      alert('Napaka pri obdelavi izvajalcev: ' + error.message);
      return;
    }
    const formData = new FormData();

    const imageFile = imageInput.files[0];
    if (imageFile) {
      formData.append('image', imageFile);
    }

    // Add all concert data
    formData.append('title', title);
    formData.append('description', description);
    formData.append('program', program);
    formData.append('artists', JSON.stringify(artistIds));
    formData.append('date', new Date(date).toISOString());
    formData.append(
      'venue',
      JSON.stringify({
        name: venueName,
        address: venueAddress,
        city: venueCity,
        country: venueCountry,
        coordinates: coordinates,
      }),
    );
    formData.append('genre', JSON.stringify(selectedGenres));
    formData.append('ticketTypes', JSON.stringify(ticketTypes));
    formData.append('transportOptions', JSON.stringify(transportOptions));
    formData.append('status', status);
    formData.append('featured', featured);

    try {
      const response = await fetch(`${API_BASE_URL}/concerts`, {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();

      if (response.ok && result.success) {
        alert('Koncert je bil uspešno dodan!');
        form.reset();
        selectedArtists.clear();
        document.getElementById('selectedArtists').innerHTML = '';
        imagePreview.innerHTML = '';
      } else {
        alert('Napaka: ' + (result.message || 'Nekaj je šlo narobe'));
        console.error('Error:', result);
      }
    } catch (error) {
      console.error('Error submitting concert:', error);
      alert('Napaka pri povezavi s strežnikom');
    }
  });
});
