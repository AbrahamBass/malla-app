import {
  addWindow,
  changeWindow,
  emptyWeek,
  findDayIssue,
  findWindowIssue,
  removeWindow,
  toScheduleWindows,
  toWeekWindows,
} from './weekly-windows';

describe('toWeekWindows', () => {
  it('groups the windows by weekday', () => {
    const week = toWeekWindows([
      { weekday: 'monday', startHour: 8, endHour: 12 },
      { weekday: 'monday', startHour: 14, endHour: 18 },
      { weekday: 'friday', startHour: 9, endHour: 10 },
    ]);

    expect(week.monday).toEqual([
      { startHour: 8, endHour: 12 },
      { startHour: 14, endHour: 18 },
    ]);
    expect(week.friday).toEqual([{ startHour: 9, endHour: 10 }]);
    expect(week.tuesday).toEqual([]);
  });

  it('round trips with toScheduleWindows in weekday order', () => {
    const windows = [
      { weekday: 'monday', startHour: 8, endHour: 12 },
      { weekday: 'friday', startHour: 9, endHour: 10 },
    ] as const;

    expect(toScheduleWindows(toWeekWindows([windows[1], windows[0]]))).toEqual(windows);
  });
});

describe('addWindow', () => {
  it('starts the first window of a day at 8 AM for two hours', () => {
    expect(addWindow(emptyWeek(), 'monday').monday).toEqual([{ startHour: 8, endHour: 10 }]);
  });

  it('continues after the last window of the day', () => {
    const week = toWeekWindows([{ weekday: 'monday', startHour: 8, endHour: 12 }]);

    expect(addWindow(week, 'monday').monday[1]).toEqual({ startHour: 12, endHour: 14 });
  });

  it('stops at midnight', () => {
    const week = toWeekWindows([{ weekday: 'monday', startHour: 23, endHour: 24 }]);

    expect(addWindow(week, 'monday')).toBe(week);
  });

  it('cuts the new window at midnight', () => {
    const week = toWeekWindows([{ weekday: 'monday', startHour: 8, endHour: 23 }]);

    expect(addWindow(week, 'monday').monday[1]).toEqual({ startHour: 23, endHour: 24 });
  });

  it('does not touch the other days or mutate the week', () => {
    const week = emptyWeek();

    const result = addWindow(week, 'monday');

    expect(result.tuesday).toEqual([]);
    expect(week.monday).toEqual([]);
  });
});

describe('removeWindow and changeWindow', () => {
  const week = toWeekWindows([
    { weekday: 'monday', startHour: 8, endHour: 10 },
    { weekday: 'monday', startHour: 12, endHour: 14 },
  ]);

  it('removes the window at the index', () => {
    expect(removeWindow(week, 'monday', 0).monday).toEqual([{ startHour: 12, endHour: 14 }]);
  });

  it('changes only the given hours of one window', () => {
    expect(changeWindow(week, 'monday', 1, { endHour: 16 }).monday).toEqual([
      { startHour: 8, endHour: 10 },
      { startHour: 12, endHour: 16 },
    ]);
  });
});

describe('findDayIssue', () => {
  it('accepts no windows', () => {
    expect(findDayIssue([])).toBeNull();
  });

  it('accepts windows that touch each other', () => {
    expect(
      findDayIssue([
        { startHour: 8, endHour: 12 },
        { startHour: 12, endHour: 14 },
      ]),
    ).toBeNull();
  });

  it('accepts a window from midnight to midnight', () => {
    expect(findDayIssue([{ startHour: 0, endHour: 24 }])).toBeNull();
  });

  it.each([
    [10, 10],
    [12, 8],
    [-1, 5],
    [8, 25],
    [24, 24],
    [8.5, 10],
  ])('rejects the range %s to %s', (startHour, endHour) => {
    expect(findDayIssue([{ startHour, endHour }])).toBe('INVALID_RANGE');
  });

  it('rejects windows that overlap, in any order', () => {
    expect(
      findDayIssue([
        { startHour: 10, endHour: 14 },
        { startHour: 8, endHour: 11 },
      ]),
    ).toBe('OVERLAPPING_WINDOWS');
  });

  it('rejects a window inside another one', () => {
    expect(
      findDayIssue([
        { startHour: 8, endHour: 18 },
        { startHour: 10, endHour: 11 },
      ]),
    ).toBe('OVERLAPPING_WINDOWS');
  });

  it('reports an inverted range before an overlap', () => {
    expect(
      findDayIssue([
        { startHour: 8, endHour: 12 },
        { startHour: 10, endHour: 9 },
      ]),
    ).toBe('INVALID_RANGE');
  });
});

describe('findWindowIssue', () => {
  it('accepts an empty week', () => {
    expect(findWindowIssue(emptyWeek())).toBeNull();
  });

  it('finds an issue in any day', () => {
    const week = toWeekWindows([
      { weekday: 'sunday', startHour: 8, endHour: 12 },
      { weekday: 'sunday', startHour: 11, endHour: 13 },
    ]);

    expect(findWindowIssue(week)).toBe('OVERLAPPING_WINDOWS');
  });

  it('does not mix windows of different days', () => {
    const week = toWeekWindows([
      { weekday: 'monday', startHour: 8, endHour: 12 },
      { weekday: 'tuesday', startHour: 8, endHour: 12 },
    ]);

    expect(findWindowIssue(week)).toBeNull();
  });

  it('reports an invalid range first', () => {
    const week = toWeekWindows([
      { weekday: 'monday', startHour: 8, endHour: 12 },
      { weekday: 'monday', startHour: 9, endHour: 13 },
      { weekday: 'tuesday', startHour: 12, endHour: 8 },
    ]);

    expect(findWindowIssue(week)).toBe('INVALID_RANGE');
  });
});
