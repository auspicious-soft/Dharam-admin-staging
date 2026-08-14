import API from "@/services/api";

export type CompanyInfoPayload = {
  companyName: string;
  title: string;
  description: string;
  logo: string | null;
  address: string;
  primaryEmail: string;
  secondaryEmail: string;
  primaryContact: string;
  secondaryContact: string;
  privacyPolicy: string;
  refuncPolicy: string;
  termAndConditions: string;
};

// Backward-compatible alias used by existing pages.
export type CompanyInfo = {
  title: string;
  description: string;
  primaryEmail: string;
  primaryContact: string;
  privacyPolicy: string;
  refuncPolicy: string;
  termAndConditions: string;
};

export const getCompanyInfo = (): Promise<{
  data: { data: CompanyInfoPayload };
}> => {
  return API.get("/admin/company-info");
};

export const updateCompanyInfo = (data: CompanyInfoPayload | CompanyInfo) => {
  return API.post("/admin/company-info", data);
};
