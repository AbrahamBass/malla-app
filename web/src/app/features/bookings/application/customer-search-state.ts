import { computed, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, from, map, Observable, of, Subject, switchMap } from 'rxjs';
import { CustomerPage, CustomerSummary } from '../domain/customer';
import { BookingRepository } from '../domain/booking-repository';

export const SEARCH_DEBOUNCE_MS = 300;
export const MIN_SEARCH_LENGTH = 2;
export const SEARCH_PAGE_SIZE = 8;

export type SearchPhase = 'idle' | 'searching' | 'done' | 'failed';

interface SearchOutcome {
  readonly term: string;
  readonly phase: SearchPhase;
  readonly page: CustomerPage;
}

const NO_RESULTS: CustomerPage = { items: [], total: 0 };

@Injectable()
export class CustomerSearchState {
  private readonly repository = inject(BookingRepository);
  private readonly terms = new Subject<string>();
  private readonly termState = signal('');
  private readonly phaseState = signal<SearchPhase>('idle');
  private readonly pageState = signal<CustomerPage>(NO_RESULTS);

  private readonly normalized = computed(() => this.termState().trim());

  readonly term = this.termState.asReadonly();
  readonly phase = this.phaseState.asReadonly();
  readonly customers = computed<readonly CustomerSummary[]>(() => this.pageState().items);
  readonly total = computed(() => this.pageState().total);
  readonly isSearching = computed(() => this.phase() === 'searching');
  readonly isEmpty = computed(() => this.phase() === 'done' && this.customers().length === 0);
  readonly hasMore = computed(() => this.total() > this.customers().length);
  readonly canSearch = computed(() => this.normalized().length >= MIN_SEARCH_LENGTH);

  constructor() {
    this.terms
      .pipe(
        debounceTime(SEARCH_DEBOUNCE_MS),
        switchMap((term) => this.search(term)),
        takeUntilDestroyed(),
      )
      .subscribe((outcome) => this.apply(outcome));
  }

  type(term: string): void {
    const previous = this.normalized();
    this.termState.set(term);
    if (this.normalized() !== previous) {
      this.restart();
    }
  }

  clear(): void {
    this.type('');
  }

  retry(): void {
    this.restart();
  }

  private restart(): void {
    this.pageState.set(NO_RESULTS);
    this.phaseState.set(this.canSearch() ? 'searching' : 'idle');
    this.terms.next(this.normalized());
  }

  private search(term: string): Observable<SearchOutcome> {
    if (term.length < MIN_SEARCH_LENGTH) {
      return of({ term, phase: 'idle', page: NO_RESULTS });
    }
    const query = { search: term, page: 1, pageSize: SEARCH_PAGE_SIZE };
    return from(this.repository.searchCustomers(query)).pipe(
      map((page): SearchOutcome => ({ term, phase: 'done', page })),
      catchError(() => of<SearchOutcome>({ term, phase: 'failed', page: NO_RESULTS })),
    );
  }

  private apply({ term, phase, page }: SearchOutcome): void {
    if (term !== this.normalized()) {
      return;
    }
    this.phaseState.set(phase);
    this.pageState.set(page);
  }
}
