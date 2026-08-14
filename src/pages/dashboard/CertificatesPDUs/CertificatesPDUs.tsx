import CertificatesTable from "@/components/CertificatesPDUs/CertificatesTab/CertificatesTable";
import TemplatesDialog from "@/components/CertificatesPDUs/TemplatesTab/TemplatesDialog";
import TemplatesTable from "@/components/CertificatesPDUs/TemplatesTab/TemplatesTable";
import { ReusableFilterTabs } from "@/components/reusableComponents/ReusableFilterTabs";
import TableSearch from "@/components/reusableComponents/TableSearch";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { SwitchOrignial } from "@/components/ui/switchorignial";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Download } from "iconoir-react";
import { SortingState } from "@tanstack/react-table";
import { ItemPurchased as TemplateItem } from "@/components/CertificatesPDUs/TemplatesTab/templates.type";
import API from "@/services/api";
import { toast } from "sonner";
import { ItemPurchased as CertificateItem } from "@/components/CertificatesPDUs/CertificatesTab/certificates.types";
import { CertificatesPagination } from "@/components/CertificatesPDUs/CertificatesTab/CertificatesTable";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const pickString = (...values: unknown[]): string | null => {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return null;
};

const formatDate = (value: unknown): string => {
  if (typeof value !== "string" || !value.trim()) {
    return "-";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();

  return `${day}-${month}-${year}`;
};

const resolveAssetUrl = (value: string | null): string => {
  if (!value) {
    return "";
  }

  if (value.startsWith("http://") || value.startsWith("https://")) {
    return value;
  }

  const bucketBaseUrl = import.meta.env.VITE_AWS_BUCKET_PATH;
  if (bucketBaseUrl && typeof bucketBaseUrl === "string") {
    return `${bucketBaseUrl}${value}`;
  }

  return value;
};

const extractCertificates = (responseData: unknown): unknown[] => {
  if (!isRecord(responseData)) {
    return [];
  }

  if (Array.isArray(responseData.data)) {
    return responseData.data;
  }

  if (isRecord(responseData.data) && Array.isArray(responseData.data.data)) {
    return responseData.data.data;
  }

  return [];
};

const DEFAULT_CERTIFICATES_PAGINATION: CertificatesPagination = {
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 1,
};

const DEFAULT_TEMPLATES_PAGINATION: CertificatesPagination = {
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 1,
};

// Only CompON is sorted by default. "status" is intentionally left out so
// statusSort is not sent to the API on initial load — it's only included
// once the user actively sorts the Status column.
const DEFAULT_CERTIFICATES_SORTING: SortingState = [
  { id: "CompON", desc: true },
];

// Fixed priority order used only to keep column ordering stable when the
// user has active sorts on more than one column at once.
const CERTIFICATES_SORT_COLUMN_ORDER = ["status", "CompON"];

const mapCertificatesSortingParams = (sorting: SortingState) => {
  return sorting.reduce<Record<string, "asc" | "desc">>((params, sort) => {
    const direction = sort.desc ? "desc" : "asc";

    if (sort.id === "status") {
      params.statusSort = direction;
    }

    if (sort.id === "CompON") {
      params.completedAtSort = direction;
    }

    return params;
  }, {});
};

const extractCertificatesMeta = (
  responseData: unknown,
): { sendEmail: boolean; pagination: CertificatesPagination } => {
  if (!isRecord(responseData) || !isRecord(responseData.data)) {
    return {
      sendEmail: false,
      pagination: DEFAULT_CERTIFICATES_PAGINATION,
    };
  }

  const container = responseData.data;
  const rawPagination = isRecord(container.pagination)
    ? container.pagination
    : {};

  return {
    sendEmail: container.sendEmail === true,
    pagination: {
      total:
        typeof rawPagination.total === "number" &&
        Number.isFinite(rawPagination.total)
          ? Math.max(0, Math.floor(rawPagination.total))
          : 0,
      page:
        typeof rawPagination.page === "number" &&
        Number.isFinite(rawPagination.page)
          ? Math.max(1, Math.floor(rawPagination.page))
          : 1,
      limit:
        typeof rawPagination.limit === "number" &&
        Number.isFinite(rawPagination.limit)
          ? Math.max(1, Math.floor(rawPagination.limit))
          : 10,
      totalPages:
        typeof rawPagination.totalPages === "number" &&
        Number.isFinite(rawPagination.totalPages)
          ? Math.max(1, Math.floor(rawPagination.totalPages))
          : 1,
    },
  };
};

const extractPagination = (
  responseData: unknown,
  fallback: CertificatesPagination,
): CertificatesPagination => {
  if (!isRecord(responseData)) {
    return fallback;
  }

  const nestedData = isRecord(responseData.data) ? responseData.data : null;
  const rawPagination = isRecord(responseData.pagination)
    ? responseData.pagination
    : nestedData && isRecord(nestedData.pagination)
      ? nestedData.pagination
      : {};

  return {
    total:
      typeof rawPagination.total === "number" &&
      Number.isFinite(rawPagination.total)
        ? Math.max(0, Math.floor(rawPagination.total))
        : typeof rawPagination.totalCount === "number" &&
            Number.isFinite(rawPagination.totalCount)
          ? Math.max(0, Math.floor(rawPagination.totalCount))
        : fallback.total,
    page:
      typeof rawPagination.page === "number" &&
      Number.isFinite(rawPagination.page)
        ? Math.max(1, Math.floor(rawPagination.page))
        : fallback.page,
    limit:
      typeof rawPagination.limit === "number" &&
      Number.isFinite(rawPagination.limit)
        ? Math.max(1, Math.floor(rawPagination.limit))
        : fallback.limit,
    totalPages:
      typeof rawPagination.totalPages === "number" &&
      Number.isFinite(rawPagination.totalPages)
        ? Math.max(1, Math.floor(rawPagination.totalPages))
        : fallback.totalPages,
  };
};

const mapStatus = (value: string | null): "Active" | "Inactive" =>
  value?.toLowerCase() === "active" ? "Active" : "Inactive";

const extractTemplates = (responseData: unknown): unknown[] => {
  if (!isRecord(responseData)) {
    return [];
  }

  if (Array.isArray(responseData.data)) {
    return responseData.data;
  }

  if (isRecord(responseData.data) && Array.isArray(responseData.data.data)) {
    return responseData.data.data;
  }

  return [];
};

const extractFilename = (disposition: string, fallback: string) => {
  const match = disposition.match(/filename\*?=(?:UTF-8'')?\"?([^\";]+)\"?/i);
  return match?.[1] || fallback;
};

const mapApiCertificateItem = (
  item: unknown,
  index: number,
): CertificateItem => {
  if (!isRecord(item)) {
    return {
      id: `certificate-${index}`,
      CompON: "-",
      userName: "-",
      email: "-",
      course: "-",
      status: "To be Issued",
      certificateImage: "",
    };
  }

  const user = isRecord(item.user) ? item.user : null;
  const course = isRecord(item.course) ? item.course : null;
  const firstName = pickString(user?.firstname) ?? "";
  const lastName = pickString(user?.lastname) ?? "";
  const joinedName = `${firstName} ${lastName}`.trim();
  const statusRaw = pickString(item.status)?.toUpperCase() ?? "";

  return {
    id: pickString(item._id, item.id) ?? `certificate-${index}`,
    CompON: formatDate(item.completedAt ?? item.issuedAt ?? item.createdAt),
    userName:
      pickString(user?.fullName, joinedName, item.username, item.userName) ??
      "-",
    email: pickString(user?.email, item.userEmail, item.email) ?? "-",
    course: pickString(course?.name, item.courseName, item.moduleType) ?? "-",
    status: statusRaw === "ISSUED" ? "Sent" : "To be Issued",
    certificateImage: resolveAssetUrl(
      pickString(item.certificatePng, item.certificateImage),
    ),
  };
};

const mapApiTemplateItem = (item: unknown, index: number): TemplateItem => {
  if (!isRecord(item)) {
    return {
      id: `template-${index}`,
      templateName: "-",
      course: "-",
      delivery: "-",
      status: "Inactive",
    };
  }

  const defaults = isRecord(item.defaults) ? item.defaults : null;
  const assets = defaults && isRecord(defaults.assets) ? defaults.assets : null;
  const defaultsCourseRecord =
    defaults && isRecord(defaults.courseId) ? defaults.courseId : null;
  const defaultsTemplateTypeRecord =
    defaults && isRecord(defaults.templateTypeId)
      ? defaults.templateTypeId
      : null;
  const mappedCourseId =
    pickString(defaultsCourseRecord?._id, defaultsCourseRecord?.id) ??
    pickString(defaults?.courseId, item.courseId) ??
    "";
  const statusRaw = pickString(item.status)?.toLowerCase() ?? "";

  return {
    id: pickString(item._id, item.id, item.templateId) ?? `template-${index}`,
    templateName: pickString(item.templateName, item.name, item.title) ?? "-",
    course:
      pickString(
        defaults?.courseName,
        defaultsCourseRecord?.name,
        item.courseName,
      ) ?? "-",
    delivery: pickString(defaults?.deliveryFormat, item.deliveryFormat) ?? "-",
    status: mapStatus(statusRaw),
    courseId: mappedCourseId,
    templateType:
      pickString(defaults?.templateType, item.templateType) ?? "lessons",
    templateTypeId:
      pickString(
        defaultsTemplateTypeRecord?._id,
        defaultsTemplateTypeRecord?.id,
        defaults?.templateTypeId,
        item.templateTypeId,
      ) ?? "",
    pduClaimCode: pickString(defaults?.pduClaimCode, item.pduClaimCode) ?? "",
    totalPDUsClaimable:
      pickString(defaults?.totalPDUs, item.totalPDUsClaimable) ?? "",
    totalContactHours:
      pickString(defaults?.totalContactHours, item.totalContactHours) ??
      "",
    trainerName: pickString(defaults?.trainerName, item.trainerName) ?? "",
    pmiATP: pickString(defaults?.pmiATP, item.pmiATP) ?? "",
    atpName: pickString(defaults?.atpName, item.atpName) ?? "",
    issuingCompany:
      pickString(defaults?.issuingCompany, item.issuingCompany) ?? "",
    trainerSignature:
      pickString(assets?.trainerSignature, item.trainerSignature) ?? "",
    pmiLogo: pickString(assets?.pmiLogo, item.pmiLogo) ?? "",
    companyLogo: pickString(assets?.companyLogo, item.companyLogo) ?? "",
    badgeLogo: pickString(assets?.badgeLogo, item.badgeLogo) ?? "",
    variables: Array.isArray(defaults?.variables)
      ? defaults.variables.filter(isRecord).map((entry, varIndex) => ({
          key: pickString(entry.key) ?? `var${varIndex + 1}`,
          label: pickString(entry.label) ?? "",
          value: pickString(entry.value) ?? "",
        }))
      : [],
  };
};

const CertificatesPDUs = () => {
  const [activeTab, setActiveTab] = useState("certificates");
  const [search, setSearch] = useState("");
  const [debouncedCertificatesSearch, setDebouncedCertificatesSearch] =
    useState("");
  const [certificates, setCertificates] = useState<CertificateItem[]>([]);
  const [isCertificatesLoading, setIsCertificatesLoading] = useState(false);
  const [isExportingCsv, setIsExportingCsv] = useState(false);
  const [issuingCertificateId, setIssuingCertificateId] = useState<string | null>(
    null
  );
  const [sendEmail, setSendEmail] = useState(false);
  const [isUpdatingSendEmail, setIsUpdatingSendEmail] = useState(false);
  const [certificatesPagination, setCertificatesPagination] =
    useState<CertificatesPagination>(DEFAULT_CERTIFICATES_PAGINATION);
  const [certificatesSorting, setCertificatesSorting] =
    useState<SortingState>(DEFAULT_CERTIFICATES_SORTING);
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [isTemplatesLoading, setIsTemplatesLoading] = useState(false);
  const [templatesPagination, setTemplatesPagination] =
    useState<CertificatesPagination>(DEFAULT_TEMPLATES_PAGINATION);

  // dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [mode, setMode] = useState<"add" | "edit">("add");
  const [selectedRow, setSelectedRow] = useState<TemplateItem | null>(null);

  const handleCreate = () => {
    setMode("add");
    setSelectedRow(null);
    setDialogOpen(true);
  };

  const handleEdit = (row: TemplateItem) => {
    setMode("edit");
    setSelectedRow(row);
    setDialogOpen(true);
  };

  const loadTemplates = useCallback(async () => {
    try {
      setIsTemplatesLoading(true);
      const response = await API.get("/admin/certificate-template", {
        params: {
          page: templatesPagination.page,
          limit: templatesPagination.limit,
        },
      });
      const templateList = extractTemplates(response.data as unknown);
      const pagination = extractPagination(
        response.data as unknown,
        DEFAULT_TEMPLATES_PAGINATION,
      );
      setTemplates(templateList.map(mapApiTemplateItem));
      setTemplatesPagination(pagination);
    } catch (error) {
      setTemplates([]);
      setTemplatesPagination(DEFAULT_TEMPLATES_PAGINATION);
      toast.error("Failed to load templates.");
      console.error("Failed to fetch /admin/certificate-template:", error);
    } finally {
      setIsTemplatesLoading(false);
    }
  }, [templatesPagination.page, templatesPagination.limit]);

  const handleDeleteTemplate = async (row: TemplateItem) => {
    try {
      await API.delete(`/admin/certificate-template/${row.id}`);
      toast.success("Template deleted successfully.");
      setTemplates((prev) => prev.filter((item) => item.id !== row.id));
    } catch (error) {
      toast.error("Failed to delete template.");
      console.error("Failed to delete template:", error);
    }
  };

  const loadCertificates = useCallback(async () => {
    try {
      setIsCertificatesLoading(true);
      const response = await API.get("/admin/certificates", {
        params: {
          page: certificatesPagination.page,
          limit: certificatesPagination.limit,
          ...mapCertificatesSortingParams(certificatesSorting),
          ...(debouncedCertificatesSearch.trim()
            ? { search: debouncedCertificatesSearch.trim() }
            : {}),
        },
      });

      const certificateList = extractCertificates(response.data as unknown);
      const meta = extractCertificatesMeta(response.data as unknown);
      setCertificates(certificateList.map(mapApiCertificateItem));
      setSendEmail(meta.sendEmail);
      setCertificatesPagination(meta.pagination);
    } catch (error) {
      setCertificates([]);
      setSendEmail(false);
      setCertificatesPagination(DEFAULT_CERTIFICATES_PAGINATION);
      toast.error("Failed to load certificates.");
      console.error("Failed to fetch /admin/certificates:", error);
    } finally {
      setIsCertificatesLoading(false);
    }
  }, [
    certificatesPagination.page,
    certificatesPagination.limit,
    debouncedCertificatesSearch,
    certificatesSorting,
  ]);

  const handleCertificatesSortingChange: React.Dispatch<
    React.SetStateAction<SortingState>
  > = useCallback((updater) => {
    setCertificatesSorting((previousSorting) => {
      const nextSorting =
        typeof updater === "function" ? updater(previousSorting) : updater;

      // Keep only the sorts the user actually has active (no forced
      // defaults), just normalize their order so status (when present)
      // and CompON stay in a stable, predictable order.
      return [...nextSorting].sort(
        (a, b) =>
          CERTIFICATES_SORT_COLUMN_ORDER.indexOf(a.id) -
          CERTIFICATES_SORT_COLUMN_ORDER.indexOf(b.id),
      );
    });
  }, []);

  const handleIssueCertificate = async (row: CertificateItem) => {
    if (issuingCertificateId) {
      return;
    }

    try {
      setIssuingCertificateId(row.id);
      await API.post("/admin/generate-certificate", {
        issueCertificateId: row.id,
        sendEmail,
      });

      toast.success("Certificate issued successfully.");
      await loadCertificates();
    } catch (error : any) {
      toast.error(error?.response?.data?.error || "Failed to issue certificate.");
      console.error("Failed to post /admin/generate-certificate:", error);
    } finally {
      setIssuingCertificateId(null);
    }
  };

  const handleSendEmailToggle = useCallback(
    async (nextChecked: boolean) => {
      if (isUpdatingSendEmail || nextChecked === sendEmail) {
        return;
      }

      const previousValue = sendEmail;
      setSendEmail(nextChecked);
      setIsUpdatingSendEmail(true);

      try {
        await API.put(`/admin/certificates?sendEmail=${nextChecked}`);
        toast.success(
          `Send Email ${nextChecked ? "enabled" : "disabled"} successfully.`,
        );
      } catch (error) {
        setSendEmail(previousValue);
        toast.error("Failed to update Send Email setting.");
        console.error("Failed to put /admin/certificates:", error);
      } finally {
        setIsUpdatingSendEmail(false);
      }
    },
    [isUpdatingSendEmail, sendEmail],
  );

  const handleExportCsv = useCallback(async () => {
    try {
      setIsExportingCsv(true);

      const response = await API.get("/admin/certificates-export-csv", {
        params: {
          ...(debouncedCertificatesSearch.trim()
            ? { search: debouncedCertificatesSearch.trim() }
            : {}),
        },
        responseType: "blob",
      });

      const disposition =
        (response.headers?.["content-disposition"] as string | undefined) ||
        (response.headers?.["Content-Disposition"] as string | undefined) ||
        "";

      const filename = extractFilename(disposition, "certificates.csv");
      const url = window.URL.createObjectURL(response.data as Blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success("Certificates CSV exported successfully.");
    } catch (error) {
      console.error("Failed to export /admin/certificates-export-csv:", error);
      toast.error("Failed to export certificates CSV.");
    } finally {
      setIsExportingCsv(false);
    }
  }, [debouncedCertificatesSearch]);

  const filteredTemplates = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return templates;
    }

    return templates.filter((item) => {
      const templateName = item.templateName.toLowerCase();
      const course = item.course.toLowerCase();
      const delivery = item.delivery.toLowerCase();
      const status = item.status.toLowerCase();

      return (
        templateName.includes(query) ||
        course.includes(query) ||
        delivery.includes(query) ||
        status.includes(query)
      );
    });
  }, [search, templates]);

  const filteredCertificates = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return certificates;
    }

    return certificates.filter((item) => {
      return (
        item.userName.toLowerCase().includes(query) ||
        item.email.toLowerCase().includes(query) ||
        item.course.toLowerCase().includes(query) ||
        item.status.toLowerCase().includes(query) ||
        item.CompON.toLowerCase().includes(query)
      );
    });
  }, [search, certificates]);

  useEffect(() => {
    if (activeTab !== "certificates") {
      return;
    }

    const timer = window.setTimeout(() => {
      setDebouncedCertificatesSearch(search);
    }, 400);

    return () => {
      window.clearTimeout(timer);
    };
  }, [activeTab, search]);

  useEffect(() => {
    if (activeTab !== "certificates") {
      return;
    }

    setCertificatesPagination((prev) => ({
      ...prev,
      page: prev.page === 1 ? prev.page : 1,
    }));
  }, [debouncedCertificatesSearch, certificatesSorting, activeTab]);

  useEffect(() => {
    if (activeTab !== "certificates") {
      return;
    }
    loadCertificates();
  }, [activeTab, loadCertificates]);

  useEffect(() => {
    if (activeTab !== "templates") {
      return;
    }
    loadTemplates();
  }, [activeTab, loadTemplates]);

  useEffect(() => {
    if (activeTab !== "templates") {
      return;
    }

    setTemplatesPagination((prev) => ({
      ...prev,
      page: prev.page === 1 ? prev.page : 1,
    }));
  }, [search, activeTab]);

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-black text-lg md:text-2xl font-bold md:leading-[46px]">
        Certificates
      </h2>

      <div className="flex justify-between flex-col lg:flex-row gap-4 items-center">
        <ReusableFilterTabs
          value={activeTab}
          defaultValue="certificates"
          onValueChange={setActiveTab}
          tabs={[
            { value: "certificates", label: "Certificates" },
            { value: "templates", label: "Templates" },
          ]}
        />

        <div className="flex flex-wrap flex-1 w-full gap-2 lg:gap-4 lg:justify-end">
          <TableSearch value={search} onChange={setSearch} />
          {activeTab === "certificates" ? (
            <>
              <Button
                variant="secondary"
                className="h-[44px] flex items-center gap-1 md:gap-2"
                onClick={handleExportCsv}
                disabled={isExportingCsv}
              >
                <Download className="w-4 h-4" />
                {isExportingCsv ? "Exporting..." : "Export CSV"}
              </Button>
              <div className="flex items-center space-x-2">
                <SwitchOrignial
                  checked={sendEmail}
                  onCheckedChange={handleSendEmailToggle}
                  disabled={isUpdatingSendEmail || isCertificatesLoading}
                />
                <Label className="text-paragraph">Send Email</Label>
              </div>
            </>
          ) : (
            <Button
              variant="secondary"
              className="h-[44px] flex items-center gap-1 md:gap-2"
              onClick={handleCreate}
            >
              Create New Template
            </Button>
          )}
        </div>
      </div>

      <div>
        {activeTab === "certificates" && (
          <CertificatesTable
            data={filteredCertificates}
            isLoading={isCertificatesLoading}
            issuingCertificateId={issuingCertificateId}
            pagination={certificatesPagination}
            sorting={certificatesSorting}
            onSortingChange={handleCertificatesSortingChange}
            onIssue={handleIssueCertificate}
            onPageChange={(nextPage) =>
              setCertificatesPagination((prev) => ({
                ...prev,
                page: Math.min(
                  Math.max(1, nextPage),
                  Math.max(1, prev.totalPages),
                ),
              }))
            }
          />
        )}
        {activeTab === "templates" && (
          <TemplatesTable
            data={filteredTemplates}
            isLoading={isTemplatesLoading}
            pagination={templatesPagination}
            onPageChange={(nextPage) =>
              setTemplatesPagination((prev) => ({
                ...prev,
                page: Math.min(
                  Math.max(1, nextPage),
                  Math.max(1, prev.totalPages),
                ),
              }))
            }
            onEdit={handleEdit}
            onDelete={handleDeleteTemplate}
          />
        )}
      </div>
      <TemplatesDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        mode={mode}
        selectedTemplate={selectedRow}
        onSaved={loadTemplates}
      />
    </div>
  );
};

export default CertificatesPDUs;