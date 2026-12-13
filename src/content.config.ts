import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const posts = defineCollection({
  loader: glob({
    base: './src/content',
    pattern: '{ideas,projects}/*.md',
    // Preserve mixed-case paths such as /projects/WetsuwetenSupport/.
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: ({ image }) => z.object({
    title: z.string(),
    date: z.coerce.date(),
    author: z.string(),
    short: z.string(),
    description: z.string(),
    sticker: image().optional(),
    image: z.string().optional(),
    imageAlt: z.string().min(1).optional(),
    standalone: z.boolean().default(false),
  }),
});

export const collections = { posts };
