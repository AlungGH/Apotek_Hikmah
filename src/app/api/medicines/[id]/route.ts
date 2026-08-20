import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/db';
import { verifyJWT } from '@/lib/auth';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PUT(request: Request, { params }: RouteParams) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const session = await verifyJWT(token);
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Hanya Admin yang dapat mengubah data obat' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const { name, manufacturer, costPrice, sellingPrice } = await request.json();

    if (!name || !manufacturer || costPrice === undefined || sellingPrice === undefined) {
      return NextResponse.json(
        { error: 'Semua field harus diisi' },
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

    const medicineId = parseInt(id);
    if (isNaN(medicineId)) {
      return NextResponse.json(
        { error: 'ID obat tidak valid' },
        { status: 400 }
      );
    }

    const medicine = await prisma.medicine.update({
      where: { id: medicineId },
      data: {
        name: name.trim(),
        manufacturer: manufacturer.trim(),
        costPrice: cPrice,
        sellingPrice: sPrice,
      },
    });

    return NextResponse.json(medicine);
  } catch (error: any) {
    console.error('Update medicine error:', error);
    return NextResponse.json(
      { error: 'Gagal memperbarui data obat' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const session = await verifyJWT(token);
    if (!session || session.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Hanya Admin yang dapat menghapus data obat' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const medicineId = parseInt(id);

    if (isNaN(medicineId)) {
      return NextResponse.json(
        { error: 'ID obat tidak valid' },
        { status: 400 }
      );
    }

    await prisma.medicine.delete({
      where: { id: medicineId },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Delete medicine error:', error);
    return NextResponse.json(
      { error: 'Gagal menghapus data obat' },
      { status: 500 }
    );
  }
}
