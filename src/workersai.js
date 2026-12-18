// Free AI through Cloudflare Workers AI (the "AI" binding).
// The account gets 10,000 Neurons a day at no charge; we keep a daily estimate in D1 and stop
// before that allowance, so these features never create a bill.
import { LANGUAGES, ALLERGENS } from './lib.js';
import { aiEnabled, structured } from './ai.js';

const TEXT_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';
const IMAGE_MODEL = '@cf/black-forest-labs/flux-1-schnell';
// Neuron prices from developers.cloudflare.com/workers-ai/platform/pricing
const N_IN = 26668 / 1e6;
const N_OUT = 204805 / 1e6;
const IMAGE_STEPS = 6;
const IMAGE_NEURONS = Math.ceil(4 * 4.8 + IMAGE_STEPS * 9.6); // 1024x1024 = 4 tiles

export class AiLimitError extends Error {}

export const workersAiOn = (env) => Boolean(env.AI) && env.WORKERS_AI !== '0';
// Claude writes the text when the owner has switched on the Claude API (AI_FEATURES=1 + ANTHROPIC_API_KEY);
// photos always come from the free Workers AI allowance.
const strictSchema = (node) => {
  if (!node || typeof node !== 'object') return node;
  const out = { ...node };
  if (out.type === 'object') {
    out.additionalProperties = false;
    out.properties = Object.fromEntries(Object.entries(out.properties || {}).map(([k, v]) => [k, strictSchema(v)]));
    out.required = Object.keys(out.properties);
  }
  if (out.items) out.items = strictSchema(out.items);
  return out;
};
const dailyCap = (env) => Number(env.AI_DAILY_NEURONS) || 9000;
const today = () => new Date().toISOString().slice(0, 10); // Workers AI limits reset at 00:00 UTC

export async function usageToday(env) {
  const row = await env.DB.prepare('SELECT neurons FROM ai_usage WHERE day = ?').bind(today()).first();
  return { used: row ? row.neurons : 0, cap: dailyCap(env) };
}
async function reserve(env, neurons) {
  const { used, cap } = await usageToday(env);
  if (used + neurons > cap) throw new AiLimitError("Today's free AI allowance is used up. It resets at 8 AM Manila time.");
}
async function record(env, neurons) {
  await env.DB.prepare('INSERT INTO ai_usage (day, neurons) VALUES (?, ?) ON CONFLICT(day) DO UPDATE SET neurons = neurons + excluded.neurons')
    .bind(today(), Math.ceil(neurons))
    .run();
}

async function json(env, { system, user, schema, maxTokens }) {
  if (aiEnabled(env)) return structured(env, { system, content: user, schema: strictSchema(schema), effort: 'low' });
  const estIn = Math.ceil((system.length + user.length) / 3.2);
  await reserve(env, estIn * N_IN + maxTokens * N_OUT);
  const call = (strict) =>
    env.AI.run(TEXT_MODEL, {
      messages: [
        { role: 'system', content: strict ? system : `${system}\nReply with one JSON object only, no other text, matching this JSON schema:\n${JSON.stringify(schema)}` },
        { role: 'user', content: user },
      ],
      ...(strict ? { response_format: { type: 'json_schema', json_schema: schema } } : {}),
      max_tokens: maxTokens,
      temperature: 0.4,
    });
  let res;
  try {
    res = await call(true);
  } catch (e) {
    await record(env, estIn * N_IN); // a failed call can still be billed for its input
    if (!/json/i.test(String(e && e.message))) throw e;
    res = await call(false); // JSON mode couldn't be met: ask for plain JSON instead
  }
  const u = res && res.usage;
  await record(env, u ? u.prompt_tokens * N_IN + u.completion_tokens * N_OUT : estIn * N_IN + maxTokens * N_OUT * 0.6);
  const out = res && res.response;
  if (out && typeof out === 'object') return out;
  try {
    const text = String(out || '');
    return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
  } catch {
    throw new Error('The AI returned an unreadable answer. Please try again.');
  }
}

const str = () => ({ type: 'string' }); // lengths are enforced after the call; JSON mode prefers plain schemas

// Richer guest information for one dish, in English and every other enabled language.
export async function enrichItem(env, { venue, item, category, others, langs }) {
  const extra = langs.filter((l) => l !== 'en');
  const trProps = { name: str(120), description: str(400), taste: str(80), portion: str(60), story: str(300) };
  const schema = {
    type: 'object',
    properties: {
      description: str(400),
      taste: str(80),
      portion: str(60),
      story: str(300),
      pairs_with: str(120),
      spice: { type: 'integer' },
      allergens: { type: 'array', items: { type: 'string', enum: ALLERGENS } },
      vegetarian: { type: 'boolean' },
      image_prompt: str(500),
      translations: {
        type: 'object',
        properties: Object.fromEntries(extra.map((l) => [l, { type: 'object', properties: trProps, required: Object.keys(trProps) }])),
        required: extra,
      },
    },
    required: ['description', 'taste', 'portion', 'story', 'pairs_with', 'spice', 'allergens', 'vegetarian', 'image_prompt', 'translations'],
  };
  const system = `You write menu copy for ${venue.name}, a ${venue.venue_type || 'restaurant'} in Metro Manila, Philippines. Guests include tourists from Korea, China and Japan.
Rules:
- Never contradict the owner's facts. Do not invent prices, sizes, awards or ingredients the dish clearly would not have. If unsure, stay general.
- description: 2-3 vivid, sensory sentences (35-55 words) in warm, natural English, like a great food magazine. Say how it is cooked, its texture and aroma, and why guests love it. Keep every fact the owner wrote.
- taste: a short "tastes like" phrase, e.g. "Savory, garlicky, a little sweet".
- portion: e.g. "Good for 1", "Good for sharing (2-3)", "16 oz glass".
- story: one or two sentences that help a foreign guest understand the dish, its Filipino roots or how locals eat it (e.g. "Squeeze the calamansi over it and mix with rice"). Empty string if nothing useful.
- pairs_with: the name of ONE item from the other menu items list that goes well with it, copied exactly. Empty string if none fits.
- spice: 0 none, 1 mild, 2 medium, 3 hot.
- allergens: only common allergens the dish very likely contains.
- image_prompt: an English prompt for a realistic food photo of exactly this dish as served, describing plate or glass, key visible ingredients and garnish. No people, no text.
- translations: natural, native-sounding ${extra.map((l) => LANGUAGES[l].label).join(', ') || 'none'} versions of name, description, taste, portion and story. For Filipino dish names in Korean, Chinese and Japanese, write the local rendering followed by the original in brackets, e.g. "타프실로그 (Tapsilog)".`;
  const user = JSON.stringify({
    dish: item.name,
    owner_description: item.description || '',
    category: category ? category.name : '',
    price_php: item.price_cents ? item.price_cents / 100 : null,
    owner_tags: String(item.tags || '').split(',').filter(Boolean),
    other_menu_items: others.slice(0, 60),
  });
  const out = await json(env, { system, user, schema, maxTokens: 1000 + extra.length * 420 });
  const clip = (s, n) => String(s || '').trim().slice(0, n);
  const translations = {};
  for (const l of extra) {
    const t = (out.translations || {})[l];
    if (t && t.name) translations[l] = Object.fromEntries(Object.keys(trProps).map((k) => [k, clip(t[k], 400)]));
  }
  const pairs = others.find((o) => o.toLowerCase() === clip(out.pairs_with, 120).toLowerCase()) || '';
  return {
    description: clip(out.description, 600) || item.description || '',
    details: {
      taste: clip(out.taste, 80),
      portion: clip(out.portion, 60),
      story: clip(out.story, 300),
      pairs_with: pairs,
      spice: Math.max(0, Math.min(3, Number(out.spice) || 0)),
      allergens: (out.allergens || []).filter((a) => ALLERGENS.includes(a)),
      ai: true,
      source_description: item.description || '',
    },
    vegetarian: Boolean(out.vegetarian),
    imagePrompt: clip(out.image_prompt, 500),
    translations,
  };
}

async function image(env, prompt) {
  await reserve(env, IMAGE_NEURONS);
  const res = await env.AI.run(IMAGE_MODEL, { prompt: prompt.slice(0, 2000), steps: IMAGE_STEPS });
  await record(env, IMAGE_NEURONS);
  if (!res || !res.image) throw new Error('No image came back. Please try again.');
  const bin = atob(res.image);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export function dishImage(env, { item, prompt }) {
  const p = `${prompt || `${item.name}. ${item.description || ''}`}
Professional restaurant food photography, served in a stylish Manila restaurant, natural window light, shallow depth of field, 45-degree angle, appetising, sharp focus on the food, clean background. No text, no logos, no people, no hands.`;
  return image(env, p);
}

export function coverImage(env, { venue, dishes }) {
  const p = `Wide overhead flat-lay photo of a table at ${venue.venue_type || 'restaurant'} in Manila with ${dishes.slice(0, 5).join(', ') || 'Filipino dishes'}, warm natural light, rustic wooden table, linen napkins, editorial food magazine style, rich colour. No text, no logos, no people.`;
  return image(env, p);
}

// Translate names and descriptions (categories and items) into the enabled languages.
export async function translateEntriesFree(env, entries, langs) {
  const out = Object.fromEntries(langs.map((l) => [l, {}]));
  for (let i = 0; i < entries.length; i += 10) {
    const chunk = entries.slice(i, i + 10);
    const entry = { type: 'object', properties: { key: str(20), name: str(160), description: str(500) }, required: ['key', 'name', 'description'] };
    const schema = {
      type: 'object',
      properties: Object.fromEntries(langs.map((l) => [l, { type: 'array', items: entry }])),
      required: langs,
    };
    const system = `Translate restaurant menu entries from English into ${langs.map((l) => LANGUAGES[l].label).join(', ')}. Natural, native-sounding menu language. Keep each key. Keep empty descriptions empty. For Filipino dish names in Korean, Chinese and Japanese, write the local rendering followed by the original in brackets.`;
    const res = await json(env, { system, user: JSON.stringify(chunk), schema, maxTokens: 120 + chunk.length * langs.length * 90 });
    for (const l of langs) for (const e of res[l] || []) if (e && e.key) out[l][e.key] = { name: String(e.name || '').slice(0, 160), description: String(e.description || '').slice(0, 600) };
  }
  return out;
}
