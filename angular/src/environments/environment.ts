// Dinamična detekcija API URL-ja
const isLocalhost =
  window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1' ||
  window.location.hostname === '[::1]';

const apiUrl = isLocalhost ? 'http://127.0.0.1:3000/api' : 'https://koncerti.live/api';

const socketUrl = isLocalhost ? 'http://127.0.0.1:3000' : 'https://koncerti.live';

export const environment = {
  apiUrl: apiUrl,
  socketUrl: socketUrl,
  production: true,
};
