const INITIALS_COUNT = 2;
const DIACRITICS = /\p{M}/gu;

export interface TextPart {
  readonly text: string;
  readonly isMatch: boolean;
}

function foldChar(char: string): string {
  const base = char.normalize('NFD').replace(DIACRITICS, '').charAt(0) || char;
  return base.toLowerCase().charAt(0) || char;
}

function fold(text: string): string {
  return text.split('').map(foldChar).join('');
}

export function initialsOf(name: string): string {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, INITIALS_COUNT)
    .map((word) => word.charAt(0).toUpperCase());
  return letters.join('') || '?';
}

export function highlightParts(text: string, term: string): readonly TextPart[] {
  const wanted = fold(term.trim());
  const start = wanted ? fold(text).indexOf(wanted) : -1;
  if (start < 0) {
    return [{ text, isMatch: false }];
  }
  const end = start + wanted.length;
  return [
    { text: text.slice(0, start), isMatch: false },
    { text: text.slice(start, end), isMatch: true },
    { text: text.slice(end), isMatch: false },
  ].filter((part) => part.text !== '');
}
