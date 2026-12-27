import { NextResponse } from 'next/server';
import { getSupabaseAdminContext } from '../../../../../lib/server/supabase-auth';
import { createServiceClient } from '../../../../../lib/server/supabase-admin';
import { jsonError, serverError } from '../../../../../lib/server/responses';

export const dynamic = 'force-dynamic';
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function getTarget(requestParams) {
  const { user, isAdmin } = await getSupabaseAdminContext();
  if (!user) return { response: jsonError('Silakan masuk terlebih dahulu.', 401) };
  if (!isAdmin) return { response: jsonError('Akses admin diperlukan.', 403) };

  const { id } = await requestParams;
  if (!uuidPattern.test(id)) return { response: jsonError('ID anggota tidak valid.', 400) };
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { response: jsonError('Fitur pengelolaan akun belum dikonfigurasi di server.', 503) };
  }

  const service = createServiceClient();
  const { data: adminAccount, error: adminError } = await service
    .from('admin_accounts').select('user_id').eq('user_id', id).maybeSingle();
  if (adminError) throw adminError;
  if (adminAccount) return { response: jsonError('Akun admin tidak dapat dikelola dari daftar anggota.', 403) };

  const { data: member, error: memberError } = await service
    .from('profiles').select('id,name,email').eq('id', id).maybeSingle();
  if (memberError) throw memberError;
  if (!member) return { response: jsonError('Anggota tidak ditemukan.', 404) };
  return { service, member };
}

export async function PATCH(request, { params }) {
  try {
    const target = await getTarget(params);
    if (target.response) return target.response;

    const body = await request.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!name || name.length > 100 || !email || email.length > 254 || !emailPattern.test(email)) {
      return jsonError('Nama dan email anggota harus valid.', 400);
    }

    const { service, member } = target;
    if (email !== member.email.toLowerCase()) {
      const { data: duplicate, error: duplicateError } = await service
        .from('profiles').select('id').eq('email', email).neq('id', member.id).maybeSingle();
      if (duplicateError) throw duplicateError;
      if (duplicate) return jsonError('Email sudah digunakan anggota lain.', 409);

      const { error: authUpdateError } = await service.auth.admin.updateUserById(member.id, { email });
      if (authUpdateError) return jsonError('Email akun tidak dapat diperbarui. Periksa email dan coba lagi.', 400);
    }

    const { error: profileUpdateError } = await service
      .from('profiles').update({ name, email }).eq('id', member.id);
    if (profileUpdateError) {
      if (email !== member.email.toLowerCase()) {
        await service.auth.admin.updateUserById(member.id, { email: member.email });
      }
      throw profileUpdateError;
    }

    return NextResponse.json({ message: 'Data anggota diperbarui.' });
  } catch (error) {
    if (error instanceof SyntaxError) return jsonError('Data anggota tidak valid.', 400);
    return serverError(error, 'Supabase member update failed');
  }
}

export async function DELETE(_request, { params }) {
  try {
    const target = await getTarget(params);
    if (target.response) return target.response;
    const { service, member } = target;

    const { count, error: orderError } = await service
      .from('orders').select('id', { count: 'exact', head: true }).eq('user_id', member.id);
    if (orderError) throw orderError;
    if (count > 0) {
      return jsonError('Akun anggota memiliki riwayat pesanan dan tidak dapat dihapus.', 409);
    }

    const { error } = await service.auth.admin.deleteUser(member.id);
    if (error) throw error;
    return NextResponse.json({ message: 'Akun anggota dihapus.' });
  } catch (error) {
    return serverError(error, 'Supabase member deletion failed');
  }
}
