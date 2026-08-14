import React, { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ImageUploader from "@/components/reusableComponents/ImageUploader";
import { MultiSelectChips } from "@/components/reusableComponents/MultiSelectChips";
import API from "@/services/api";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Eye, EyeClosed } from "iconoir-react";
import {
  COUNTRY_CALLING_CODE_OPTIONS,
  normalizeCountryCodeInput,
} from "@/utils/countryCodes";

const ACCESS_OPTIONS = [
  "DASHBOARD",
  "FILE_UPLOAD",
  "USER",
  "COURSE_INTRO",
  "COURSES",
  "LESSONS_VIDEOS",
  "DOMAINS_TASKS",
  "QUESTIONS",
  "EXAMS",
  "FLASH_CARDS",
  "APP_SUPPORT",
  "EXAM_STRATEGY",
  "CERTIFICATES_PDUS",
  "ANNOUNCEMENTS",
  "NOTIFICATIONS",
  "RATING_REVIEWS",
  "ROLES",
  "COMPANY_PROFILE",
] as const;

export default function AddRole() {
  const navigate = useNavigate();
  const location = useLocation();
  const initialAccessOptions = useMemo(() => {
    const locationState = location.state as { accessOptions?: unknown } | null;
    if (!Array.isArray(locationState?.accessOptions)) {
      return [];
    }

    return (locationState.accessOptions as unknown[])
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean);
  }, [location.state]);

  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [tabs, setTabs] = useState<string[]>([]);
  const [accessOptions, setAccessOptions] = useState<string[]>(
    initialAccessOptions.length > 0
      ? initialAccessOptions
      : [...ACCESS_OPTIONS]
  );
  const [isCreating, setIsCreating] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    firstname?: string;
    lastname?: string;
    email?: string;
    countryCode?: string;
    phoneNumber?: string;
    access?: string;
    password?: string;
    confirmPassword?: string;
  }>({});
  const [formData, setFormData] = useState({
    firstname: "",
    lastname: "",
    email: "",
    countryCode: "",
    phoneNumber: "",
    password: "",
    confirmPassword: "",
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
    setFieldErrors((prev) => ({
      ...prev,
      [id as keyof typeof prev]: undefined,
    }));
  };

  const handleCountryCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    setFormData((prev) => ({
      ...prev,
      countryCode: normalizeCountryCodeInput(value),
    }));
    setFieldErrors((prev) => ({
      ...prev,
      countryCode: undefined,
    }));
  };

  const handleAccessChange = (nextTabs: string[]) => {
    setTabs(nextTabs);
    setFieldErrors((prev) => ({ ...prev, access: undefined }));
  };

  useEffect(() => {
    if (initialAccessOptions.length > 0) {
      setAccessOptions(initialAccessOptions);
    }
  }, [initialAccessOptions]);

  const uploadImage = async (file: File): Promise<string> => {
    const uploadData = new FormData();
    uploadData.append("file", file);

    const uploadRes = await API.post("/admin/upload", uploadData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    const uploadedImageKey = uploadRes.data?.data?.key;
    if (!uploadedImageKey || typeof uploadedImageKey !== "string") {
      throw new Error("Image upload failed");
    }

    return uploadedImageKey;
  };

  const handleCreateUser = async () => {
    try {
      const nextErrors: typeof fieldErrors = {};
      const trimmedFirstName = formData.firstname.trim();
      const trimmedLastName = formData.lastname.trim();
      const trimmedEmail = formData.email.trim();
      const trimmedCountryCode = normalizeCountryCodeInput(formData.countryCode);
      const trimmedPhone = formData.phoneNumber.trim();
      const sanitizedPhoneDigits = trimmedPhone.replace(/\D/g, "");
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!trimmedFirstName) {
        nextErrors.firstname = "First name is required.";
      }

      if (!trimmedLastName) {
        nextErrors.lastname = "Last name is required.";
      }

      if (!trimmedEmail) {
        nextErrors.email = "Email is required.";
      } else if (!emailRegex.test(trimmedEmail)) {
        nextErrors.email = "Please enter a valid email address.";
      }

      if (!trimmedCountryCode) {
        nextErrors.countryCode = "Country code is required.";
      }

      if (!trimmedPhone) {
        nextErrors.phoneNumber = "Phone number is required.";
      } else if (
        sanitizedPhoneDigits.length < 7 ||
        sanitizedPhoneDigits.length > 15
      ) {
        nextErrors.phoneNumber =
          "Phone number must contain 7 to 15 digits.";
      }

      if (!formData.password) {
        nextErrors.password = "Password is required.";
      } else if (formData.password.length < 5) {
        nextErrors.password = "Password must be at least 5 characters.";
      }

      if (!formData.confirmPassword) {
        nextErrors.confirmPassword = "Confirm password is required.";
      } else if (formData.password !== formData.confirmPassword) {
        nextErrors.confirmPassword = "Password and confirm password must match.";
      }

      if (!tabs.length) {
        nextErrors.access = "Please select at least one access.";
      }

      setFieldErrors(nextErrors);
      if (Object.keys(nextErrors).length > 0) {
        return;
      }

      setIsCreating(true);

      const uploadedImageUrl = imageFile ? await uploadImage(imageFile) : "";

      await API.post("/admin/system-users", {
        firstname: trimmedFirstName,
        lastname: trimmedLastName,
        email: trimmedEmail,
        password: formData.password,
        image: uploadedImageUrl,
        countryCode: trimmedCountryCode,
        phoneNumber: trimmedPhone,
        assignedAccess: tabs,
      });

      toast.success("User created successfully.");
      navigate("/roles");
    } catch (error: unknown) {
      const err = error as {
        response?: { status?: number; data?: unknown };
        message?: string;
      };
      const apiMessage =
        typeof err.response?.data === "object" &&
        err.response?.data !== null &&
        "message" in err.response.data &&
        typeof (err.response.data as { message?: unknown }).message === "string"
          ? (err.response.data as { message: string }).message
          : null;

      toast.error(apiMessage || "Failed to create user.");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="flex gap-5 w-full flex-col lg:flex-row">
      <div className="">
        <ImageUploader
          preview={logoPreview}
          onChange={setLogoPreview}
          onFileChange={setImageFile}
          buttonLabel="Upload / Change Image"
          containerClass="w-full max-w-80 lg:w-[340px] m-auto"
        />
      </div>

      <div className="flex-1 flex flex-col gap-5">
        <div className=" rounded-2xl bg-light-blue p-4 md:p-7 flex flex-col gap-5">
          <h3 className="text-black text-base font-semibold">Basic Details</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Input
                type="text"
                id="firstname"
                value={formData.firstname}
                onChange={handleChange}
                placeholder="First Name"
              />
              {fieldErrors.firstname ? (
                <p className="text-destructive text-xs">{fieldErrors.firstname}</p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <Input
                type="text"
                id="lastname"
                value={formData.lastname}
                onChange={handleChange}
                placeholder="Last Name"
              />
              {fieldErrors.lastname ? (
                <p className="text-destructive text-xs">{fieldErrors.lastname}</p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <Input
                type="email"
                id="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Email"
              />
              {fieldErrors.email ? (
                <p className="text-destructive text-xs">{fieldErrors.email}</p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex gap-2 relative bg-white rounded-[99px] outline-none w-full border border-[#e8e8e8] text-paragraph text-sm font-light">
                <Input
                  id="countryCode"
                  list="add-role-country-codes"
                  value={formData.countryCode}
                  onChange={handleCountryCodeChange}
                  placeholder="Code"
                  className="w-[105px] border-0 rounded-r-none pr-1"
                />
                <datalist id="add-role-country-codes">
                  {COUNTRY_CALLING_CODE_OPTIONS.map((option) => (
                    <option
                      key={option.code}
                      value={option.code}
                      label={option.label}
                    />
                  ))}
                </datalist>

                <Input
                  className="border-0 border-l rounded-tl-none rounded-bl-none"
                  type="tel"
                  id="phoneNumber"
                  value={formData.phoneNumber}
                  onChange={handleChange}
                  placeholder="Phone Number"
                />
              </div>
              {(fieldErrors.countryCode || fieldErrors.phoneNumber) ? (
                <div className="flex flex-col gap-1">
                  {fieldErrors.countryCode ? (
                    <p className="text-destructive text-xs">{fieldErrors.countryCode}</p>
                  ) : null}
                  {fieldErrors.phoneNumber ? (
                    <p className="text-destructive text-xs">{fieldErrors.phoneNumber}</p>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>
        <div className=" rounded-2xl bg-light-blue p-4 md:p-7 flex flex-col gap-5">
          <h3 className="text-black text-base font-semibold">Access</h3>
          <MultiSelectChips<string>
            options={accessOptions}
            value={tabs}
            onChange={handleAccessChange}
            placeholder="Select Access Tabs"
          />
          {fieldErrors.access ? (
            <p className="text-destructive text-xs -mt-2">{fieldErrors.access}</p>
          ) : null}
        </div>

        <div className=" rounded-2xl bg-light-blue p-4 md:p-7 flex flex-col gap-5">
          <h3 className="text-black text-base font-semibold">
            Change Password
          </h3>
          <div className="grid grid-cols-1 gap-4">
            <div className="flex flex-col gap-2">
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  id="password"
                  className="pr-10"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-input-888 hover:text-dark-bg"
                >
                  {showPassword ? (
                    <EyeClosed className="w-4 h-4" strokeWidth={0.9} />
                  ) : (
                    <Eye className="w-4 h-4" strokeWidth={0.9} />
                  )}
                </button>
              </div>
              {fieldErrors.password ? (
                <p className="text-destructive text-xs">{fieldErrors.password}</p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <div className="relative">
                <Input
                  type={showConfirmPassword ? "text" : "password"}
                  id="confirmPassword"
                  className="pr-10"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Confirm Password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-input-888 hover:text-dark-bg"
                >
                  {showConfirmPassword ? (
                    <EyeClosed className="w-4 h-4" strokeWidth={0.9} />
                  ) : (
                    <Eye className="w-4 h-4" strokeWidth={0.9} />
                  )}
                </button>
              </div>
              {fieldErrors.confirmPassword ? (
                <p className="text-destructive text-xs">{fieldErrors.confirmPassword}</p>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex justify-end mt-1">
          <Button className="px-12" onClick={handleCreateUser} disabled={isCreating}>
            {isCreating ? "Creating..." : "Create User"}
          </Button>
        </div>
      </div>
    </div>
  );
}
