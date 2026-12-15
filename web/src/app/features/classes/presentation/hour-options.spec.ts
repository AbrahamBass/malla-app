import { END_HOUR_OPTIONS, START_HOUR_OPTIONS } from './hour-options';

describe('hour options', () => {
  it('offers the starts from midnight to 11 PM in 12-hour labels', () => {
    expect(START_HOUR_OPTIONS).toHaveLength(24);
    expect(START_HOUR_OPTIONS[0]).toEqual({ value: 0, label: '12 AM' });
    expect(START_HOUR_OPTIONS[13]).toEqual({ value: 13, label: '1 PM' });
    expect(START_HOUR_OPTIONS.at(-1)).toEqual({ value: 23, label: '11 PM' });
  });

  it('offers the ends from 1 AM to midnight', () => {
    expect(END_HOUR_OPTIONS).toHaveLength(24);
    expect(END_HOUR_OPTIONS[0]).toEqual({ value: 1, label: '1 AM' });
    expect(END_HOUR_OPTIONS.at(-1)).toEqual({ value: 24, label: '12 AM' });
  });
});
