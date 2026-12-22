import { Buffer } from 'node:buffer';
import { context, HttpError, idParam, json, route } from '../../../../lib/http.ts';
import { cleanJpeg, MAX_IMAGE_BYTES } from '../../../../lib/jpeg.ts';
import { addImage } from '../../../../lib/store.ts';

export const POST = route(async (api) => {
  if (Number(api.request.headers.get('content-length') ?? 0) > MAX_IMAGE_BYTES) {
    throw new HttpError(413, 'A imagem é grande demais.');
  }
  const image = cleanJpeg(new Uint8Array(await api.request.arrayBuffer()));
  if (!image.ok) throw new HttpError(422, image.message);
  const base64 = Buffer.from(image.bytes).toString('base64');
  const { width, height } = image;
  const id = await addImage(context(api), idParam(api), { width, height, base64 });
  return json({ id }, 201);
});
