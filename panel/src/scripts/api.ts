import type { Post } from '../lib/post.ts';
import type { Pending } from '../lib/validation.ts';

export class ApiError extends Error {
  readonly status: number;
  readonly pending: Pending[];
  constructor(status: number, message: string, pending: Pending[] = []) {
    super(message);
    this.status = status;
    this.pending = pending;
  }
}

async function send(url: string, init: RequestInit): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(20_000) });
  } catch {
    throw new ApiError(0, 'Sem conexão com o painel. Confira a internet e tente de novo.');
  }
  if (response.status === 204) return null;
  const data = (await response.json().catch(() => null)) as { message?: string; pending?: Pending[] } | null;
  if (!response.ok) {
    throw new ApiError(response.status, data?.message ?? 'Não foi possível concluir.', data?.pending ?? []);
  }
  return data;
}

export const api = async <T>(method: 'POST' | 'PUT' | 'DELETE', url: string, body: unknown): Promise<T> =>
  (await send(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })) as T;

export const fetchPost = async (postId: string): Promise<Post> =>
  (await send(`/api/posts/${postId}`, { method: 'GET' })) as Post;

export const uploadImage = async (postId: string, image: Blob): Promise<string> =>
  ((await send(`/api/posts/${postId}/images`, { method: 'POST', body: image })) as { id: string }).id;

export function byId<T extends HTMLElement>(id: string, type: new () => T): T {
  const el = document.getElementById(id);
  if (!(el instanceof type)) throw new Error(`#${id} not found`);
  return el;
}

export function show(message: string, isError = false): void {
  const el = byId('message', HTMLElement);
  el.textContent = message;
  el.classList.toggle('error', isError);
}

export function showError(err: unknown): void {
  if (!(err instanceof ApiError)) console.error(err);
  const text = err instanceof ApiError ? err.message : 'Algo deu errado. Recarregue a página.';
  const pending = err instanceof ApiError ? err.pending.map((p) => p.message).join(' ') : '';
  show(pending === '' ? text : `${text} ${pending}`, true);
}

/** Opens a dialog and resolves to true only when it is closed by its "ok" button. */
export function ask(dialogId: string): Promise<boolean> {
  const dialog = byId(dialogId, HTMLDialogElement);
  dialog.querySelector('form')?.reset();
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'ok'), { once: true });
  });
}
