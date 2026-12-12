import { highlightParts, initialsOf } from './customer-format';

describe('initialsOf', () => {
  it('uses the first letter of the first two words', () => {
    expect(initialsOf('ana maría torres')).toBe('AM');
  });

  it('uses a single letter for a single word', () => {
    expect(initialsOf('Ana')).toBe('A');
  });

  it('falls back to a question mark for an empty name', () => {
    expect(initialsOf('  ')).toBe('?');
  });
});

describe('highlightParts', () => {
  it('marks the matching part of the text', () => {
    expect(highlightParts('Ana Torres', 'tor')).toEqual([
      { text: 'Ana ', isMatch: false },
      { text: 'Tor', isMatch: true },
      { text: 'res', isMatch: false },
    ]);
  });

  it('ignores case and accents', () => {
    expect(highlightParts('Andrés Gómez', 'ANDRES')).toEqual([
      { text: 'Andrés', isMatch: true },
      { text: ' Gómez', isMatch: false },
    ]);
  });

  it('marks digits inside a phone number', () => {
    expect(highlightParts('3001234567', '1234')).toEqual([
      { text: '300', isMatch: false },
      { text: '1234', isMatch: true },
      { text: '567', isMatch: false },
    ]);
  });

  it('keeps the whole text when nothing matches', () => {
    expect(highlightParts('Ana', 'zz')).toEqual([{ text: 'Ana', isMatch: false }]);
  });

  it('keeps the whole text when the term is blank', () => {
    expect(highlightParts('Ana', '  ')).toEqual([{ text: 'Ana', isMatch: false }]);
  });
});
