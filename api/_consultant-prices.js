'use strict';

const { requireAdmin, httpError } = require('./_supabase');
const { CONSULTANTS } = require('../js/consultant-prices.js');

const BUCKET = 'consultant-pricing';
const FILE_LIMIT = 1024;
const MIME_TYPE = 'application/json';
const IDS = CONSULTANTS.map(({ id }) => id);

async function storage(path, { method = 'GET', body, headers = {} } = {}) {
  const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) { throw httpError(500, 'server_not_configured'); }

  try {
    const response = await fetch(url + '/storage/v1' + path, {
      method,
      headers: { apikey: key, Authorization: 'Bearer ' + key, 'Cache-Control': 'no-store', ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(8000)
    });
    return { ok: response.ok, status: response.status, data: await response.json() };
  } catch {
    throw httpError(502, 'consultant_prices_storage_error');
  }
}

// Older Storage responses can use HTTP 400 with the specific status in the JSON body.
function storageError(result, status, code, legacyMessage) {
  if (result.ok || !result.data || (result.status !== status && result.status !== 400)) { return false; }
  const { data } = result;
  return data.code === code || (Number(data.statusCode) === status && !data.code && data.message === legacyMessage);
}

async function privateBucketExists() {
  const result = await storage('/bucket/' + BUCKET);
  if (storageError(result, 404, 'NoSuchBucket', 'Bucket not found')) { return false; }
  if (!result.ok || !result.data || result.data.id !== BUCKET || result.data.public !== false ||
      !Array.isArray(result.data.allowed_mime_types) || !result.data.allowed_mime_types.includes(MIME_TYPE)) {
    throw httpError(502, 'consultant_prices_storage_error');
  }
  return true;
}

async function ensurePrivateBucket() {
  if (await privateBucketExists()) { return; }

  const created = await storage('/bucket', {
    method: 'POST',
    headers: { 'Content-Type': MIME_TYPE },
    body: { id: BUCKET, name: BUCKET, public: false, file_size_limit: FILE_LIMIT, allowed_mime_types: [MIME_TYPE] }
  });
  const createdAsRequested = created.ok && created.data && created.data.name === BUCKET;
  const alreadyCreated = storageError(created, 409, 'BucketAlreadyExists', 'The resource already exists') ||
    storageError(created, 409, 'ResourceAlreadyExists', 'The resource already exists');
  if ((!createdAsRequested && !alreadyCreated) || !(await privateBucketExists())) {
    throw httpError(502, 'consultant_prices_storage_error');
  }
}

function validPrice(agorot) {
  return Number.isSafeInteger(agorot) && agorot >= 0;
}

async function list() {
  const prices = Object.fromEntries(IDS.map((id) => [id, 0]));
  if (!(await privateBucketExists())) { return { prices }; }

  const limit = IDS.length + 1;
  const objects = await storage('/object/list/' + BUCKET, {
    method: 'POST',
    headers: { 'Content-Type': MIME_TYPE },
    body: { prefix: '', limit }
  });
  if (!objects.ok || !Array.isArray(objects.data) || objects.data.length >= limit ||
      !objects.data.every((object) => object && typeof object.name === 'string')) {
    throw httpError(502, 'consultant_prices_storage_error');
  }

  const saved = new Set(objects.data.map(({ name }) => name));
  await Promise.all(IDS.filter((id) => saved.has(id + '.json')).map(async (id) => {
    const price = await storage('/object/authenticated/' + BUCKET + '/' + id + '.json');
    if (!price.ok || !price.data || !validPrice(price.data.agorot)) {
      throw httpError(502, 'consultant_prices_storage_error');
    }
    prices[id] = price.data.agorot;
  }));
  return { prices };
}

async function save(req, body) {
  await requireAdmin(req);

  const { consultant, agorot } = body;
  if (!IDS.includes(consultant)) { throw httpError(400, 'bad_consultant'); }
  if (!validPrice(agorot)) { throw httpError(400, 'bad_consultant_price'); }

  await ensurePrivateBucket();
  const path = BUCKET + '/' + consultant + '.json';
  const result = await storage('/object/' + path, {
    method: 'POST',
    headers: { 'Content-Type': MIME_TYPE, 'x-upsert': 'true' },
    body: { agorot }
  });
  if (!result.ok || !result.data || result.data.Key !== path) {
    throw httpError(502, 'consultant_prices_storage_error');
  }
  return { consultant, agorot };
}

module.exports = { list, save };
