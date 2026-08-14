export type ItemPurchased = {
  id: string;
  templateName: string;
  course: string;
  delivery: string;
  status: "Active" | "Inactive";
  courseId?: string;
  templateType?: string;
  templateTypeId?: string;
  pduClaimCode?: string;
  totalPDUsClaimable?: string;
  totalContactHours?: string;
  trainerName?: string;
  pmiATP?: string;
  atpName?: string;
  issuingCompany?: string;
  trainerSignature?: string;
  pmiLogo?: string;
  companyLogo?: string;
  badgeLogo?: string;
  variables?: Array<{
    key: string;
    label: string;
    value: string;
  }>;
  certificateImage?: string;
};
