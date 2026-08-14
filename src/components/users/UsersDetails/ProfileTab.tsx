"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import API from "@/services/api";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import {
  COUNTRY_CALLING_CODE_OPTIONS,
  getCountryCallingCodeLabel,
  normalizeCountryCodeInput,
} from "@/utils/countryCodes";

export type UserProfileData = {
  firstName: string;
  lastName: string;
  email: string;
  countryCode: string;
  phone: string;
  status: string;
  image: string | null;
  imageUrl: string | null;
};

type Props = {
  userId?: string;
  profile: UserProfileData | null;
  isLoading?: boolean;
  onProfileUpdated?: (profile: UserProfileData) => void;
};

const pickString = (...values: unknown[]): string | null => {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return null;
};

const resolveImageUrl = (image: string | null): string | null => {
  if (!image) {
    return null;
  }

  if (image.startsWith("http://") || image.startsWith("https://")) {
    return image;
  }

  const bucketBaseUrl = import.meta.env.VITE_AWS_BUCKET_PATH;
  if (bucketBaseUrl && typeof bucketBaseUrl === "string") {
    return `${bucketBaseUrl}${image}`;
  }

  return image;
};

const uploadProfileImage = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await API.post("/admin/upload", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return pickString(response.data?.data?.key, response.data?.data?.url) ?? "";
};

export default function ProfileTab({
  userId,
  profile,
  isLoading = false,
  onProfileUpdated,
}: Props) {
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [imagePath, setImagePath] = useState<string | null>(null);
  const [isSavingDetails, setIsSavingDetails] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    user_status: "Active",
    first_name: "",
    last_name: "",
    email: "",
    country_code: "",
    phone: "",
    old_password: "",
    new_password: "",
    confirm_password: "",
  });

  useEffect(() => {
    if (!profile) {
      return;
    }

    setLogoPreview(profile.imageUrl ?? null);
    setSelectedImageFile(null);
    setImagePath(profile.image);
    setFormData((prev) => ({
      ...prev,
      user_status: profile.status || "Active",
      first_name: profile.firstName,
      last_name: profile.lastName,
      email: profile.email,
      country_code: profile.countryCode,
      phone: profile.phone,
    }));
  }, [profile]);

  const availableCountryCodeOptions = useMemo(
    () =>
      Array.from(
        new Set(
          [
            ...COUNTRY_CALLING_CODE_OPTIONS.map((option) => option.code),
            formData.country_code,
          ]
            .filter(Boolean)
            .map((code) => code.trim())
        )
      )
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
        .map((code) => ({
          code,
          label: getCountryCallingCodeLabel(code),
        })),
    [formData.country_code]
  );

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
  };

  const handleCountryCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({
      ...prev,
      country_code: normalizeCountryCodeInput(e.target.value),
    }));
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file.");
      return;
    }

    setSelectedImageFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const buildUpdatePayload = async (password?: string) => {
    if (!userId) {
      throw new Error("User ID is missing.");
    }

    const uploadedImage = selectedImageFile
      ? await uploadProfileImage(selectedImageFile)
      : imagePath ?? "";

    return {
      userId,
      firstname: formData.first_name.trim(),
      lastname: formData.last_name.trim(),
      countryCode: normalizeCountryCodeInput(formData.country_code),
      phoneNumber: formData.phone.trim(),
      image: uploadedImage,
      ...(password ? { password } : {}),
    };
  };

  const applySavedProfile = (nextImagePath: string) => {
    const nextProfile: UserProfileData = {
      firstName: formData.first_name.trim(),
      lastName: formData.last_name.trim(),
      email: formData.email,
      countryCode: normalizeCountryCodeInput(formData.country_code),
      phone: formData.phone.trim(),
      status: formData.user_status,
      image: nextImagePath || null,
      imageUrl: resolveImageUrl(nextImagePath || null),
    };

    setImagePath(nextProfile.image);
    setLogoPreview(nextProfile.imageUrl);
    setSelectedImageFile(null);
    onProfileUpdated?.(nextProfile);
  };

  const handleSaveDetails = async () => {
    if (!formData.first_name.trim() || !formData.last_name.trim()) {
      toast.error("First name and last name are required.");
      return;
    }

    try {
      setIsSavingDetails(true);
      const payload = await buildUpdatePayload();
      await API.put("/admin/user-update", payload);
      applySavedProfile(payload.image);
      toast.success("User details updated successfully.");
    } catch (error) {
      toast.error("Failed to update user details.");
      console.error("Failed to put /admin/user-update:", error);
    } finally {
      setIsSavingDetails(false);
    }
  };

  const handleVerifyPassword = async () => {
    if (!formData.new_password) {
      toast.error("Please enter new password.");
      return;
    }

    if (formData.new_password.length < 5) {
      toast.error("Password must be at least 5 characters.");
      return;
    }

    if (formData.new_password !== formData.confirm_password) {
      toast.error("Password and confirm password must match.");
      return;
    }

    try {
      setIsSavingPassword(true);
      const payload = await buildUpdatePayload(formData.new_password);
      await API.put("/admin/user-update", payload);
      applySavedProfile(payload.image);
      setFormData((prev) => ({
        ...prev,
        new_password: "",
        confirm_password: "",
      }));
      toast.success("Password updated successfully.");
    } catch (error) {
      toast.error("Failed to update password.");
      console.error("Failed to put /admin/user-update password:", error);
    } finally {
      setIsSavingPassword(false);
    }
  };

  const controlsDisabled = isLoading || isSavingDetails || isSavingPassword;

  return (
    <div className="flex gap-5 w-full flex-col lg:flex-row">
      <div className="">
        {/* <ImageUploader
          preview={logoPreview}
          onChange={setLogoPreview}
          buttonLabel="Upload / Change Image"
          containerClass="w-full max-w-80 lg:w-[340px] m-auto"
        /> */}
        <div className="w-full max-w-80 lg:w-[340px] m-auto flex flex-col gap-4">
          <div className="h-[280px] bg-[#f8f8f8] rounded-[20px] border border-[#e6e6e6] flex items-center justify-center overflow-hidden">
            {logoPreview ? (
              <img
                src={logoPreview}
                alt="Profile"
                className="w-full object-cover h-full"
              />
            ) : (
              <span className="text-gray-400 text-sm">No Image</span>
            )}
          </div>
          <div className="flex justify-center">
            <input
              ref={imageInputRef}
              id="profile_image"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageChange}
              disabled={controlsDisabled}
            />
            <Button
              type="button"
              className="px-8 w-full"
              disabled={controlsDisabled}
              onClick={() => imageInputRef.current?.click()}
            >
              Upload/Change Image
            </Button>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col gap-5">
        {/* BASIC DETAILS */}
        <div className="rounded-2xl bg-light-blue p-4 md:p-7 flex flex-col gap-5">
          <h3 className="text-black text-base font-semibold">Basic Details</h3>
          {isLoading && (
            <p className="text-sm text-muted-foreground">Loading profile...</p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              id="first_name"
              placeholder="First Name"
              value={formData.first_name}
              onChange={handleChange}
              disabled={controlsDisabled}
            />

            <Input
              id="last_name"
              placeholder="Last Name"
              value={formData.last_name}
              onChange={handleChange}
              disabled={controlsDisabled}
            />

            <Input
              id="email"
              type="email"
              placeholder="Email"
              className="bg-grey-400"
              value={formData.email}
              onChange={handleChange}
              disabled
            />

            <div className="flex gap-2 relative bg-white rounded-[99px] border">
              <Input
                id="country_code"
                list="profile-country-codes"
                value={formData.country_code}
                onChange={handleCountryCodeChange}
                placeholder="Code"
                disabled={controlsDisabled}
                className="w-[120px] border-0 rounded-r-none pr-1"
              />
              <datalist id="profile-country-codes">
                {availableCountryCodeOptions.map((option) => (
                  <option
                    key={option.code}
                    value={option.code}
                    label={option.label}
                  />
                ))}
              </datalist>

              <Input
                id="phone"
                type="tel"
                className="border-0 border-l rounded-l-none"
                placeholder="Phone Number"
                value={formData.phone}
                onChange={handleChange}
                disabled={controlsDisabled}
              />
            </div>
          </div>

          <div className="flex justify-end mt-4">
            <Button
              className="px-12"
              onClick={handleSaveDetails}
              disabled={controlsDisabled || !userId}
            >
              {isSavingDetails ? "Saving..." : "Save Details"}
            </Button>
          </div>
        </div>

        {/* PASSWORD */}
        <div className="rounded-2xl bg-light-blue p-4 md:p-7 flex flex-col gap-5">
          <h3 className="text-black text-base font-semibold">
            Change Password
          </h3>

          <div className="grid grid-cols-1 gap-4">
            <div className="relative">
              <Input
                type={showNewPassword ? "text" : "password"}
                id="new_password"
                placeholder="New Password"
                value={formData.new_password}
                onChange={handleChange}
                disabled={controlsDisabled}
                className="pr-11"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2 text-paragraph hover:bg-transparent"
                onClick={() => setShowNewPassword((prev) => !prev)}
                disabled={controlsDisabled}
                aria-label={showNewPassword ? "Hide new password" : "Show new password"}
              >
                {showNewPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </Button>
            </div>

            <div className="relative">
              <Input
                type={showConfirmPassword ? "text" : "password"}
                id="confirm_password"
                placeholder="Confirm Password"
                value={formData.confirm_password}
                onChange={handleChange}
                disabled={controlsDisabled}
                className="pr-11"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2 text-paragraph hover:bg-transparent"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                disabled={controlsDisabled}
                aria-label={
                  showConfirmPassword
                    ? "Hide confirm password"
                    : "Show confirm password"
                }
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </Button>
            </div>
          </div>

          <div className="flex justify-end mt-4">
            <Button
              className="px-12"
              onClick={handleVerifyPassword}
              disabled={controlsDisabled || !userId}
            >
              {isSavingPassword ? "Verifying..." : "Verify"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
