import { callAdminApi } from './adminApi';
import type { DogDailyRecordStatusLog } from '../types/dogDailyRecord';

export const dogDailyRecordService = {
  getList: (params: { date: string; dogNameKeyword?: string; page?: number; pageSize?: number }) =>
    callAdminApi<{ list: unknown[]; total: number }>('admin-campus', 'getDogDailyRecordList', params),
  save: (params: {
    record_id?: string;
    record_date: string;
    dog_id?: string;
    dog_name?: string;
    manual_dog_name?: string;
    campus_id?: string;
    modules: Array<{ module_name: string; module_type: 'default' | 'custom'; checked: boolean }>;
  }) => callAdminApi<{ ok: boolean; record_id: string }>('admin-campus', 'saveDogDailyRecord', params),
  getStatusLogs: (params: { record_id: string }) =>
    callAdminApi<{ list: DogDailyRecordStatusLog[]; total: number }>(
      'admin-campus',
      'getDogDailyRecordStatusLogs',
      params
    ),
};

