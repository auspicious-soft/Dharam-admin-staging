import { ReusableFilterTabs } from "@/components/reusableComponents/ReusableFilterTabs";
import RichTextEditor from "@/components/reusableComponents/RichTextEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useEffect, useState } from "react";
import {
  getCompanyInfo,
  updateCompanyInfo,
} from "@/components/Support/companyInfoApi";
import { toast } from "sonner";

// ✅ Type
type CompanyInfo = {
  title: string;
  description: string;
  primaryEmail: string;
  secondaryEmail: string;
  primaryContact: string;
  secondaryContact: string;
  privacyPolicy: string;
  refuncPolicy: string;
  termAndConditions: string;
};

const emptyCompanyInfo: CompanyInfo = {
  title: "",
  description: "",
  primaryEmail: "",
  secondaryEmail: "",
  primaryContact: "",
  secondaryContact: "",
  privacyPolicy: "",
  refuncPolicy: "",
  termAndConditions: "",
};

const normalizeCompanyInfo = (data: unknown): CompanyInfo => {
  const record = (data as Partial<CompanyInfo> | null) ?? {};

  return {
    title: record.title ?? "",
    description: record.description ?? "",
    primaryEmail: record.primaryEmail ?? "",
    secondaryEmail: record.secondaryEmail ?? "",
    primaryContact: record.primaryContact ?? "",
    secondaryContact: record.secondaryContact ?? "",
    privacyPolicy: record.privacyPolicy ?? "",
    refuncPolicy: record.refuncPolicy ?? "",
    termAndConditions: record.termAndConditions ?? "",
  };
};

const Support = () => {
  const [activeTab, setActiveTab] = useState("support");

  const [formData, setFormData] = useState<CompanyInfo>(emptyCompanyInfo);

  const [loading, setLoading] = useState(false);

  // ✅ Handle Input Change
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // ✅ Handle Editor Change
  const handleEditorChange = (value: string, field: keyof CompanyInfo) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // ✅ GET API
  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await getCompanyInfo();
      setFormData(normalizeCompanyInfo(res?.data?.data));
    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ✅ POST API
  const handleSubmit = async () => {
    try {
      setLoading(true);
      await updateCompanyInfo(formData);
      toast.success("Updated Successfully");
    } catch (err) {
      console.error(err);
      toast.error("Update Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <ReusableFilterTabs
        value={activeTab}
        defaultValue="support"
        onValueChange={setActiveTab}
        tabs={[
          { value: "support", label: "Support" },
          { value: "privacyPolicy", label: "Privacy Policy" },
          { value: "refundPolicy", label: "Refund Policy" },
          { value: "termAndConditions", label: "Term And Conditions" },
        ]}
      />

      <div className="w-full">
        {/* SUPPORT TAB */}
        {activeTab === "support" && (
          <div className="p-4 bg-light-blue rounded-[20px] flex flex-col gap-4">
            {loading ? (
              <p className="text-sm text-paragraph ">Loading...</p>
            ) : (
              <>
                <Input
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="Title of section"
                />

                <Input
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Description"
                />

                <Input
                  name="primaryEmail"
                  value={formData.primaryEmail}
                  onChange={handleChange}
                  placeholder="Primary Email Address"
                />

                <Input
                  name="secondaryEmail"
                  value={formData.secondaryEmail}
                  onChange={handleChange}
                  placeholder="Secondary Email Address"
                />

                <Input
                  name="primaryContact"
                  value={formData.primaryContact}
                  onChange={handleChange}
                  placeholder="Primary Phone Number"
                />

                <Input
                  name="secondaryContact"
                  value={formData.secondaryContact}
                  onChange={handleChange}
                  placeholder="Secondary Phone Number"
                />

                <Button
                  onClick={handleSubmit}
                  className="w-full"
                  disabled={loading}
                >
                  {loading ? "Updating..." : "Update"}
                </Button>
              </>
            )}
          </div>
        )}

        {/* PRIVACY POLICY */}
        {activeTab === "privacyPolicy" && (
          <div className="p-4 bg-light-blue rounded-[20px] flex flex-col gap-4">
            {loading ? (
              <p className="text-sm text-paragraph ">Loading...</p>
            ) : (
              <>
                <RichTextEditor
                  value={formData.privacyPolicy}
                  onChange={(val) => handleEditorChange(val, "privacyPolicy")}
                />
                <Button
                  onClick={handleSubmit}
                  className="w-full"
                  disabled={loading}
                >
                  {loading ? "Updating..." : "Update"}
                </Button>
              </>
            )}
          </div>
        )}

        {/* REFUND POLICY */}
        {activeTab === "refundPolicy" && (
          <div className="p-4 bg-light-blue rounded-[20px] flex flex-col gap-4">
            {loading ? (
              <p className="text-sm text-paragraph ">Loading...</p>
            ) : (
              <>
                <RichTextEditor
                  value={formData.refuncPolicy}
                  onChange={(val) => handleEditorChange(val, "refuncPolicy")}
                />
                <Button
                  onClick={handleSubmit}
                  className="w-full"
                  disabled={loading}
                >
                  {loading ? "Updating..." : "Update"}
                </Button>
              </>
            )}
          </div>
        )}

        {/* TERMS */}
        {activeTab === "termAndConditions" && (
          <div className="p-4 bg-light-blue rounded-[20px] flex flex-col gap-4">
            {loading ? (
              <p className="text-sm text-paragraph ">Loading...</p>
            ) : (
              <>
                <RichTextEditor
                  value={formData.termAndConditions}
                  onChange={(val) =>
                    handleEditorChange(val, "termAndConditions")
                  }
                />
                <Button
                  onClick={handleSubmit}
                  className="w-full"
                  disabled={loading}
                >
                  {loading ? "Updating..." : "Update"}
                </Button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Support;
