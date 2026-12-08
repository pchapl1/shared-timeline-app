// Reads a house-sit from the text an iPhone finds in TrustedHousesitters
// screenshots (the sit page and its "Meet the pets" part). Several
// screenshots can be read; later ones fill what earlier ones missed.
// Everything is a guess: the person checks it before saving.

import { findDates, findTime } from './readBookingText';

import type { PetSpecies, SitStatus } from '@/types/trip';

export type PetGuess = { name: string; species: PetSpecies; details: string };

export type SitGuess = {
  place?: string;
  startDate?: string;
  endDate?: string;
  arrivalTime?: string;
  departureTime?: string;
  petParent?: string;
  pets: PetGuess[];
  status?: SitStatus;
};

const DOG = /\b(dog|puppy|pointer|retriever|labrador|lab|terrier|spaniel|shepherd|collie|poodle|doodle|husky|beagle|bulldog|dachshund|chihuahua|corgi|boxer|hound|schnauzer|setter|pug|shih tzu|malamute|vizsla|weimaraner|greyhound|whippet|mutt|mix(ed)? breed)\b/i;
const CAT = /\b(cat|kitten|tabby|siamese|persian|maine coon|ragdoll|bengal|sphynx|british shorthair|domestic (short|long)hair)\b/i;

// Lines that are buttons or headings, never names.
const NOISE = /^(message|meet the pets|pet parent|arrival|departure|sit confirmed|your sit starts soon|request the welcome guide|welcome guide|reviews?|about|responsibilities|the home|location|see all|read more|\d+\s*\/\s*\d+|\W*)$/i;

function speciesOf(text: string): PetSpecies {
  if (DOG.test(text)) return 'dog';
  if (CAT.test(text)) return 'cat';
  return 'other';
}

function clean(line: string) {
  return line.replace(/\s+/g, ' ').trim();
}

// "Seattle, WA, US" / "Lisbon, Portugal"
function placeLine(line: string) {
  return /^[A-Z][\p{L} .'-]+(, [\p{L} .'-]+){1,2}$/u.test(line) && !/\d/.test(line);
}

function looksLikeName(line: string) {
  return (
    /^[\p{Lu}][\p{L}'’ -]{0,24}$/u.test(line) &&
    line.split(' ').length <= 3 &&
    !NOISE.test(line) &&
    !placeLine(line)
  );
}

export function readSitText(screens: string[][], fallbackYear = new Date().getFullYear()): SitGuess {
  const guess: SitGuess = { pets: [] };

  for (const raw of screens) {
    const lines = raw.map(clean).filter(Boolean);
    const all = lines.join('\n');

    if (!guess.status) {
      if (/sit confirmed|confirmed sit/i.test(all)) guess.status = 'confirmed';
      else if (/application (sent|pending)|applied|you applied/i.test(all)) guess.status = 'applied';
      else if (/declined|not selected|sit cancelled/i.test(all)) guess.status = 'declined';
    }

    if (!guess.place) guess.place = lines.find(placeLine);

    // The header range "12 Dec - 18 Dec 2026": the year comes at the end.
    const year = Number(all.match(/\b(20\d\d)\b/)?.[1] ?? fallbackYear);
    const dates = findDates(all, year).sort();
    if (!guess.startDate && dates[0]) guess.startDate = dates[0];
    if (!guess.endDate && dates.length > 1) guess.endDate = dates[dates.length - 1];

    lines.forEach((line, i) => {
      const next = lines[i + 1] ?? '';
      // "Arrival" then "Sat 12 Dec 2026: 3:00 PM" (or "Time to be agreed").
      if (/^arrival\b/i.test(line) && !guess.arrivalTime) guess.arrivalTime = findTime(`${line} ${next}`);
      if (/^departure\b/i.test(line) && !guess.departureTime) guess.departureTime = findTime(`${line} ${next}`);
      if (/^pet parent$/i.test(line) && !guess.petParent) {
        const name = lines.slice(i + 1, i + 4).find(looksLikeName);
        if (name) guess.petParent = name;
      }
    });

    // Pets: the names after "Meet the pets", each maybe followed by
    // "Pointer · 8 years old".
    const start = lines.findIndex((l) => /^meet the pets$/i.test(l));
    if (start >= 0) {
      for (let i = start + 1; i < lines.length; i++) {
        const line = lines[i];
        if (line === guess.petParent) break; // the sticky footer repeats the parent
        if (/^(pet parent|message)$/i.test(line) || /^(the home|responsibilities|reviews?)$/i.test(line)) break;
        if (!looksLikeName(line)) continue;
        const next = lines[i + 1] ?? '';
        const details = /·|years? old|months? old|\bold\b/i.test(next) ? next.replace(/\s*·\s*/g, ' · ') : '';
        if (!guess.pets.some((p) => p.name === line)) {
          guess.pets.push({ name: line, species: speciesOf(`${line} ${details}`), details });
        }
        if (details) i += 1;
      }
    }
  }

  return guess;
}
