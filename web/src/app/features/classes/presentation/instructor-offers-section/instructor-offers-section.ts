import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSwitchModule } from 'ng-zorro-antd/switch';
import { InstructorsState } from '../../application/instructors-state';
import { Instructor, OfferDraft, OfferKind } from '../../domain/instructor';
import {
  changeOfferKind,
  findOfferIssue,
  findOfferProblem,
  MAX_GROUP_CAPACITY,
  MAX_PRICE,
  MIN_GROUP_CAPACITY,
  MIN_PRICE,
  newOffer,
} from '../../domain/offer-rules';
import { describeClassFailure } from '../class-failure-messages';
import { KIND_OPTIONS } from '../class-labels';
import { InstructorFailure } from '../instructor-failure/instructor-failure';
import { isSameValue } from '../same-value';

@Component({
  selector: 'app-instructor-offers-section',
  imports: [
    FormsModule,
    NzButtonModule,
    NzIconModule,
    NzInputNumberModule,
    NzSelectModule,
    NzSwitchModule,
    InstructorFailure,
  ],
  templateUrl: './instructor-offers-section.html',
  styleUrl: './instructor-offers-section.less',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstructorOffersSection {
  readonly instructor = input.required<Instructor>();

  protected readonly state = inject(InstructorsState);

  protected readonly kindOptions = KIND_OPTIONS;
  protected readonly minPrice = MIN_PRICE;
  protected readonly maxPrice = MAX_PRICE;
  protected readonly minCapacity = MIN_GROUP_CAPACITY;
  protected readonly maxCapacity = MAX_GROUP_CAPACITY;
  private readonly savedOffers = computed(() => this.instructor().offers, { equal: isSameValue });
  protected readonly offers = linkedSignal<readonly OfferDraft[]>(() =>
    this.savedOffers().map(({ id, kind, price, capacity, isActive }) => ({
      id,
      kind,
      price,
      capacity,
      isActive,
    })),
  );
  protected readonly isSaving = computed(() => this.state.savingSection() === 'offers');
  protected readonly rows = computed(() =>
    this.offers().map((offer) => {
      const issue = findOfferIssue(offer);
      return { offer, issue: issue === null ? null : describeClassFailure(issue) };
    }),
  );
  protected readonly canSave = computed(
    () => findOfferProblem(this.offers()) === null && !this.isSaving(),
  );

  protected add(): void {
    this.offers.update((offers) => [...offers, newOffer()]);
  }

  protected remove(index: number): void {
    this.offers.update((offers) => offers.filter((_, current) => current !== index));
  }

  protected changeKind(index: number, kind: OfferKind): void {
    this.replace(index, (offer) => changeOfferKind(offer, kind));
  }

  protected changePrice(index: number, price: number | null): void {
    this.replace(index, (offer) => ({ ...offer, price: price ?? 0 }));
  }

  protected changeCapacity(index: number, capacity: number | null): void {
    this.replace(index, (offer) => ({ ...offer, capacity: capacity ?? 0 }));
  }

  protected changeActive(index: number, isActive: boolean): void {
    this.replace(index, (offer) => ({ ...offer, isActive }));
  }

  protected async save(): Promise<void> {
    if (this.canSave()) {
      await this.state.saveOffers(this.instructor().id, this.offers());
    }
  }

  private replace(index: number, change: (offer: OfferDraft) => OfferDraft): void {
    this.offers.update((offers) =>
      offers.map((offer, current) => (current === index ? change(offer) : offer)),
    );
  }
}
