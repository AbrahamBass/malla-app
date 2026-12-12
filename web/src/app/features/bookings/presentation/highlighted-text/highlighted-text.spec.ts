import { TestBed } from '@angular/core/testing';
import { HighlightedText } from './highlighted-text';

describe('HighlightedText', () => {
  function render(text: string, term: string): HTMLElement {
    TestBed.configureTestingModule({ imports: [HighlightedText] });
    const fixture = TestBed.createComponent(HighlightedText);
    fixture.componentRef.setInput('text', text);
    fixture.componentRef.setInput('term', term);
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('highlights the matching part without adding spaces', () => {
    const element = render('3001234567', '1234');

    expect(element.textContent).toBe('3001234567');
    expect(element.querySelector('mark')?.textContent).toBe('1234');
  });

  it('shows the plain text when nothing matches', () => {
    const element = render('Ana Torres', 'zz');

    expect(element.textContent).toBe('Ana Torres');
    expect(element.querySelector('mark')).toBeNull();
  });
});
