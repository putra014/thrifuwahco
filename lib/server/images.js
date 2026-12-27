import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

const uploadDirectory = path.join(process.cwd(), 'public', 'uploads');
const imageExtensions = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
export const imageContentTypes = { '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const useEdgeOneBlob = process.env.EDGEONE_BLOB_ENABLED === 'true';
let blobStorePromise;

function getBlobStore() {
  if (!blobStorePromise) {
    blobStorePromise = import('@edgeone/pages-blob').then(({ getStore }) =>
      getStore(process.env.EDGEONE_BLOB_STORE || 'uwahco-product-images'));
  }
  return blobStorePromise;
}

export function detectImageType(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

export async function saveProductImage(buffer, mimeType) {
  const extension = imageExtensions[mimeType];
  const filename = `${randomUUID()}${extension}`;
  if (useEdgeOneBlob) {
    const store = await getBlobStore();
    await store.set(`products/${filename}`, buffer);
  } else {
    await fs.mkdir(uploadDirectory, { recursive: true });
    await fs.writeFile(path.join(uploadDirectory, filename), buffer, { flag: 'wx' });
  }
  return `/uploads/${filename}`;
}

export async function getProductImage(filename) {
  if (useEdgeOneBlob) {
    const store = await getBlobStore();
    const image = await store.get(`products/${filename}`, { type: 'arrayBuffer' });
    return image ? Buffer.from(image) : null;
  }
  try {
    return await fs.readFile(path.join(uploadDirectory, filename));
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}
