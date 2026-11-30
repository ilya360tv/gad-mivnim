'use strict';

const { requireAdmin, httpError } = require('./_supabase');
const { CONSULTANTS } = require('../js/consultant-prices.js');

const BUCKET = 'consultant-pricing';
const FILE_LIMIT = 1024;
const MIME_TYPE = 'application/json';
const PAGE_SIZE = 100;
const ORDER_PATH = 'order.json';
const CORE_LABELS = new Map(CONSULTANTS.map(({ id, label }) => [id, label]));
const CUSTOM_ID = /^custom-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const LABEL_LIMIT = 80;
const HIDDEN_CONTROLS = /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/;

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

async function privateBucket() {
  const result = await storage('/bucket/' + BUCKET);
  if (storageError(result, 404, 'NoSuchBucket', 'Bucket not found')) { return null; }
  if (!result.ok || !result.data || result.data.id !== BUCKET || result.data.public !== false ||
      !Array.isArray(result.data.allowed_mime_types) || !result.data.allowed_mime_types.includes(MIME_TYPE)) {
    throw httpError(502, 'consultant_prices_storage_error');
  }
  return result.data;
}

async function createPrivateBucket() {
  const created = await storage('/bucket', {
    method: 'POST',
    headers: { 'Content-Type': MIME_TYPE },
    body: { id: BUCKET, name: BUCKET, public: false, file_size_limit: FILE_LIMIT, allowed_mime_types: [MIME_TYPE] }
  });
  const createdAsRequested = created.ok && created.data && created.data.name === BUCKET;
  const alreadyCreated = storageError(created, 409, 'BucketAlreadyExists', 'The resource already exists') ||
    storageError(created, 409, 'ResourceAlreadyExists', 'The resource already exists');
  if (!createdAsRequested && !alreadyCreated) { throw httpError(502, 'consultant_prices_storage_error'); }
  const bucket = await privateBucket();
  if (!bucket) { throw httpError(502, 'consultant_prices_storage_error'); }
  return bucket;
}

function validPrice(agorot) {
  return Number.isSafeInteger(agorot) && agorot >= 0;
}

function isCustom(id) {
  return typeof id === 'string' && CUSTOM_ID.test(id);
}

function isConsultant(id) {
  return CORE_LABELS.has(id) || isCustom(id);
}

function cleanLabel(value) {
  if (typeof value !== 'string') { return ''; }
  const label = value.trim();
  return label.length <= LABEL_LIMIT && !HIDDEN_CONTROLS.test(label) ? label : '';
}

async function readObject(path) {
  const result = await storage('/object/authenticated/' + BUCKET + '/' + path);
  if (storageError(result, 404, 'NoSuchKey', 'Object not found')) { return null; }
  if (!result.ok || !result.data || typeof result.data !== 'object' || Array.isArray(result.data)) {
    throw httpError(502, 'consultant_prices_storage_error');
  }
  return result.data;
}

async function writeObject(path, body, overwrite = true) {
  const key = BUCKET + '/' + path;
  const result = await storage('/object/' + key, {
    method: 'POST',
    headers: { 'Content-Type': MIME_TYPE, 'x-upsert': String(overwrite) },
    body
  });
  if (!overwrite && (storageError(result, 409, 'KeyAlreadyExists', 'The resource already exists') ||
      storageError(result, 409, 'ResourceAlreadyExists', 'The resource already exists'))) { return false; }
  if (!result.ok || !result.data || result.data.Key !== key) {
    throw httpError(502, 'consultant_prices_storage_error');
  }
  return true;
}

async function objectNames(prefix) {
  const names = new Set();
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const result = await storage('/object/list/' + BUCKET, {
      method: 'POST',
      headers: { 'Content-Type': MIME_TYPE },
      body: { prefix, limit: PAGE_SIZE, offset, sortBy: { column: 'name', order: 'asc' } }
    });
    if (!result.ok || !Array.isArray(result.data) || result.data.length > PAGE_SIZE ||
        !result.data.every((object) => object && typeof object.name === 'string')) {
      throw httpError(502, 'consultant_prices_storage_error');
    }
    const previousSize = names.size;
    for (const { name } of result.data) { names.add(name); }
    if (result.data.length < PAGE_SIZE) { return names; }
    if (names.size === previousSize) { throw httpError(502, 'consultant_prices_storage_error'); }
  }
}

function catalogPath(id) { return 'catalog/' + id + '.json'; }
function pricePath(id) { return id + '.json'; }

async function catalogRecord(id) {
  const record = await readObject(catalogPath(id));
  if (record === null || record.removed === true) { return record; }
  if (!isCustom(id) || !record.label || cleanLabel(record.label) !== record.label ||
      typeof record.createdAt !== 'string' || !Number.isFinite(Date.parse(record.createdAt))) {
    throw httpError(502, 'consultant_prices_storage_error');
  }
  return record;
}

async function readPriceRecord(id, missingIsZero) {
  const price = await readObject(pricePath(id));
  if (price === null && missingIsZero) { return { agorot: 0 }; }
  if (!price || !validPrice(price.agorot) ||
      (Object.hasOwn(price, 'label') && (!price.label || cleanLabel(price.label) !== price.label))) {
    throw httpError(502, 'consultant_prices_storage_error');
  }
  return price;
}

async function readActiveConsultants(names) {
  const ids = [...names].filter((name) => name.endsWith('.json')).map((name) => name.slice(0, -5)).filter(isConsultant);
  const removed = new Set();
  const custom = [];
  await Promise.all(ids.map(async (id) => {
    const record = await catalogRecord(id);
    if (!record) { throw httpError(502, 'consultant_prices_storage_error'); }
    if (record.removed === true) { removed.add(id); }
    else { custom.push({ id, label: record.label, createdAt: record.createdAt }); }
  }));
  custom.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.id.localeCompare(b.id));
  return CONSULTANTS.filter(({ id }) => !removed.has(id)).concat(custom.map(({ id, label }) => ({ id, label })));
}

async function list() {
  if (!(await privateBucket())) {
    return { consultants: CONSULTANTS, prices: Object.fromEntries(CONSULTANTS.map(({ id }) => [id, 0])) };
  }
  const [catalog, saved] = await Promise.all([objectNames('catalog'), objectNames('')]);
  const [consultants, order] = await Promise.all([
    readActiveConsultants(catalog),
    saved.has(ORDER_PATH) ? readOrder() : []
  ]);
  const rows = await Promise.all(applyOrder(consultants, order).map(async ({ id, label }) => {
    const price = saved.has(pricePath(id)) ? await readPriceRecord(id) : { agorot: 0 };
    const consultant = { id, label: price.label || label };
    if (CORE_LABELS.has(id) && consultant.label !== label) { consultant.renamed = true; }
    return { consultant, agorot: price.agorot };
  }));
  return {
    consultants: rows.map(({ consultant }) => consultant),
    prices: Object.fromEntries(rows.map(({ consultant, agorot }) => [consultant.id, agorot]))
  };
}

async function save(req, body) {
  await requireAdmin(req);

  const { consultant, agorot } = body;
  if (!isConsultant(consultant)) { throw httpError(400, 'bad_consultant'); }
  if (!validPrice(agorot)) { throw httpError(400, 'bad_consultant_price'); }
  const hasLabel = Object.hasOwn(body, 'label');
  const requestedLabel = hasLabel ? cleanLabel(body.label) : '';
  if (hasLabel && !requestedLabel) { throw httpError(400, 'bad_consultant_label'); }

  const bucket = await privateBucket();
  const record = bucket ? await catalogRecord(consultant) : null;
  if (record?.removed || (!record && isCustom(consultant))) { throw httpError(404, 'consultant_not_found'); }
  const defaultLabel = record ? record.label : CORE_LABELS.get(consultant);
  const prior = !hasLabel && bucket ? await readPriceRecord(consultant, true) : null;
  const label = requestedLabel || prior?.label || defaultLabel;
  if (!bucket) { await createPrivateBucket(); }

  const price = label === defaultLabel ? { agorot } : { agorot, label };
  await writeObject(pricePath(consultant), price);
  return { consultant, agorot, label };
}

async function add(req, body) {
  await requireAdmin(req);

  const id = body.consultant;
  const label = cleanLabel(body.label);
  if (!isCustom(id)) { throw httpError(400, 'bad_consultant'); }
  if (!label) { throw httpError(400, 'bad_consultant_label'); }

  if (!(await privateBucket())) { await createPrivateBucket(); }
  const created = await writeObject(catalogPath(id), { label, createdAt: new Date().toISOString() }, false);
  if (created) { return { consultant: { id, label }, agorot: 0 }; }

  const existing = await catalogRecord(id);
  if (!existing || existing.removed || existing.label !== label) {
    throw httpError(409, 'consultant_id_conflict');
  }
  const price = await readPriceRecord(id, true);
  return { consultant: { id, label: price.label || label }, agorot: price.agorot };
}

async function remove(req, body) {
  await requireAdmin(req);

  const { consultant } = body;
  if (!isConsultant(consultant)) { throw httpError(400, 'bad_consultant'); }

  const bucket = await privateBucket();
  const record = bucket ? await catalogRecord(consultant) : null;
  if (!record && isCustom(consultant)) { throw httpError(404, 'consultant_not_found'); }
  if (!record?.removed) {
    if (!bucket) { await createPrivateBucket(); }
    await writeObject(catalogPath(consultant), { removed: true });
  }
  return { consultant };
}

function validOrder(ids) {
  return Array.isArray(ids) && ids.every(isConsultant) && new Set(ids).size === ids.length;
}

async function readOrder() {
  const manifest = await readObject(ORDER_PATH);
  if (!manifest || !validOrder(manifest.order)) { throw httpError(502, 'consultant_prices_storage_error'); }
  return manifest.order;
}

function applyOrder(consultants, order) {
  const remaining = new Map(consultants.map((consultant) => [consultant.id, consultant]));
  const ordered = [];
  for (const id of order) {
    if (!remaining.has(id)) { continue; }
    ordered.push(remaining.get(id));
    remaining.delete(id);
  }
  return ordered.concat([...remaining.values()]);
}

function canStoreManifest(bucket, size) {
  return bucket.file_size_limit === null || Number(bucket.file_size_limit ?? FILE_LIMIT) >= size;
}

async function ensureManifestCapacity(bucket, manifest) {
  const size = Buffer.byteLength(JSON.stringify(manifest), 'utf8');
  if (canStoreManifest(bucket, size)) { return; }

  const current = await privateBucket();
  if (!current) { throw httpError(502, 'consultant_prices_storage_error'); }
  if (canStoreManifest(current, size)) { return; }

  const result = await storage('/bucket/' + BUCKET, {
    method: 'PUT',
    headers: { 'Content-Type': MIME_TYPE },
    body: { file_size_limit: size }
  });
  if (!result.ok) { throw httpError(502, 'consultant_prices_storage_error'); }
  const updated = await privateBucket();
  if (!updated || !canStoreManifest(updated, size)) { throw httpError(502, 'consultant_prices_storage_error'); }
}

async function order(req, body) {
  await requireAdmin(req);

  const ids = body.order;
  if (!validOrder(ids)) { throw httpError(400, 'bad_consultant_order'); }

  const bucket = await privateBucket();
  const consultants = bucket ? await readActiveConsultants(await objectNames('catalog')) : CONSULTANTS;
  const active = new Set(consultants.map(({ id }) => id));
  if (ids.length !== active.size || !ids.every((id) => active.has(id))) {
    throw httpError(409, 'consultant_catalog_changed');
  }

  const manifest = { order: ids };
  await ensureManifestCapacity(bucket || await createPrivateBucket(), manifest);
  await writeObject(ORDER_PATH, manifest);
  return manifest;
}

module.exports = { list, save, add, remove, order };

