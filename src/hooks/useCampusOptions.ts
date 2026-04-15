import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { campusApi } from '../services/adminApi';
import { getCampusScopeIds, subscribeAdminAuth } from '../stores/adminAuth';

export interface CampusOption {
  value: string;
  label: string;
}

export function useCampusOptions() {
  const [scopeIds, setScopeIds] = useState<string[]>(getCampusScopeIds());

  useEffect(() => {
    setScopeIds(getCampusScopeIds());
    return subscribeAdminAuth(() => {
      setScopeIds(getCampusScopeIds());
    });
  }, []);

  const query = useQuery({
    queryKey: ['campus', 'options'],
    queryFn: () => campusApi.getList({ page: 1, pageSize: 200 }),
    staleTime: 5 * 60 * 1000,
  });

  const options = useMemo<CampusOption[]>(() => {
    const all = (query.data?.list ?? [])
      .map((item) => {
        const id = item?._id ? String(item._id) : '';
        const name = item?.name ? String(item.name) : '';
        if (!id) return null;
        return { value: id, label: name || id };
      })
      .filter((x): x is CampusOption => !!x);
    if (scopeIds.length === 0) return all;
    const scopeSet = new Set(scopeIds);
    return all.filter((x) => scopeSet.has(x.value));
  }, [query.data?.list, scopeIds]);

  return {
    options,
    isLoading: query.isLoading,
  };
}
