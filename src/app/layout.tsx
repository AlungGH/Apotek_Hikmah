import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Apotek Hikmah - Sistem Registrasi Obat',
  description: 'Sistem pendataan obat cepat, praktis, dan modern untuk Apotek Hikmah. Kelola daftar harga modal, harga jual, dan keuntungan secara real-time.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body>
        {children}
      </body>
    </html>
  );
}
