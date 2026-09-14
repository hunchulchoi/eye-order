import 'server-only';

import { CreateBucketCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { databasePool } from './database';

const supportedTypes = new Map([['image/jpeg', 'jpg'], ['image/png', 'png'], ['image/webp', 'webp']]);
const maximumBytes = 5 * 1024 * 1024;

function storageConfig() {
  const endpoint = process.env.S3_ENDPOINT;
  const bucket = process.env.S3_BUCKET;
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
  const region = process.env.S3_REGION ?? 'us-east-1';
  const forcePathStyle = process.env.S3_FORCE_PATH_STYLE !== 'false';
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) throw new Error('IMAGE_STORAGE_UNAVAILABLE');
  return { endpoint, bucket, accessKeyId, secretAccessKey, region, forcePathStyle };
}

function storage() {
  const config = storageConfig();
  return { bucket: config.bucket, client: new S3Client({ endpoint: config.endpoint, region: config.region, forcePathStyle: config.forcePathStyle, credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey } }) };
}

async function ensureBucket(client: S3Client, bucket: string) {
  try { await client.send(new CreateBucketCommand({ Bucket: bucket })); }
  catch (error) {
    const name = error instanceof Error ? error.name : '';
    if (name !== 'BucketAlreadyOwnedByYou' && name !== 'BucketAlreadyExists') throw error;
  }
}

export async function putProductImage(productId: string, file: File) {
  const extension = supportedTypes.get(file.type);
  if (!extension || file.size < 1 || file.size > maximumBytes) throw new Error('INVALID_IMAGE');
  const product = await databasePool().query('SELECT id FROM products WHERE id = $1', [productId]);
  if (!product.rows[0]) throw new Error('NOT_FOUND');
  const { bucket, client } = storage();
  await ensureBucket(client, bucket);
  const key = `products/${productId}/thumbnail.${extension}`;
  await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: Buffer.from(await file.arrayBuffer()), ContentType: file.type, CacheControl: 'private, max-age=300' }));
  await databasePool().query('UPDATE products SET image_key = $2, updated_at = now() WHERE id = $1', [productId, key]);
  return { imageUrl: `/api/v1/products/${productId}/image` };
}

export async function getProductImage(productId: string) {
  const product = await databasePool().query<{ imageKey: string | null }>('SELECT image_key AS "imageKey" FROM products WHERE id = $1', [productId]);
  const imageKey = product.rows[0]?.imageKey;
  if (!imageKey) throw new Error('NOT_FOUND');
  const { bucket, client } = storage();
  const object = await client.send(new GetObjectCommand({ Bucket: bucket, Key: imageKey }));
  if (!object.Body) throw new Error('NOT_FOUND');
  return { body: object.Body.transformToWebStream(), contentType: object.ContentType ?? 'application/octet-stream', contentLength: object.ContentLength };
}
