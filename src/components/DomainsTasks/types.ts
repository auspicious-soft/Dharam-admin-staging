// types.ts

export interface ContentItem {
  id: string;
  title: string;
  taskLabel?: string;
}

export interface Module {
  id: string;
  title: string;
  task: number;
  price?: number;
  order?: number;
  items: ContentItem[];
}

// ✅ API response types
export interface ApiTask {
  _id: string;
  taskLabel: string;
  taskName: string;
  taskDetails: string;
}

export interface ApiDomain {
  _id: string;
  domain: string;
  order: number;
  price: number;
  tasks: ApiTask[];
}

export interface GetDomainsResponse {
  success: boolean;
  message: string;
  data: ApiDomain[];
}
