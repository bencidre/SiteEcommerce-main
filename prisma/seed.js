// prisma/seed.js
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL || 'admin@site.com';
  const plain = process.env.ADMIN_PASS  || 'admin123'; // troque depois!
  const senha = await bcrypt.hash(plain, 10);

  const admin = await prisma.usuario.upsert({
    where: { email },
    update: { senha, superusuario: 'ADMIN', nome: 'Admin' },
    create: { email, nome: 'Admin', senha, superusuario: 'ADMIN' },
  });

  console.log('Admin pronto:', { email: admin.email, id: admin.id });
}

main().catch(e => { console.error(e); process.exit(1); })
      .finally(() => prisma.$disconnect());
