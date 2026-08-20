import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/db';
import { verifyJWT } from '@/lib/auth';

export async function GET() {
  try {
    const medicines = await prisma.medicine.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(medicines);
  } catch (error: any) {
    console.error('Fetch medicines error:', error);
    return NextResponse.json(
      { error: 'Gagal mengambil data obat' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const session = await verifyJWT(token);
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Hanya Admin yang dapat mendaftarkan obat baru' },
        { status: 403 }
      );
    }

    const { name, manufacturer, costPrice, sellingPrice } = await request.json();

    if (!name || !manufacturer || costPrice === undefined || sellingPrice === undefined) {
      return NextResponse.json(
        { error: 'Semua field (Nama, Pabrik, Harga Modal, Harga Jual) harus diisi' },
        { status: 400 }
      );
    }

    const cPrice = parseFloat(costPrice);
    const sPrice = parseFloat(sellingPrice);

    if (isNaN(cPrice) || isNaN(sPrice)) {
      return NextResponse.json(
        { error: 'Harga harus berupa angka yang valid' },
        { status: 400 }
      );
    }

    if (cPrice < 0 || sPrice < 0) {
      return NextResponse.json(
        { error: 'Harga tidak boleh negatif' },
        { status: 400 }
      );
    }

    const medicine = await prisma.medicine.create({
      data: {
        name: name.trim(),
        manufacturer: manufacturer.trim(),
        costPrice: cPrice,
        sellingPrice: sPrice,
      },
    });

    return NextResponse.json(medicine, { status: 201 });
  } catch (error: any) {
    console.error('Create medicine error:', error);
    return NextResponse.json(
      { error: 'Gagal menambahkan data obat' },
      { status: 500 }
    );
  }
}
