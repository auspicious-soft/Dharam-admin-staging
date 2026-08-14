export type FeatureKey =
  | "qod"
  | "applicationSupport"
  | "practice"
  | "mock"
  | "domainsTasks"
  | "flashCards"
  | "digitalStudyMaterial"
  | "expertVideoModule";
export interface SubscriptionPlan {
  id: number | string;
  name: string;
  price?: number;
  features: SubscriptionFeature[];
  description: string;
  raw?: Record<string, unknown>;
}
export interface SubscriptionFeature {
  key: FeatureKey;
  label: string;
  enabled: boolean;

  items?: string[];       
  attempts?: number;   
}
