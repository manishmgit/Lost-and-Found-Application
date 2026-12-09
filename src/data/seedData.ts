import { Post } from '../types/models';
import { StoredLocalUser } from './dataTypes';

export const LOGIN_HERO_IMAGE_URL =
  'https://images.unsplash.com/photo-1605433975283-263394f3514e?auto=format&fit=crop&w=1400&q=80';

export function simpleHash(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `h_${(hash >>> 0).toString(16)}`;
}

const now = Date.now();
const hoursAgo = (h: number) => new Date(now - h * 60 * 60 * 1000).toISOString();

export const SEED_USERS: StoredLocalUser[] = [
  {
    id: 'seed-user-karthik',
    email: 'karthik.mech@rnsit.ac.in',
    username: 'karthik_mech',
    passwordHash: simpleHash('rnsit123'),
    createdAt: hoursAgo(72),
  },
  {
    id: 'seed-user-rahul',
    email: 'rahul.cse@rnsit.ac.in',
    username: 'rahul_cse',
    passwordHash: simpleHash('rnsit123'),
    createdAt: hoursAgo(65),
  },
  {
    id: 'seed-user-ananya',
    email: 'ananya.ise@rnsit.ac.in',
    username: 'ananya_ise',
    passwordHash: simpleHash('rnsit123'),
    createdAt: hoursAgo(54),
  },
  {
    id: 'seed-user-meera',
    email: 'meera.ece@rnsit.ac.in',
    username: 'meera_ece',
    passwordHash: simpleHash('rnsit123'),
    createdAt: hoursAgo(40),
  },
];

export const SEED_POSTS: Post[] = [
  {
    id: 'seed-post-lost-1',
    authorId: 'seed-user-karthik',
    authorUsername: 'karthik_mech',
    section: 'lost',
    title: 'Black Casio fx-991ES Plus scientific calculator',
    body: 'Left it on the third bench row after the Strength of Materials tutorial in Room 204. It has a small white sticker with my initials KR on the back cover.',
    location: 'Mechanical Block',
    category: 'Electronics',
    imageUrls: [
      'https://images.unsplash.com/photo-1668930185267-1f3c19851b5b?auto=format&fit=crop&w=1000&q=80',
    ],
    status: 'open',
    createdAt: hoursAgo(3),
    updatedAt: hoursAgo(3),
  },
  {
    id: 'seed-post-lost-2',
    authorId: 'seed-user-rahul',
    authorUsername: 'rahul_cse',
    section: 'lost',
    title: 'Navy blue HP 65W laptop charger and power cord',
    body: 'Unplugged my laptop near the back wall outlet in the DBMS lab around 1:30 PM and walked out with only the laptop. The adapter has a navy Velcro cable tie wrapped around it.',
    location: 'CSE Block',
    category: 'Electronics',
    imageUrls: [
      'https://images.unsplash.com/photo-1650735310415-392ab5378954?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1586253634201-819749fa2d1f?auto=format&fit=crop&w=1000&q=80',
    ],
    status: 'open',
    createdAt: hoursAgo(7),
    updatedAt: hoursAgo(7),
  },
  {
    id: 'seed-post-lost-3',
    authorId: 'seed-user-ananya',
    authorUsername: 'ananya_ise',
    section: 'lost',
    title: 'RNSIT student ID card in clear holder with blue lanyard',
    body: 'Dropped my college ID card somewhere on the steps between the Gallery and the walkway toward ISE Block during the afternoon break. Name printed is Ananya Rao, 5th Sem ISE.',
    location: 'Gallery',
    category: 'ID Card',
    imageUrls: [
      'https://images.unsplash.com/photo-1578287011948-d47fd3375f06?auto=format&fit=crop&w=1000&q=80',
    ],
    status: 'open',
    createdAt: hoursAgo(14),
    updatedAt: hoursAgo(14),
  },
  {
    id: 'seed-post-lost-4',
    authorId: 'seed-user-meera',
    authorUsername: 'meera_ece',
    section: 'lost',
    title: 'Brushed silver stainless steel water bottle (750ml)',
    body: 'Left my insulated steel water bottle with a matte black screw cap beside the spectator bench at the edge of the court after evening practice.',
    location: 'Basketball Court',
    category: 'Bag or Bottle',
    imageUrls: [
      'https://images.unsplash.com/photo-1782582270361-262dac15aa4f?auto=format&fit=crop&w=1000&q=80',
    ],
    status: 'open',
    createdAt: hoursAgo(22),
    updatedAt: hoursAgo(22),
  },
  {
    id: 'seed-post-found-1',
    authorId: 'seed-user-ananya',
    authorUsername: 'ananya_ise',
    section: 'found',
    title: 'White spiral notebook with black pen inside reading hall',
    body: 'Found on the second-floor quiet study table near the reference section window. Contains handwritten Digital Signal Processing notes and a black gel pen clipped to the cover.',
    location: 'Central Library',
    category: 'Books and Notes',
    imageUrls: [
      'https://images.unsplash.com/photo-1598620616337-cb8f766489bd?auto=format&fit=crop&w=1000&q=80',
    ],
    status: 'open',
    createdAt: hoursAgo(4),
    updatedAt: hoursAgo(4),
  },
  {
    id: 'seed-post-found-2',
    authorId: 'seed-user-rahul',
    authorUsername: 'rahul_cse',
    section: 'found',
    title: 'Pair of silver keys with blue woven keychain',
    body: 'Picked up from the outdoor seating table near the tea counter around noon. Handed them over to the counter staff initially, now holding them safely if you can describe the tag.',
    location: 'Food Court / Canteen',
    category: 'Keys',
    imageUrls: [
      'https://images.unsplash.com/photo-1677144197789-94b5e185632f?auto=format&fit=crop&w=1000&q=80',
    ],
    status: 'open',
    createdAt: hoursAgo(10),
    updatedAt: hoursAgo(10),
  },
  {
    id: 'seed-post-found-3',
    authorId: 'seed-user-karthik',
    authorUsername: 'karthik_mech',
    section: 'found',
    title: 'Charcoal canvas backpack left by boundary bleachers',
    body: 'Spotted sitting alone after the inter-branch cricket practice ended at 5:30 PM. Contains a geometry box and an engineering drawing sheet tube. Submitted at the Admin Block reception desk.',
    location: 'Cricket and Football Ground',
    category: 'Bag or Bottle',
    imageUrls: [
      'https://images.unsplash.com/photo-1523469202498-5aca1ea1184b?auto=format&fit=crop&w=1000&q=80',
    ],
    status: 'open',
    createdAt: hoursAgo(26),
    updatedAt: hoursAgo(26),
  },
];
