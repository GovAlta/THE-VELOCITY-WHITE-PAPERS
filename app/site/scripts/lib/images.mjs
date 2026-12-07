/* images.mjs — image generation adapter.

   Two functions:
     generatePNG(prompt, opts)              → buffer (text to image)
     generatePNGFromReference(prompt, refPath, opts)
                                            → buffer (edit, conditioned on a
                                              reference PNG for consistency)

   Two providers, both speaking the OpenAI Images API:
     ent-tools  The SHELL sandbox gateway ($ENT_TOOLS_URL, X-API-Key). Default
                whenever ENT_TOOLS_API_KEY is set. Volume Two imagery uses this.
     openai     api.openai.com with OPENAI_API_KEY (how Volume One was made).
   Force one with IMAGE_PROVIDER=ent-tools|openai. The model comes from
   VW_IMAGE_MODEL (ent-tools) or OPENAI_IMAGE_MODEL (openai); imageModel() is
   what the sidecars record. */

import { readFileSync } from 'node:fs';
import { loadEnv, need } from './env.mjs';
import { gatewayPost } from './gateway.mjs';

const ENT_DEFAULT_MODEL = 'gpt-image-2.5-sunburst-nexus';

function provider(model) {
  loadEnv();
  const forced = (process.env.IMAGE_PROVIDER || '').toLowerCase();
  if (forced === 'openai' || forced === 'ent-tools') return forced;
  /* A script that pins an OpenAI-only model (the Volume One sim art pins
     gpt-image-2) keeps going to OpenAI; gateway models end in "-nexus". */
  if (model && !/-nexus$/.test(model) && process.env.OPENAI_API_KEY) return 'openai';
  return process.env.ENT_TOOLS_API_KEY ? 'ent-tools' : 'openai';
}

export function imageModel(opts = {}) {
  if (opts.model) return opts.model;
  return provider() === 'ent-tools'
    ? (process.env.VW_IMAGE_MODEL || ENT_DEFAULT_MODEL)
    : (process.env.OPENAI_IMAGE_MODEL || 'gpt-image-1');
}

/* POST to whichever provider serves this model; both return a fetch-like response. */
function post(kind, model, body, contentType) {
  if (provider(model) === 'ent-tools') {
    return gatewayPost('/v1/proxy/azure-openai-images/v1/images/' + kind, body, { contentType });
  }
  const headers = { authorization: 'Bearer ' + need('OPENAI_API_KEY') };
  if (contentType) headers['content-type'] = contentType;
  return fetch('https://api.openai.com/v1/images/' + kind, { method: 'POST', headers, body });
}

export async function generatePNG(prompt, opts = {}) {
  const model  = imageModel(opts);
  const size   = opts.size  || '1536x1024';

  const body = {
    model,
    prompt,
    size,
    n: 1,
  };
  /* gpt-image quality: low | medium | high. Published art is always high. */
  if (model.startsWith('gpt-image-')) body.quality = opts.quality || process.env.VW_IMAGE_QUALITY || 'high';
  /* gpt-image models can emit true alpha; used for game sprites. */
  if (opts.background && model.startsWith('gpt-image-')) body.background = opts.background;
  if (model === 'dall-e-3') {
    body.quality = 'hd';
    body.size = '1792x1024';
  } else if (!model.startsWith('gpt-image-')) {
    body.response_format = 'b64_json';
  }

  const res = await post('generations', model, JSON.stringify(body), 'application/json');
  if (!res.ok) {
    const errText = await res.text();
    throw new Error('Image generation ' + res.status + ': ' + errText.slice(0, 600));
  }
  const json = await res.json();
  const item = json.data && json.data[0];
  if (!item) throw new Error('No image data returned');

  if (item.b64_json) return Buffer.from(item.b64_json, 'base64');
  if (item.url) {
    const r2 = await fetch(item.url);
    if (!r2.ok) throw new Error('Failed to fetch image URL');
    return Buffer.from(await r2.arrayBuffer());
  }
  throw new Error('No b64_json or url in image response');
}

/* generatePNGFromReference — image edit that conditions on a reference PNG.
   gpt-image-1 supports /v1/images/edits with an image input. We use this to
   produce a French-labeled twin that mirrors the EN composition. */
export async function generatePNGFromReference(prompt, refPath, opts = {}) {
  const model  = imageModel(opts);
  const size   = opts.size  || '1536x1024';

  /* refPath may be one path or several; with several, the prompt should say
     what each reference is for (first = style, second = cast, and so on). */
  const refs = Array.isArray(refPath) ? refPath : [refPath];

  const form = new FormData();
  form.append('model', model);
  form.append('prompt', prompt);
  form.append('size', size);
  form.append('n', '1');
  if (model.startsWith('gpt-image-')) form.append('quality', opts.quality || process.env.VW_IMAGE_QUALITY || 'high');
  refs.forEach((rp, i) => {
    const type = /\.jpe?g$/i.test(rp) ? 'image/jpeg' : 'image/png';
    form.append(refs.length > 1 ? 'image[]' : 'image', new Blob([readFileSync(rp)], { type }), 'reference-' + (i + 1) + (type === 'image/jpeg' ? '.jpg' : '.png'));
  });

  /* opts.mask: a PNG the same size as the (single) reference whose transparent
     pixels mark the area to repaint; the opaque area is kept (outpainting). */
  if (opts.mask) form.append('mask', new Blob([readFileSync(opts.mask)], { type: 'image/png' }), 'mask.png');
  const res = await post('edits', model, form);
  if (!res.ok) {
    const errText = await res.text();
    throw new Error('Image edit ' + res.status + ': ' + errText.slice(0, 600));
  }
  const json = await res.json();
  const item = json.data && json.data[0];
  if (!item) throw new Error('No image data returned from edits');
  if (item.b64_json) return Buffer.from(item.b64_json, 'base64');
  if (item.url) {
    const r2 = await fetch(item.url);
    return Buffer.from(await r2.arrayBuffer());
  }
  throw new Error('No b64_json or url in edits response');
}
