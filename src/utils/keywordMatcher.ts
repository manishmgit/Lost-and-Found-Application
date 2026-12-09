import { KEYWORD_STOP_WORDS } from '../constants/campus';
import {
  ItemCategory,
  KeywordMatchAnalysis,
  KeywordMatchCandidate,
  Post,
  PostSection,
} from '../types/models';

const SYNONYM_CANONICAL: Record<string, string> = {
  calc: 'calculator',
  casio: 'casio',
  earphones: 'earbud',
  earphone: 'earbud',
  earbuds: 'earbud',
  airpods: 'earbud',
  airpod: 'earbud',
  headphones: 'headphone',
  headset: 'headphone',
  flask: 'bottle',
  sipper: 'bottle',
  thermos: 'bottle',
  waterbottle: 'bottle',
  spectacles: 'glasses',
  specs: 'glasses',
  eyeglass: 'glasses',
  eyeglasses: 'glasses',
  sunglasses: 'glasses',
  backpack: 'bag',
  rucksack: 'bag',
  handbag: 'bag',
  pouch: 'pouch',
  adapter: 'charger',
  powerbank: 'powerbank',
  notebook: 'book',
  notebooks: 'book',
  textbook: 'book',
  textbooks: 'book',
  record: 'book',
  keychain: 'key',
  keys: 'key',
  usn: 'id',
  lanyard: 'id',
  identity: 'id',
  wallet: 'wallet',
  purse: 'wallet',
  watch: 'watch',
  smartwatch: 'watch',
  pen: 'pen',
  pendrive: 'usb',
  usb: 'usb',
  umbrella: 'umbrella',
};

const LOCATION_NOISE_WORDS = new Set<string>([
  'block',
  'court',
  'ground',
  'lot',
  'complex',
  'gate',
  'post',
  'counter',
  'mini',
  'and',
  'the',
  'dr',
  'r',
  'n',
  'shetty',
]);

function normalizeToken(raw: string): string {
  let token = raw.toLowerCase().trim();
  if (!token) {
    return '';
  }

  if (SYNONYM_CANONICAL[token]) {
    return SYNONYM_CANONICAL[token];
  }

  // Light plural normalization for common English nouns
  if (token.length > 4 && token.endsWith('ies')) {
    token = token.slice(0, -3) + 'y';
  } else if (token.length > 4 && token.endsWith('es') && !token.endsWith('ses')) {
    token = token.slice(0, -2);
  } else if (token.length > 3 && token.endsWith('s') && !token.endsWith('ss')) {
    token = token.slice(0, -1);
  }

  return SYNONYM_CANONICAL[token] ?? token;
}

export function extractKeywords(text: string): string[] {
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of cleaned) {
    if (KEYWORD_STOP_WORDS.has(raw)) {
      continue;
    }
    const normalized = normalizeToken(raw);
    if (!normalized || normalized.length < 2 || KEYWORD_STOP_WORDS.has(normalized)) {
      continue;
    }
    if (!seen.has(normalized)) {
      seen.add(normalized);
      result.push(normalized);
    }
  }

  return result;
}

function extractLocationKeywords(location: string): string[] {
  return location
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length >= 2 && !LOCATION_NOISE_WORDS.has(word));
}

function scoreCandidate(
  draftTitleKeywords: Set<string>,
  draftBodyKeywords: Set<string>,
  draftLocation: string,
  draftLocationTokens: Set<string>,
  draftCategory: ItemCategory | null | undefined,
  candidate: Post
): KeywordMatchCandidate | null {
  if (candidate.status !== 'open') {
    return null;
  }

  const candidateTitleKeywords = new Set(extractKeywords(candidate.title));
  const candidateBodyKeywords = new Set(extractKeywords(candidate.body));
  const candidateAllKeywords = new Set([...candidateTitleKeywords, ...candidateBodyKeywords]);

  const draftAllKeywords = new Set([...draftTitleKeywords, ...draftBodyKeywords]);
  const matchedKeywords: string[] = [];
  let keywordScore = 0;

  for (const kw of draftAllKeywords) {
    if (candidateAllKeywords.has(kw)) {
      matchedKeywords.push(kw);
      const inDraftTitle = draftTitleKeywords.has(kw);
      const inCandidateTitle = candidateTitleKeywords.has(kw);
      if (inDraftTitle && inCandidateTitle) {
        keywordScore += 5;
      } else if (inDraftTitle || inCandidateTitle) {
        keywordScore += 3.5;
      } else {
        keywordScore += 2;
      }
    }
  }

  const sameLocation =
    draftLocation.trim().toLowerCase() === candidate.location.trim().toLowerCase();

  let locationBonus = 0;
  if (sameLocation) {
    locationBonus = 3;
  } else {
    const candidateLocTokens = extractLocationKeywords(candidate.location);
    for (const locToken of candidateLocTokens) {
      if (draftLocationTokens.has(locToken) || draftAllKeywords.has(locToken)) {
        locationBonus = 1.5;
        break;
      }
    }
  }

  let categoryBonus = 0;
  if (
    draftCategory &&
    candidate.category &&
    draftCategory !== 'Other' &&
    draftCategory === candidate.category
  ) {
    categoryBonus = 1.5;
  }

  // Require at least one meaningful item keyword overlap so unrelated items in the same building do not falsely match
  if (matchedKeywords.length === 0) {
    return null;
  }

  const totalScore = keywordScore + locationBonus + categoryBonus;
  // Minimum confidence threshold
  if (totalScore < 3.5 && matchedKeywords.length < 2 && !sameLocation) {
    return null;
  }

  return {
    post: candidate,
    score: totalScore,
    matchedKeywords,
    sameLocation,
  };
}

export function findMatchingPostsForDraft(
  section: PostSection,
  draft: {
    title: string;
    body: string;
    location: string;
    category?: ItemCategory | null;
  },
  allPosts: Post[],
  currentUserId?: string
): KeywordMatchAnalysis {
  const titleKeywords = extractKeywords(draft.title);
  const bodyKeywords = extractKeywords(draft.body);
  const locKeywords = extractLocationKeywords(draft.location);
  const locationTokens = new Set(locKeywords);

  const titleSet = new Set(titleKeywords);
  const bodySet = new Set(bodyKeywords);
  const extractedKeywords = Array.from(
    new Set([...titleKeywords, ...bodyKeywords, ...locKeywords])
  );

  const lostMatches: KeywordMatchCandidate[] = [];
  const foundMatches: KeywordMatchCandidate[] = [];
  const bulletinDuplicates: KeywordMatchCandidate[] = [];
  const lostDuplicates: KeywordMatchCandidate[] = [];

  for (const post of allPosts) {
    if (post.status !== 'open') {
      continue;
    }

    const match = scoreCandidate(
      titleSet,
      bodySet,
      draft.location,
      locationTokens,
      draft.category,
      post
    );
    if (!match) {
      continue;
    }

    if (section === 'found') {
      if (post.section === 'lost') {
        if (!currentUserId || post.authorId !== currentUserId) {
          lostMatches.push(match);
        }
      } else if (post.section === 'found') {
        if (match.matchedKeywords.length >= 2 || match.score >= 6) {
          bulletinDuplicates.push(match);
        }
      }
    } else {
      if (post.section === 'found') {
        foundMatches.push(match);
      } else if (post.section === 'lost') {
        if (match.matchedKeywords.length >= 2 || match.score >= 6) {
          lostDuplicates.push(match);
        }
      }
    }
  }

  lostMatches.sort((a, b) => b.score - a.score);
  foundMatches.sort((a, b) => b.score - a.score);
  bulletinDuplicates.sort((a, b) => b.score - a.score);
  lostDuplicates.sort((a, b) => b.score - a.score);

  return {
    extractedKeywords,
    lostMatches: lostMatches.slice(0, 5),
    foundMatches: foundMatches.slice(0, 5),
    bulletinDuplicates: bulletinDuplicates.slice(0, 3),
    lostDuplicates: lostDuplicates.slice(0, 3),
  };
}

export function findMatchingPostsForBulletin(
  draft: {
    title: string;
    body: string;
    location: string;
    category?: ItemCategory | null;
  },
  allPosts: Post[],
  currentUserId?: string
): KeywordMatchAnalysis {
  return findMatchingPostsForDraft('found', draft, allPosts, currentUserId);
}
