import type { Post } from '../lib/post.ts';
import { api, ask, byId, show, showError } from './api.ts';

async function move(card: HTMLElement, to: string): Promise<void> {
  if (to === 'published') {
    const pending = Number(card.dataset['pending']);
    if (pending > 0) {
      show('Este post ainda tem itens pendentes. Abra o cartão para ver o que falta.', true);
      return;
    }
    if (!(await ask('approve'))) return;
  }
  await api<Post>('POST', `/api/posts/${card.dataset['id']}/move`, {
    version: Number(card.dataset['version']),
    to,
    confirmed: to === 'published',
  });
  location.reload();
}

for (const card of document.querySelectorAll<HTMLElement>('.card')) {
  for (const button of card.querySelectorAll<HTMLButtonElement>('button.move')) {
    button.addEventListener('click', () => {
      move(card, button.dataset['to'] ?? '').catch(showError);
    });
  }
}

// Drag and drop is a shortcut; the buttons above do the same for touch and keyboard.
let dragged: HTMLElement | null = null;
const columns = [...document.querySelectorAll<HTMLElement>('.column')];
const accepts = (column: HTMLElement) =>
  dragged?.dataset['moves']?.split(' ').includes(column.dataset['status'] ?? '') ?? false;

for (const card of document.querySelectorAll<HTMLElement>('.card')) {
  card.addEventListener('dragstart', (event) => {
    dragged = card;
    event.dataTransfer?.setData('text/plain', card.dataset['id'] ?? '');
    card.classList.add('dragging');
    for (const column of columns) column.classList.toggle('can-drop', accepts(column));
  });
  card.addEventListener('dragend', () => {
    dragged = null;
    card.classList.remove('dragging');
    for (const column of columns) column.classList.remove('can-drop', 'over-drop');
  });
}
for (const column of columns) {
  column.addEventListener('dragover', (event) => {
    if (!accepts(column)) return;
    event.preventDefault();
    column.classList.add('over-drop');
  });
  column.addEventListener('dragleave', () => column.classList.remove('over-drop'));
  column.addEventListener('drop', (event) => {
    event.preventDefault();
    if (dragged && accepts(column)) move(dragged, column.dataset['status'] ?? '').catch(showError);
  });
}

const dialog = byId('create', HTMLDialogElement);
byId('new-post', HTMLButtonElement).addEventListener('click', () => dialog.showModal());
byId('create-cancel', HTMLButtonElement).addEventListener('click', () => dialog.close());
dialog.querySelector('form')?.addEventListener('submit', (event) => {
  event.preventDefault();
  api<Post>('POST', '/api/posts', { title: byId('new-title', HTMLInputElement).value })
    .then((post) => location.assign(`/posts/${post.id}`))
    .catch((err: unknown) => {
      const alert = dialog.querySelector('[role=alert]');
      if (alert) alert.textContent = err instanceof Error ? err.message : 'Não foi possível criar.';
    });
});
