import type { Post, PostInput } from '../lib/post.ts';
import type { Pending } from '../lib/validation.ts';
import { api, ApiError, ask, byId, fetchPost, show, showError, uploadImage } from './api.ts';
import { toCleanJpeg } from './image.ts';

const form = byId('post', HTMLFormElement);
const body = byId('body', HTMLTextAreaElement);
const references = byId('reference-list', HTMLElement);
const id = form.dataset['id'] ?? '';
const fields = form.querySelector('fieldset');
const editable = fields !== null && !fields.disabled;

let version = Number(form.dataset['version']);
let edits = 0; // grows on every change
let savedEdits = 0;
let queue: Promise<void> = Promise.resolve();
let timer: ReturnType<typeof setTimeout> | undefined;

const value = (name: string): string => {
  const el = form.elements.namedItem(name);
  return el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement
    ? el.value
    : '';
};

function collect(): PostInput {
  return {
    version,
    title: value('title'),
    summary: value('summary'),
    category: value('category') as PostInput['category'],
    coverImageId: value('coverImageId') || null,
    coverAlt: value('coverAlt'),
    body: body.value,
    references: [...references.querySelectorAll('.reference')].map((row) => ({
      citation: row.querySelector<HTMLInputElement>('[data-ref=citation]')?.value ?? '',
      url: row.querySelector<HTMLInputElement>('[data-ref=url]')?.value ?? '',
    })),
    nextReviewOn: value('nextReviewOn') || null,
  };
}

function showPending(pending: Pending[]): void {
  byId('ready', HTMLElement).hidden = pending.length > 0;
  byId('pending', HTMLElement).replaceChildren(
    ...pending.map(({ message }) => {
      const li = document.createElement('li');
      li.textContent = message;
      return li;
    }),
  );
}

/** True when the server already holds exactly what this window sent. */
function sameContent(post: Post, sent: PostInput): boolean {
  const pick = (p: Post | PostInput) =>
    JSON.stringify([
      p.title.trim(),
      p.summary,
      p.category,
      p.coverImageId,
      p.coverAlt,
      p.body,
      p.references.map((r) => [r.citation, r.url]),
      p.nextReviewOn,
    ]);
  return pick(post) === pick(sent);
}

let unconfirmed: PostInput | null = null; // sent, but the answer never arrived

async function put(): Promise<{ post: Post; pending: Pending[] }> {
  if (unconfirmed !== null) {
    // The lost request may have been applied. If so, continue from the version it created.
    const current = await fetchPost(id);
    if (current.version === version + 1 && sameContent(current, unconfirmed)) version = current.version;
    unconfirmed = null;
  }
  const input = collect();
  try {
    return await api('PUT', `/api/posts/${id}`, input);
  } catch (err) {
    if (err instanceof ApiError && err.status === 0) unconfirmed = input;
    throw err;
  }
}

async function saveNow(): Promise<void> {
  if (edits === savedEdits) return;
  if (value('title').trim() === '') throw new Error('Escreva um título para salvar.');
  const sent = edits;
  show('Salvando...');
  const { post, pending } = await put();
  version = post.version;
  savedEdits = sent;
  byId('heading', HTMLElement).textContent = post.title;
  showPending(pending);
  show(edits === savedEdits ? 'Tudo salvo.' : 'Salvando...');
}

/** Saves run one at a time, so each one carries the version returned by the previous. */
function save(): Promise<void> {
  clearTimeout(timer);
  const run = queue.then(saveNow);
  queue = run.catch(() => undefined);
  return run;
}

const RETRY_MS = 5000;

function report(err: unknown): void {
  if (err instanceof ApiError && err.status === 0) {
    show('Sem conexão. Não feche esta página: vou tentar salvar de novo sozinho.', true);
    clearTimeout(timer);
    timer = setTimeout(() => {
      save().catch(report);
    }, RETRY_MS);
  } else if (err instanceof ApiError && err.status === 409) {
    show(`${err.message} Antes, copie o que escreveu aqui: esta versão não foi salva.`, true);
  } else if (err instanceof Error && err.constructor === Error) show(err.message, true);
  else showError(err);
}

function changed(): void {
  edits += 1;
  show('Alterações ainda não salvas.');
  updateCounters();
  clearTimeout(timer);
  timer = setTimeout(() => {
    save().catch(report);
    refreshPreview().catch(() => undefined); // the preview is a convenience; saving reports errors
  }, 1200);
}

let previewRun = 0;
async function refreshPreview(): Promise<void> {
  const run = (previewRun += 1);
  const { html } = await api<{ html: string }>('POST', '/api/preview', { body: body.value });
  // Sanitized on the server by the same pipeline as the site; the CSP also blocks inline scripts.
  if (run === previewRun) byId('preview', HTMLElement).innerHTML = html;
}

function updateCounters(): void {
  for (const el of document.querySelectorAll<HTMLElement>('[data-count]')) {
    const length = value(el.dataset['count'] ?? '').trim().length;
    const max = Number(el.dataset['max']);
    el.textContent = `${length} de ${max}`;
    el.classList.toggle('over', length > max);
  }
}

function insert(before: string, after: string, placeholder: string): void {
  const { selectionStart: start, selectionEnd: end } = body;
  const selected = body.value.slice(start, end) || placeholder;
  body.setRangeText(before + selected + after, start, end, 'end');
  body.setSelectionRange(start + before.length, start + before.length + selected.length);
  body.focus();
  changed();
}

/** Block elements need an empty line before them unless they open the text. */
function insertBlock(before: string, after: string, placeholder: string): void {
  const head = body.value.slice(0, body.selectionStart);
  const gap = head === '' || head.endsWith('\n\n') ? '' : head.endsWith('\n') ? '\n' : '\n\n';
  insert(gap + before, after, placeholder);
}

function insertLink(): void {
  const hadText = body.selectionStart !== body.selectionEnd;
  insert('[', '](https://)', 'texto do link');
  // With the text already chosen, what is missing is the address.
  if (hadText) {
    const address = body.selectionEnd + '](https://'.length;
    body.setSelectionRange(address, address);
  }
}

const tools: Record<string, () => void> = {
  heading: () => insertBlock('## ', '\n\n', 'Subtítulo'),
  list: () => insertBlock('- ', '\n', 'Item da lista'),
  bold: () => insert('**', '**', 'texto'),
  italic: () => insert('_', '_', 'texto'),
  link: insertLink,
  image: () => byId('body-file', HTMLInputElement).click(),
};

async function upload(input: HTMLInputElement): Promise<string | null> {
  const file = input.files?.[0];
  input.value = '';
  if (!file) return null;
  show('Preparando a imagem...');
  const imageId = await uploadImage(id, await toCleanJpeg(file));
  return imageId;
}

function renumberReferences(): void {
  references.querySelectorAll('.reference').forEach((row, i) => {
    row.querySelector('[data-ref=citation]')?.setAttribute('aria-label', `Referência ${i + 1}`);
    row.querySelector('[data-ref=url]')?.setAttribute('aria-label', `Link da referência ${i + 1}`);
  });
}

function addReference(): void {
  const row = document.createElement('div');
  row.className = 'reference';
  const make = (kind: string, placeholder: string, max: number) => {
    const input = document.createElement('input');
    input.dataset['ref'] = kind;
    input.placeholder = placeholder;
    input.maxLength = max;
    return input;
  };
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.dataset['remove'] = '';
  remove.textContent = 'Remover';
  const citation = make('citation', 'Autor, título, ano', 1000);
  row.appendChild(citation);
  row.appendChild(make('url', 'https://', 2000));
  row.appendChild(remove);
  references.appendChild(row);
  renumberReferences();
  citation.focus();
}

if (editable) {
  updateCounters();
  form.addEventListener('input', (event) => {
    if (event.target instanceof HTMLInputElement && event.target.type === 'file') return;
    changed();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    save()
      .then(() => show('Tudo salvo.'))
      .catch(report);
  });
  form.addEventListener('click', (event) => {
    if (!(event.target instanceof HTMLButtonElement)) return;
    const { tool, remove } = event.target.dataset;
    if (tool !== undefined) tools[tool]?.();
    if (remove !== undefined) {
      event.target.closest('.reference')?.remove();
      renumberReferences();
      changed();
      byId('add-reference', HTMLButtonElement).focus();
    }
  });
  byId('add-reference', HTMLButtonElement).addEventListener('click', addReference);

  const coverFile = byId('cover-file', HTMLInputElement);
  coverFile.addEventListener('change', () => {
    upload(coverFile)
      .then((imageId) => {
        if (imageId === null) return;
        const hidden = form.elements.namedItem('coverImageId');
        if (hidden instanceof HTMLInputElement) hidden.value = imageId;
        const cover = byId('cover', HTMLImageElement);
        cover.src = `/api/images/${imageId}`;
        cover.hidden = false;
        changed();
      })
      .catch(report);
  });
  const bodyFile = byId('body-file', HTMLInputElement);
  bodyFile.addEventListener('change', () => {
    upload(bodyFile)
      .then((imageId) => {
        if (imageId === null) return;
        insertBlock('![', `](../images/${imageId}.jpg)\n\n`, '');
        show('Imagem incluída. Escreva entre os colchetes o que ela mostra.');
      })
      .catch(report);
  });
  window.addEventListener('beforeunload', (event) => {
    if (edits !== savedEdits) event.preventDefault();
  });
}

for (const button of document.querySelectorAll<HTMLButtonElement>('button.move')) {
  button.addEventListener('click', () => {
    const to = button.dataset['to'] ?? '';
    const run = async () => {
      await save();
      if (to === 'published' && document.querySelector('#pending li')) {
        show('Ainda há itens pendentes. Veja a lista “Para publicar”.', true);
        return;
      }
      if (to === 'published' && !(await ask('approve'))) return;
      await api<Post>('POST', `/api/posts/${id}/move`, { version, to, confirmed: to === 'published' });
      if (to === 'draft') location.reload();
      else location.assign('/');
    };
    run().catch(report);
  });
}

document.getElementById('delete')?.addEventListener('click', () => {
  const run = async () => {
    if (!(await ask('confirm-delete'))) return;
    clearTimeout(timer);
    await queue;
    await api('DELETE', `/api/posts/${id}`, { version });
    savedEdits = edits;
    location.assign('/');
  };
  run().catch(report);
});
