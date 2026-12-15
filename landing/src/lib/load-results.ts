import { filtersToApiQuery, type DirectoryFilters } from './filters';
import { publicApi } from './public-api';
import type { ApiResult, CenterListResponse } from './types';

export interface LoadedResults {
  result: ApiResult<CenterListResponse>;
  labels: { city?: string | undefined; sport?: string | undefined };
}

/** Loads one page of the directory plus the labels of the active filters (both cached by the data layer). */
export async function loadResults(filters: DirectoryFilters): Promise<LoadedResults> {
  const [result, options] = await Promise.all([publicApi.getCenters(filtersToApiQuery(filters)), publicApi.getFilters()]);
  return {
    result,
    labels: {
      city: options.ok ? options.data.cities.find((city) => city.citySlug === filters.city)?.city : undefined,
      sport: options.ok ? options.data.sports.find((sport) => sport.key === filters.sport)?.label : undefined,
    },
  };
}
