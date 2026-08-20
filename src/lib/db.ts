import { PrismaClient } from '../generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';

let prisma: PrismaClient;

const getConnectionString = () => {
  return process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/apotek_hikmah';
};

const isLocalhost = (url: string) => {
  return url.includes('localhost') || url.includes('127.0.0.1');
};

const connectionString = getConnectionString();

// Configure the connection pool
const pool = new pg.Pool({
  connectionString,
  ssl: isLocalhost(connectionString) ? false : { rejectUnauthorized: false },
});

const adapter = new PrismaPg(pool);

if (process.env.NODE_ENV === 'production') {
  prisma = new PrismaClient({ adapter });
} else {
  const globalWithPrisma = global as typeof globalThis & {
    prisma?: PrismaClient;
  };
  if (!globalWithPrisma.prisma) {
    globalWithPrisma.prisma = new PrismaClient({ adapter });
  }
  prisma = globalWithPrisma.prisma;
}

export { prisma };
