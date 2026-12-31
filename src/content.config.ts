import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';
import { LANGS } from './i18n/ui';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    lang: z.enum(LANGS),
    translationKey: z.string(),
    category: z.string(),
    tags: z.array(z.string()).default([]),
    cover: z.string().optional(),
    bundled: z.boolean().default(false),
    draft: z.boolean().default(false)
  })
});

export const collections = { posts };
