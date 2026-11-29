import { getCollection } from 'astro:content';
import { selectPublished } from './posts.ts';

export async function getPublishedPosts() {
  return selectPublished(await getCollection('posts'));
}
