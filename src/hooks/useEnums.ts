import { useQuery } from '@tanstack/react-query';
import { enumsApi, type EnumOption, type EnumMap } from '../services/adminApi';

const ENUMS_STALE_TIME = 30 * 60 * 1000;

const emptyMap: EnumMap = {};

/**
 * 全局枚举字典。应用启动后拉取一次，30 分钟内不重复请求。
 * 用法：const { enums } = useEnums(); enums.appointmentStatus → EnumOption[]
 */
export function useEnums() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-enums'],
    queryFn: enumsApi.getEnums,
    staleTime: ENUMS_STALE_TIME,
    gcTime: ENUMS_STALE_TIME,
  });

  return {
    enums: (data ?? emptyMap) as EnumMap,
    enumsLoading: isLoading,
  };
}

export type { EnumOption, EnumMap };
