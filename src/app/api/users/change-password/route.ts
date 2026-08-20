import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/db';
import { verifyJWT, hashPassword } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const session = await verifyJWT(token);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { userId, newPassword } = await request.json();

    if (!userId || !newPassword || newPassword.trim().length < 6) {
      return NextResponse.json(
        { error: 'ID user tidak ditemukan atau password kurang dari 6 karakter' },
        { status: 400 }
      );
    }

    const targetUserId = parseInt(userId);
    if (isNaN(targetUserId)) {
      return NextResponse.json({ error: 'ID user tidak valid' }, { status: 400 });
    }

    // Role safeguard check
    // If caller is NOT an Admin, they can only modify their own password
    if (session.role !== 'ADMIN' && session.id !== targetUserId) {
      return NextResponse.json(
        { error: 'Anda tidak memiliki hak untuk mengubah password akun lain' },
        { status: 403 }
      );
    }

    const hashedPassword = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: targetUserId },
      data: { password: hashedPassword },
    });

    return NextResponse.json({
      success: true,
      message: 'Password berhasil diperbarui',
    });
  } catch (error: any) {
    console.error('Change password error:', error);
    return NextResponse.json(
      { error: 'Terjadi kesalahan pada server' },
      { status: 500 }
    );
  }
}
