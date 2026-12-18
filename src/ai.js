import { Buffer } from 'node:buffer';
// Claude-powered helpers: read a photo/PDF of a paper menu, and translate a menu.
// Off by default (they cost money per call). Switch on with AI_FEATURES=1 and the ANTHROPIC_API_KEY secret.
import Anthropic from '@anthropic-ai/sdk';
import { LANGUAGES } from './lib.js';

const MODEL = 'claude-opus-5-5';

export function aiEnabled(env) {
  return env.AI_FEATURES === '1' && Boolean(env.ANTHROPIC_API_KEY);
}

export async function structured(env, { content, schema, system, effort = 'low' }) {
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY, timeout: 180_000 });
  const res = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system,
    output_config: { effort, format: { type: 'json_schema', schema } },
    messages: [{ role: 'user', content }],
  });
  if (res.stop_reason === 'refusal') throw new Error('The AI declined this request.');
  if (res.stop_reason === 'max_tokens') throw new Error('The menu is too long to read in one go. Try fewer pages.');
  const text = res.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  return JSON.parse(text);
}

const MENU_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['categories'],
  properties: {
    categories: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'items'],
        properties: {
          name: { type: 'string' },
          items: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['name', 'description', 'price', 'tags'],
              properties: {
                name: { type: 'string' },
                description: { type: 'string' },
                price: { type: 'number', description: 'Price in Philippine pesos; 0 if not shown' },
                tags: {
                  type: 'array',
                  items: {
                    type: 'string',
                    enum: ['bestseller', 'spicy', 'vegetarian', 'vegan', 'gluten-free', 'halal', 'contains-nuts', 'seafood'],
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};

// files: File objects from a multipart form (images or PDFs)
export async function extractMenu(env, files) {
  const content = [];
  for (const f of files) {
    const data = Buffer.from(await f.arrayBuffer()).toString('base64');
    if (f.type === 'application/pdf') {
      content.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data } });
    } else {
      content.push({ type: 'image', source: { type: 'base64', media_type: f.type, data } });
    }
  }
  content.push({
    type: 'text',
    text:
      'These are photos or pages of a restaurant menu in the Philippines. Transcribe every dish and drink into categories, in the order printed. ' +
      'Keep names exactly as printed. Use the printed description, or an empty string if there is none; do not invent descriptions. ' +
      'Price is the number in pesos (use the first price if there are sizes, and mention the sizes in the description). ' +
      'Only add tags that the menu itself states or that are obvious from the name (for example "spicy" for a dish marked with a chili).',
  });
  return structured(env, { content, schema: MENU_SCHEMA, effort: 'medium' });
}

// entries: [{ key, name, description }]; returns { [lang]: { [key]: { name, description } } }
export async function translateEntries(env, entries, langs) {
  const targets = langs.filter((l) => l !== 'en' && LANGUAGES[l]);
  if (!targets.length || !entries.length) return {};
  const schema = {
    type: 'object',
    additionalProperties: false,
    required: ['translations'],
    properties: {
      translations: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['key', 'lang', 'name', 'description'],
          properties: {
            key: { type: 'string' },
            lang: { type: 'string', enum: targets },
            name: { type: 'string' },
            description: { type: 'string' },
          },
        },
      },
    },
  };
  const langList = targets.map((l) => `${l} (${LANGUAGES[l].label})`).join(', ');
  const out = {};
  // Chunk to keep each request a comfortable size.
  for (let i = 0; i < entries.length; i += 40) {
    const chunk = entries.slice(i, i + 40);
    const res = await structured(env, {
      system:
        'You translate restaurant menus for guests in the Philippines. Keep Filipino dish names that guests know (adobo, sinigang, sisig, lechon) and add a short explanation in the description when useful. Keep translations short and natural for a menu.',
      content: [
        {
          type: 'text',
          text: `Translate each entry into: ${langList}. Return one translation per entry per language. Empty descriptions stay empty unless a short explanation of a local dish helps.\n\n${JSON.stringify(chunk)}`,
        },
      ],
      schema,
      effort: 'low',
    });
    for (const t of res.translations || []) {
      out[t.lang] = out[t.lang] || {};
      out[t.lang][t.key] = { name: t.name, description: t.description };
    }
  }
  return out;
}
