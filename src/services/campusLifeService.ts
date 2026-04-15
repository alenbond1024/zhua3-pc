import { campusApi } from './adminApi';

export const campusLifeService = {
  getList: (params: { page?: number; pageSize?: number }) => campusApi.getCampusLifeList(params),
  publish: (params: {
    campus_id: string;
    title: string;
    content: string;
    assets?: Array<{ file_url: string; file_name?: string; folder_tag: 'campuslife' }>;
  }) => campusApi.publishCampusLife(params),
  update: (params: {
    post_id: string;
    campus_id?: string;
    title: string;
    content: string;
    assets?: Array<{ file_url: string; file_name?: string; folder_tag: 'campuslife' }>;
  }) => campusApi.updateCampusLife(params),
  uploadAsset: (params: { file_name: string; file_base64: string }) => campusApi.uploadCampusLifeAsset(params),
};

