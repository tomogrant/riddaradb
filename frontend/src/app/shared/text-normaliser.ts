const SPECIAL_CHARACTERS: Record<string, string> = {
  "þ" : "th",
  "ð" : "d",
  "æ" : "ae",
  "œ" : "oe",
  "ø" : "o"
}

const CHARACTER_PATTERNS: Record<string, string> = {
  "a" : "[aáä]",
  "e" : "[eéë]",
  "i" : "[iíï]",
  "o" : "[oóöøǫ]",
  "u" : "[uúü]",
  "y" : "[yý]",
  "d" : "[dð]"
}

export function normaliseText(text: string): string { 
  return text
  .trim()
  .toLowerCase()
  //Separates diacritics and strips them
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  //Replaces special characters with their simple equivalents
  .replace(/[þðæœø]/g, character => SPECIAL_CHARACTERS[character] ?? character);
}

export function buildHighlightRedex(searchTerm: string): RegExp {
  let term = normaliseText(searchTerm);
  term = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  term = term
    .replace(/th/g, '(?:th|þ)')
    .replace(/ae/g, '(?:ae|æ)');

    term = term.replace(/[aeiouyd]/g, (character) => CHARACTER_PATTERNS[character]);

    return new RegExp(term, 'gi');
}