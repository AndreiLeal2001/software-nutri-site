import { api, byId, show, showError } from './api.ts';

const form = byId('author', HTMLFormElement);
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(form);
  api('PUT', '/api/author', { name: data.get('name'), crn: data.get('crn') })
    .then(() => show('Dados salvos.'))
    .catch(showError);
});
