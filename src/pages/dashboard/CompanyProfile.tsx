"use client";

import React, { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ImageUploader from "@/components/reusableComponents/ImageUploader";
import {
  getCompanyInfo,
  updateCompanyInfo,
  type CompanyInfoPayload,
} from "@/components/Support/companyInfoApi";
import API from "@/services/api";
import { toast } from "sonner";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const toTrimmedString = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

const toLogoValue = (value: unknown): string | null => {
  const logo = toTrimmedString(value);
  return logo || null;
};

const joinUrl = (base: string, key: string) =>
  `${base.replace(/\/+$/, "")}/${key.replace(/^\/+/, "")}`;

const resolveImage = (value: unknown): string | null => {
  const logo = toTrimmedString(value);
  if (!logo) {
    return null;
  }

  if (logo.startsWith("http://") || logo.startsWith("https://")) {
    return logo;
  }

  const bucketBaseUrl =
    typeof import.meta.env.VITE_AWS_BUCKET_PATH === "string"
      ? import.meta.env.VITE_AWS_BUCKET_PATH.trim()
      : "";
  if (bucketBaseUrl) {
    return joinUrl(bucketBaseUrl, logo);
  }

  return logo;
};

const emptyCompanyInfo: CompanyInfoPayload = {
  title: "",
  companyName: "",
  description: "",
  logo: null,
  address: "",
  primaryEmail: "",
  secondaryEmail: "",
  primaryContact: "",
  secondaryContact: "",
  termAndConditions: "",
  privacyPolicy: "",
  refuncPolicy: "",
};

const mapCompanyInfo = (payload: Record<string, unknown>): CompanyInfoPayload => ({
  title: toTrimmedString(payload.title),
  companyName: toTrimmedString(payload.companyName),
  description: toTrimmedString(payload.description),
  logo: toLogoValue(payload.logo),
  address: toTrimmedString(payload.address),
  primaryEmail: toTrimmedString(payload.primaryEmail),
  secondaryEmail: toTrimmedString(payload.secondaryEmail),
  primaryContact: toTrimmedString(payload.primaryContact),
  secondaryContact: toTrimmedString(payload.secondaryContact),
  termAndConditions: toTrimmedString(payload.termAndConditions),
  privacyPolicy: toTrimmedString(payload.privacyPolicy),
  refuncPolicy: toTrimmedString(payload.refuncPolicy),
});

const pickString = (...values: unknown[]): string | null => {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }
  return null;
};

const CompanyProfile = () => {
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [companyInfo, setCompanyInfo] =
    useState<CompanyInfoPayload>(emptyCompanyInfo);
  const [isFetching, setIsFetching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const fetchCompanyInfo = async () => {
      try {
        setIsFetching(true);

        const response = await getCompanyInfo();
        const payload = response?.data?.data;

        if (!isMounted || !isRecord(payload)) {
          return;
        }

        const mapped = mapCompanyInfo(payload);
        setCompanyInfo(mapped);
        setLogoPreview(resolveImage(mapped.logo));
      } catch (error) {
        console.error("Failed to fetch /admin/company-info:", error);
        if (isMounted) {
          toast.error("Failed to load company info.");
        }
      } finally {
        if (isMounted) {
          setIsFetching(false);
        }
      }
    };

    void fetchCompanyInfo();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleCompanyNameChange = (value: string) => {
    setCompanyInfo((prev) => ({
      ...prev,
      companyName: value,
      title: value,
    }));
  };

  const handleUpdate = async () => {
    try {
      setIsSaving(true);

      let nextLogo = companyInfo.logo;

      if (logoFile) {
        const uploadData = new FormData();
        uploadData.append("file", logoFile);

        const uploadRes = await API.post("/admin/upload", uploadData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });

        const uploadedLogo = pickString(
          uploadRes.data?.data?.url,
          uploadRes.data?.data?.location,
          uploadRes.data?.data?.fileUrl,
          uploadRes.data?.data?.key
        );

        if (!uploadedLogo) {
          throw new Error("Logo upload failed");
        }

        nextLogo = uploadedLogo;
      }

      const payload: CompanyInfoPayload = {
        ...companyInfo,
        logo: nextLogo,
      };

      await updateCompanyInfo(payload);

      setCompanyInfo(payload);
      setLogoPreview(resolveImage(payload.logo));
      setLogoFile(null);
      toast.success("Company info updated successfully.");
    } catch (error) {
      console.error("Failed to update /admin/company-info:", error);
      toast.error("Failed to update company info.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex gap-5 w-full flex-col lg:flex-row">
      <ImageUploader
        preview={logoPreview}
        onChange={setLogoPreview}
        onFileChange={setLogoFile}
        buttonLabel="Upload / Change Image"
        containerClass="w-full max-w-80 lg:w-[340px] m-auto"
      />

      <div className="flex-1 rounded-2xl bg-light-blue p-4 md:p-7 flex flex-col gap-5">
        <h3 className="text-black text-base font-semibold">Name of Company</h3>
        <Input
          value={companyInfo.companyName}
          onChange={(e) => handleCompanyNameChange(e.target.value)}
          placeholder="Company Name"
          disabled={isFetching || isSaving}
        />

        <div className="flex justify-end mt-2">
          <Button
            className="px-12"
            disabled={isFetching || isSaving}
            onClick={handleUpdate}
          >
            {isSaving ? "Updating..." : isFetching ? "Loading..." : "Update"}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default CompanyProfile;
