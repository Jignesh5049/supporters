import argon2 from 'argon2';
import { CURRENT_POLICY_VERSION } from '@supporters/shared';
import { createPrisma } from '../src/plugins/data';
import { ARGON2_OPTIONS } from '../src/modules/auth/auth.constants';
import { seedReferenceData } from './reference-data';

/**
 * Demo content for local and staging: businesses with products, services and posts, so the
 * feed, discover and search have something to show. Idempotent (a business that already
 * exists is left alone). Refuses to run against production. Run after `db:seed`, then
 * `search:reindex` to make it searchable.
 */
if (process.env.NODE_ENV === 'production') {
  throw new Error('Refusing to seed a production database');
}
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is not set');

const DEMO_PASSWORD = 'supporters-demo-password';

type Biz = {
  slug: string;
  name: string;
  type: 'manufacturer' | 'wholesaler' | 'retailer' | 'distributor' | 'brand' | 'service_provider';
  category: string;
  sub: string;
  city: string;
  about: string;
  year: number;
  verified: boolean;
  products: { title: string; description: string; rupees?: number; unit?: string; moq?: number }[];
  services: { title: string; description: string; rupees?: number; unit?: string }[];
  posts: { type: 'update' | 'offer' | 'product' | 'service'; body: string; offerTag?: string }[];
};

const BUSINESSES: Biz[] = [
  {
    slug: 'sharma-spices-mills',
    name: 'Sharma Spice Mills',
    type: 'manufacturer',
    category: 'agriculture-and-food',
    sub: 'spices',
    city: 'Jaipur',
    about: 'Family-run mill grinding whole spices since 1989. FSSAI licensed, bulk orders welcome.',
    year: 1989,
    verified: true,
    products: [
      {
        title: 'Turmeric Powder (Salem, 5% curcumin)',
        description: 'Stone-ground, lab tested, sold in 25 kg sacks.',
        rupees: 140,
        unit: 'kg',
        moq: 100,
      },
      {
        title: 'Red Chilli Powder (Guntur)',
        description: 'Medium heat, bright colour, no added dye.',
        rupees: 210,
        unit: 'kg',
        moq: 100,
      },
    ],
    services: [],
    posts: [
      { type: 'update', body: 'New grinding line installed: we can now ship 5 tonnes a day.' },
      {
        type: 'offer',
        body: 'Festival season stock-up. Order 500 kg or more of any powder.',
        offerTag: '8% off',
      },
    ],
  },
  {
    slug: 'kaveri-textiles',
    name: 'Kaveri Textiles',
    type: 'wholesaler',
    category: 'apparel-and-textiles',
    sub: 'fabrics',
    city: 'Surat',
    about:
      'Wholesale suppliers of dress material, georgette and cotton blends to retailers across India.',
    year: 2004,
    verified: true,
    products: [
      {
        title: 'Premium Georgette Fabric',
        description: '44 inch width, 60 GSM, 40 colours ready.',
        rupees: 85,
        unit: 'metre',
        moq: 500,
      },
      {
        title: 'Cotton Poplin Shirting',
        description: 'Yarn-dyed, 58 inch, pre-shrunk.',
        rupees: 110,
        unit: 'metre',
        moq: 300,
      },
    ],
    services: [],
    posts: [
      { type: 'update', body: 'Our winter catalogue is out: 120 new designs in wool blends.' },
      { type: 'product', body: 'Back in stock: best-selling georgette in 40 colours.' },
    ],
  },
  {
    slug: 'bharat-tmt-steel',
    name: 'Bharat TMT & Steel',
    type: 'distributor',
    category: 'building-and-construction',
    sub: 'steel-and-tmt-bars',
    city: 'Raipur',
    about:
      'Authorised distributor of Fe500D TMT bars and structural steel for builders and contractors.',
    year: 2011,
    verified: true,
    products: [
      {
        title: 'Fe500D TMT Bars (8 to 32 mm)',
        description: 'ISI marked, delivered to site in 12 m lengths.',
        rupees: 62000,
        unit: 'tonne',
        moq: 5,
      },
      {
        title: 'MS Angles and Channels',
        description: 'IS 2062 grade, cut-to-length on request.',
        rupees: 58000,
        unit: 'tonne',
        moq: 3,
      },
    ],
    services: [
      {
        title: 'Bar Bending and Cutting',
        description: 'On-site or in-yard bar bending to your drawings.',
        rupees: 4500,
        unit: 'tonne',
      },
    ],
    posts: [
      { type: 'update', body: 'Rates revised this week. Call for today’s quote on bulk orders.' },
    ],
  },
  {
    slug: 'nova-packaging',
    name: 'Nova Packaging Solutions',
    type: 'manufacturer',
    category: 'packaging-and-printing',
    sub: 'corrugated-boxes',
    city: 'Ahmedabad',
    about: 'Corrugated boxes, mono cartons and custom printed packaging for FMCG and e-commerce.',
    year: 2016,
    verified: false,
    products: [
      {
        title: '5-ply Corrugated Shipping Box',
        description: 'Custom sizes, 150 GSM kraft, printed in up to 2 colours.',
        rupees: 22,
        unit: 'piece',
        moq: 1000,
      },
    ],
    services: [
      {
        title: 'Custom Packaging Design',
        description: 'Dielines, structural design and print-ready artwork.',
        rupees: 8000,
        unit: 'project',
      },
    ],
    posts: [
      {
        type: 'offer',
        body: 'Launch offer for first-time buyers on custom printed boxes.',
        offerTag: '10% off',
      },
    ],
  },
  {
    slug: 'greenfield-organics',
    name: 'Greenfield Organics',
    type: 'brand',
    category: 'agriculture-and-food',
    sub: 'packaged-food',
    city: 'Pune',
    about: 'Organic jaggery, cold-pressed oils and millets sourced directly from farmer groups.',
    year: 2019,
    verified: true,
    products: [
      {
        title: 'Organic Jaggery Powder',
        description: 'Chemical-free, 1 kg pouches, shelf life 12 months.',
        rupees: 95,
        unit: 'kg',
        moq: 50,
      },
      {
        title: 'Cold-pressed Groundnut Oil',
        description: 'Wood-pressed, filtered, 5 litre cans.',
        rupees: 780,
        unit: 'can',
        moq: 20,
      },
    ],
    services: [],
    posts: [
      {
        type: 'update',
        body: 'We now supply 40 stores across Maharashtra. Dealers, get in touch.',
      },
      { type: 'product', body: 'New: ragi and jowar flour, stone-ground in small batches.' },
    ],
  },
  {
    slug: 'techlink-it-services',
    name: 'TechLink IT Services',
    type: 'service_provider',
    category: 'business-services',
    sub: 'digital-marketing',
    city: 'Bengaluru',
    about: 'Websites, catalogues and digital marketing for small manufacturers and traders.',
    year: 2017,
    verified: true,
    products: [],
    services: [
      {
        title: 'Business Website and Catalogue',
        description: 'Five-page responsive site with product catalogue, delivered in two weeks.',
        rupees: 25000,
        unit: 'project',
      },
      {
        title: 'Monthly Digital Marketing',
        description: 'Search, social and WhatsApp campaigns with a monthly report.',
        rupees: 12000,
        unit: 'month',
      },
    ],
    posts: [{ type: 'service', body: 'Slots open for new clients this month. Book a free audit.' }],
  },
  {
    slug: 'madras-auto-components',
    name: 'Madras Auto Components',
    type: 'manufacturer',
    category: 'automotive',
    sub: 'auto-parts',
    city: 'Chennai',
    about: 'Brake pads, clutch plates and filters for two-wheelers and light commercial vehicles.',
    year: 2001,
    verified: true,
    products: [
      {
        title: 'Disc Brake Pads (Two-wheeler)',
        description: 'Sintered, fits most 100 to 200 cc bikes, OEM tested.',
        rupees: 180,
        unit: 'set',
        moq: 200,
      },
    ],
    services: [],
    posts: [
      {
        type: 'update',
        body: 'We exhibited at the Auto Expo. Thank you to everyone who stopped by.',
      },
    ],
  },
  {
    slug: 'lakshmi-home-furnishings',
    name: 'Lakshmi Home Furnishings',
    type: 'retailer',
    category: 'home-and-furniture',
    sub: 'furniture',
    city: 'Hyderabad',
    about: 'Sofas, beds and modular wardrobes, made to order with a two-year warranty.',
    year: 2013,
    verified: false,
    products: [
      {
        title: '3-seater Fabric Sofa',
        description: 'Solid sal wood frame, high-density foam, choice of 30 fabrics.',
        rupees: 28500,
        unit: 'piece',
        moq: 1,
      },
    ],
    services: [
      {
        title: 'Modular Wardrobe Installation',
        description: 'Measurement, design and on-site installation.',
        unit: 'job',
      },
    ],
    posts: [
      {
        type: 'offer',
        body: 'Free delivery within the city on every sofa order this month.',
        offerTag: 'Free delivery',
      },
    ],
  },
];

const prisma = createPrisma(databaseUrl);
await seedReferenceData(prisma);
const passwordHash = await argon2.hash(DEMO_PASSWORD, { type: argon2.argon2id, ...ARGON2_OPTIONS });

let created = 0;
for (const [index, biz] of BUSINESSES.entries()) {
  if (await prisma.business.findUnique({ where: { slug: biz.slug }, select: { id: true } }))
    continue;

  const [category, sub, city] = await Promise.all([
    prisma.category.findUnique({ where: { slug: biz.category } }),
    prisma.category.findUnique({ where: { slug: biz.sub } }),
    prisma.city.findFirst({ where: { name: biz.city } }),
  ]);
  if (!category || !city) {
    process.stdout.write(`Skipped ${biz.name}: missing category or city.\n`);
    continue;
  }

  const phone = `+9190000001${String(index).padStart(2, '0')}`;
  const owner = await prisma.user.upsert({
    where: { phone },
    update: {},
    create: {
      name: `${biz.name} (demo)`,
      phone,
      passwordHash,
      cityId: city.id,
      consents: { create: { policyVersion: CURRENT_POLICY_VERSION } },
    },
  });

  const now = Date.now();
  const hoursAgo = (n: number) => new Date(now - n * 3_600_000);
  const business = await prisma.business.create({
    data: {
      ownerUserId: owner.id,
      slug: biz.slug,
      name: biz.name,
      type: biz.type,
      categoryId: category.id,
      subcategoryId: sub?.id ?? null,
      cityId: city.id,
      stateId: city.stateId,
      about: biz.about,
      establishedYear: biz.year,
      verificationStatus: biz.verified ? 'verified' : 'none',
      verifiedAt: biz.verified ? hoursAgo(24 * 30) : null,
      profileCompletion: 80,
    },
  });

  const products = [];
  for (const [i, p] of biz.products.entries()) {
    products.push(
      await prisma.product.create({
        data: {
          businessId: business.id,
          categoryId: sub?.id ?? category.id,
          title: p.title,
          description: p.description,
          pricePaise: p.rupees ? BigInt(p.rupees) * 100n : null,
          unit: p.unit ?? null,
          moq: p.moq ?? null,
          status: 'published',
          publishedAt: hoursAgo(72 + i),
        },
      }),
    );
  }
  const services = [];
  for (const [i, s] of biz.services.entries()) {
    services.push(
      await prisma.service.create({
        data: {
          businessId: business.id,
          categoryId: sub?.id ?? category.id,
          title: s.title,
          description: s.description,
          pricePaise: s.rupees ? BigInt(s.rupees) * 100n : null,
          priceUnit: s.unit ?? null,
          status: 'published',
          publishedAt: hoursAgo(72 + i),
        },
      }),
    );
  }

  for (const [i, post] of biz.posts.entries()) {
    await prisma.post.create({
      data: {
        businessId: business.id,
        type: post.type,
        body: post.body,
        offerTag: post.offerTag ?? null,
        offerEndsAt: post.offerTag ? new Date(now + 14 * 86_400_000) : null,
        productId: post.type === 'product' ? (products[0]?.id ?? null) : null,
        serviceId: post.type === 'service' ? (services[0]?.id ?? null) : null,
        status: 'published',
        // Spread across the last two days so the feed has an order.
        publishedAt: hoursAgo(2 + index * 5 + i * 11),
      },
    });
  }
  created += 1;
}

await prisma.$disconnect();
process.stdout.write(
  `Seeded ${created} demo businesses (owners sign in with ${DEMO_PASSWORD}). Run search:reindex next.\n`,
);
