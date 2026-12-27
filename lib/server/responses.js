import { NextResponse } from 'next/server';

export function jsonError(message, status) {
  return NextResponse.json({ error: message }, { status });
}

export function serverError(error, label = 'Next.js API error') {
  console.error(`${label}:`, error?.code || error?.message || 'Unknown error');
  const unavailable = ['ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND', 'ER_ACCESS_DENIED_ERROR', 'ER_BAD_DB_ERROR'].includes(error?.code);
  return jsonError(unavailable ? 'Database belum tersedia. Periksa konfigurasi koneksi database.' : 'Terjadi kesalahan pada server.', unavailable ? 503 : 500);
}
