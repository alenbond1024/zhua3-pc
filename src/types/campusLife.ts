export interface CampusLifeAsset {
  file_url: string;
  file_name?: string;
  folder_tag: 'campuslife';
}

export interface CampusLifePost {
  _id: string;
  kindergarten_id: string;
  title: string;
  content: string;
  images?: string[];
  assets?: CampusLifeAsset[];
  status: number;
  createTime?: string | number | Date;
  updateTime?: string | number | Date;
  [key: string]: unknown;
}

