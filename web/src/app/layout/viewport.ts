import { computed, inject, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  gridResponsiveMap,
  NzBreakpointEnum,
  NzBreakpointService,
} from 'ng-zorro-antd/core/services';

const COMPACT_BREAKPOINTS: readonly NzBreakpointEnum[] = [
  NzBreakpointEnum.xs,
  NzBreakpointEnum.sm,
  NzBreakpointEnum.md,
];

@Injectable({ providedIn: 'root' })
export class Viewport {
  private readonly breakpoint = toSignal(inject(NzBreakpointService).subscribe(gridResponsiveMap), {
    requireSync: true,
  });

  readonly isCompact = computed(() => COMPACT_BREAKPOINTS.includes(this.breakpoint()));
}
