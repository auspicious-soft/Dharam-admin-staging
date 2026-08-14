"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ImageUploader from "@/components/reusableComponents/ImageUploader";
import { MultiSelectChips } from "@/components/reusableComponents/MultiSelectChips";
import { Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import type { RoleUser } from "@/components/roles/roles.columns";
import API from "@/services/api";
import { getAdminData, getAdminRole, patchAdminData } from "@/utils/auth";
import { toast } from "sonner";

import userPic from "@/assets/user-pic.png";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Eye, EyeClosed } from "iconoir-react";
import {
  COUNTRY_CALLING_CODE_OPTIONS,
  getCountryCallingCodeLabel,
  normalizeCountryCodeInput,
} from "@/utils/countryCodes";

type LocationState = {
  user?: RoleUser;
  accessOptions?: unknown;
};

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

const normalizeStatus = (value: unknown): RoleUser["status"] => {
  if (value === true || value === 1) {
    return "Active";
  }

  if (typeof value === "string") {
    const status = value.trim().toLowerCase();
    if (status === "active" || status === "enabled" || status === "true") {
      return "Active";
    }
  }

  return "Inactive";
};

const toAccessArray = (value: unknown): string[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      if (typeof item === "string") {
        return item.trim();
      }

      if (isRecord(item)) {
        return (
          pickString(
            item.name,
            item.label,
            item.title,
            item.moduleName,
            item.tabName
          ) ?? ""
        );
      }

      return "";
    })
    .filter(Boolean);
};

const extractAccessOptions = (responseData: unknown): string[] => {
  if (!isRecord(responseData)) {
    return [];
  }

  const topData = responseData.data;
  if (isRecord(topData) && Array.isArray(topData.access)) {
    return toAccessArray(topData.access);
  }

  if (Array.isArray(responseData.access)) {
    return toAccessArray(responseData.access);
  }

  return [];
};

const mapSystemUserToRoleUser = (item: unknown): RoleUser | null => {
  if (!isRecord(item)) {
    return null;
  }

  const firstName = pickString(item.firstName, item.first_name, item.firstname);
  const lastName = pickString(item.lastName, item.last_name, item.lastname);
  const fullNameFromParts = [firstName, lastName].filter(Boolean).join(" ");

  const name =
    pickString(item.fullName, item.full_name, item.name, fullNameFromParts) ??
    pickString(item.email) ??
    "Unnamed User";

  const roleInfo = isRecord(item.roleId) ? item.roleId : null;
  const accessSources: unknown[] = [
    item.access,
    item.accessTabs,
    item.permissions,
    item.modules,
    roleInfo?.access,
    roleInfo?.permissions,
  ];
  let access: string[] = [];
  for (const source of accessSources) {
    const normalized = toAccessArray(source);
    if (normalized.length > 0) {
      access = normalized;
      break;
    }
  }

  return {
    id: pickString(item._id, item.id, item.userId) ?? "",
    name,
    role: pickString(item.role, item.roleName, item.userRole) ?? "N/A",
    access,
    status: normalizeStatus(item.status ?? item.user_status ?? item.userStatus),
    firstName: firstName ?? undefined,
    lastName: lastName ?? undefined,
    email: pickString(item.email, item.emailAddress) ?? undefined,
    countryCode:
      pickString(item.countryCode, item.country_code, item.phoneCode) ??
      undefined,
    phoneNumber:
      pickString(item.phoneNumber, item.phone, item.mobileNumber, item.mobile) ??
      undefined,
    image:
      pickString(item.image, item.imageUrl, item.profileImage, item.avatar) ??
      undefined,
  };
};

const extractUsersFromResponse = (responseData: unknown): unknown[] => {
  if (!isRecord(responseData)) {
    return [];
  }

  const topLevelData = responseData.data;
  if (Array.isArray(topLevelData)) {
    return topLevelData;
  }

  if (isRecord(topLevelData)) {
    if (Array.isArray(topLevelData.data)) {
      return topLevelData.data;
    }

    if (isRecord(topLevelData.data)) {
      return [topLevelData.data];
    }

    if (isRecord(topLevelData.user)) {
      return [topLevelData.user];
    }
  }

  if (isRecord(responseData.user)) {
    return [responseData.user];
  }

  if (pickString(responseData._id, responseData.id, responseData.userId)) {
    return [responseData];
  }

  return [];
};

const findUserInResponse = (
  responseData: unknown,
  userId: string
): RoleUser | null => {
  const users = extractUsersFromResponse(responseData)
    .map(mapSystemUserToRoleUser)
    .filter((user): user is RoleUser => Boolean(user));

  return users.find((user) => user.id === userId) ?? users[0] ?? null;
};

const splitName = (name: string): { firstName: string; lastName: string } => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return {
    firstName: parts[0] ?? "",
    lastName: parts.slice(1).join(" "),
  };
};

const resolveImagePreview = (image?: string): string => {
  if (!image) {
    return userPic;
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

type EditableStatus = "Active" | "Deleted";

const toEditableStatus = (status: RoleUser["status"]): EditableStatus =>
  status === "Active" ? "Active" : "Deleted";

const toApiStatus = (status: EditableStatus): "ACTIVE" | "DELETED" =>
  status === "Active" ? "ACTIVE" : "DELETED";

const areSameAccess = (left: string[], right: string[]): boolean =>
  left.length === right.length &&
  left.every((item, index) => item === right[index]);

const getApiErrorMessage = (
  error: unknown,
  fallback: string
): string => {
  if (typeof error !== "object" || error === null) {
    return fallback;
  }

  const err = error as {
    response?: { data?: { message?: unknown } };
    message?: unknown;
  };

  const responseMessage = err.response?.data?.message;
  if (typeof responseMessage === "string" && responseMessage.trim()) {
    return responseMessage;
  }

  if (typeof err.message === "string" && err.message.trim()) {
    return err.message;
  }

  return fallback;
};

export default function RoleDetails() {
  const currentAdminRole = getAdminRole();
  const { id = "" } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as LocationState | undefined;
  const passedUser = locationState?.user;
  const passedAccessOptions = toAccessArray(locationState?.accessOptions);
  const fullNameParts = splitName(passedUser?.name ?? "");
  const [logoPreview, setLogoPreview] = useState<string | null>(
    resolveImagePreview(passedUser?.image)
  );

  const [tabs, setTabs] = useState<string[]>(passedUser?.access ?? []);
  const [accessOptions, setAccessOptions] =
    useState<string[]>(() =>
      Array.from(new Set([ ...passedAccessOptions]))
    );
  const availableAccessOptions = useMemo(
    () =>
      Array.from(new Set([ ...accessOptions, ...tabs]))
        .map((item) => item.trim())
        .filter(Boolean),
    [accessOptions, tabs]
  );

  const [formData, setFormData] = useState({
    user_status: toEditableStatus(passedUser?.status ?? "Active"),
    first_name: passedUser?.firstName ?? fullNameParts.firstName,
    last_name: passedUser?.lastName ?? fullNameParts.lastName,
    email: passedUser?.email ?? "",
    country_code: passedUser?.countryCode ?? "",
    phone: passedUser?.phoneNumber ?? "",
    new_password: "",
    confirm_password: "",
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [initialUser, setInitialUser] = useState<{
    firstname: string;
    lastname: string;
    email: string;
    countryCode: string;
    phoneNumber: string;
    status: EditableStatus;
    assignedAccess: string[];
    image: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [isSavingDetails, setIsSavingDetails] = useState(false);
  const [isSavingAccess, setIsSavingAccess] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [isUpdatingImage, setIsUpdatingImage] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    first_name?: string;
    last_name?: string;
    email?: string;
    country_code?: string;
    phone?: string;
    access?: string;
    new_password?: string;
    confirm_password?: string;
    image?: string;
  }>({});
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
    setFieldErrors((prev) => ({
      ...prev,
      [id as keyof typeof prev]: undefined,
    }));
  };

  const handleCountryCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    setFormData((prev) => ({
      ...prev,
      country_code: normalizeCountryCodeInput(value),
    }));
    setFieldErrors((prev) => ({
      ...prev,
      country_code: undefined,
    }));
  };

  const updateSystemUser = async (payload: Record<string, unknown>) => {
    await API.put("/admin/system-users", payload);
  };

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

  const handleSaveDetails = async () => {
    if (!id) return;
    if (!initialUser) {
      toast.error("User details are still loading.");
      return;
    }

    const firstname = formData.first_name.trim();
    const lastname = formData.last_name.trim();
    const email = formData.email.trim();
    const countryCode = normalizeCountryCodeInput(formData.country_code);
    const phoneNumber = formData.phone.trim();
    const sanitizedPhoneDigits = phoneNumber.replace(/\D/g, "");
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const status = formData.user_status;
    const nextErrors: typeof fieldErrors = {};

    if (!firstname) {
      nextErrors.first_name = "First name is required.";
    }
    if (!lastname) {
      nextErrors.last_name = "Last name is required.";
    }
    if (!email) {
      nextErrors.email = "Email is required.";
    } else if (!emailRegex.test(email)) {
      nextErrors.email = "Please enter a valid email address.";
    }
    if (!countryCode) {
      nextErrors.country_code = "Country code is required.";
    }
    if (!phoneNumber) {
      nextErrors.phone = "Phone number is required.";
    } else if (
      sanitizedPhoneDigits.length < 7 ||
      sanitizedPhoneDigits.length > 15
    ) {
      nextErrors.phone = "Phone number must contain 7 to 15 digits.";
    }

    setFieldErrors((prev) => ({
      ...prev,
      first_name: nextErrors.first_name,
      last_name: nextErrors.last_name,
      email: nextErrors.email,
      country_code: nextErrors.country_code,
      phone: nextErrors.phone,
    }));

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    const payload: Record<string, unknown> = { id };
    if (firstname !== initialUser.firstname) payload.firstname = firstname;
    if (lastname !== initialUser.lastname) payload.lastname = lastname;
    if (email !== initialUser.email) payload.email = email;
    if (countryCode !== initialUser.countryCode) payload.countryCode = countryCode;
    if (phoneNumber !== initialUser.phoneNumber) payload.phoneNumber = phoneNumber;
    if (status !== initialUser.status) payload.status = toApiStatus(status);

    if (Object.keys(payload).length === 1) {
      toast("No details changed.");
      return;
    }

    try {
      setIsSavingDetails(true);
      await updateSystemUser(payload);
      setInitialUser((prev) =>
        prev
          ? {
              ...prev,
              firstname,
              lastname,
              email,
              countryCode,
              phoneNumber,
              status,
            }
          : prev
      );
      toast.success("Details updated successfully.");
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Failed to update details."));
    } finally {
      setIsSavingDetails(false);
    }
  };

  const handleSaveAccess = async () => {
    if (!id) return;
    if (!initialUser) {
      toast.error("User details are still loading.");
      return;
    }

    const assignedAccess = tabs.map((item) => item.trim()).filter(Boolean);
    if (!assignedAccess.length) {
      setFieldErrors((prev) => ({
        ...prev,
        access: "Please select at least one access.",
      }));
      return;
    }

    if (areSameAccess(assignedAccess, initialUser.assignedAccess)) {
      toast("No access changes found.");
      return;
    }

    try {
      setIsSavingAccess(true);
      await updateSystemUser({
        id,
        assignedAccess,
      });
      setInitialUser((prev) =>
        prev
          ? {
              ...prev,
              assignedAccess,
            }
          : prev
      );
      toast.success("Access updated successfully.");
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Failed to update access."));
    } finally {
      setIsSavingAccess(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!id) return;
    const nextErrors: typeof fieldErrors = {};

    if (!formData.new_password) {
      nextErrors.new_password = "Please enter new password.";
    } else if (formData.new_password.length < 5) {
      nextErrors.new_password = "Password must be at least 5 characters.";
    }

    if (!formData.confirm_password) {
      nextErrors.confirm_password = "Please confirm your password.";
    } else if (formData.new_password !== formData.confirm_password) {
      nextErrors.confirm_password = "Password and confirm password must match.";
    }

    setFieldErrors((prev) => ({
      ...prev,
      new_password: nextErrors.new_password,
      confirm_password: nextErrors.confirm_password,
    }));

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    try {
      setIsSavingPassword(true);
      await updateSystemUser({
        id,
        password: formData.new_password,
      });
      setFormData((prev) => ({
        ...prev,
        new_password: "",
        confirm_password: "",
      }));
      setFieldErrors((prev) => ({
        ...prev,
        new_password: undefined,
        confirm_password: undefined,
      }));
      toast.success("Password updated successfully.");
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Failed to update password."));
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleUpdateImage = async () => {
    if (!id) return;
    if (!imageFile) {
      setFieldErrors((prev) => ({
        ...prev,
        image: "Please choose a new image first.",
      }));
      return;
    }

    try {
      setIsUpdatingImage(true);
      const uploadedImageKey = await uploadImage(imageFile);
      await updateSystemUser({
        id,
        image: uploadedImageKey,
      });

      const adminData = getAdminData();
      const currentAdminId = adminData
        ? pickString(adminData.id, adminData._id, adminData.userId)
        : null;
      if (currentAdminId && currentAdminId === id) {
        patchAdminData({ image: uploadedImageKey });
      }

      setLogoPreview(resolveImagePreview(uploadedImageKey));
      setImageFile(null);
      setInitialUser((prev) =>
        prev
          ? {
              ...prev,
              image: uploadedImageKey,
            }
          : prev
      );
      setFieldErrors((prev) => ({ ...prev, image: undefined }));
      toast.success("Image updated successfully.");
      navigate("/roles");
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Failed to update image."));
    } finally {
      setIsUpdatingImage(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    const fetchAllAccessOptions = async () => {
      try {
        const response = await API.get("/admin/system-users", {
          params: {
            page: 1,
            limit: 1,
          },
        });

        const options = extractAccessOptions(response.data as unknown);
        if (isMounted && options.length > 0) {
          setAccessOptions((prev) => Array.from(new Set([...prev, ...options])));
        }
      } catch (error) {
        console.error("Failed to fetch access options:", error);
      }
    };

    void fetchAllAccessOptions();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const updateFromUser = (user: RoleUser) => {
      const nameParts = splitName(user.name);
      const firstname = (user.firstName ?? nameParts.firstName).trim();
      const lastname = (user.lastName ?? nameParts.lastName).trim();
      const email = (user.email ?? "").trim();
      const countryCode = (user.countryCode ?? "").trim();
      const phoneNumber = (user.phoneNumber ?? "").trim();
      const status = toEditableStatus(user.status ?? "Active");
      const assignedAccess = (user.access ?? []).map((item) => item.trim()).filter(Boolean);
      const image = (user.image ?? "").trim();

      setLogoPreview(resolveImagePreview(user.image));
      setTabs(assignedAccess);
      setImageFile(null);
      setFieldErrors({});
      setFormData((prev) => ({
        ...prev,
        user_status: status,
        first_name: firstname,
        last_name: lastname,
        email,
        country_code: countryCode,
        phone: phoneNumber,
      }));
      setInitialUser({
        firstname,
        lastname,
        email,
        countryCode,
        phoneNumber,
        status,
        assignedAccess,
        image,
      });
    };

    if (passedUser?.id && passedUser.id === id) {
      updateFromUser(passedUser);
      return;
    }

    let isMounted = true;

    const fetchUserDetails = async () => {
      if (!id) {
        return;
      }

      setIsLoading(true);
      setLoadError("");

      const attempts: Array<() => Promise<unknown>> = [
        async () => (await API.get(`/admin/system-users/${id}`)).data,
        async () =>
          (
            await API.get("/admin/system-users", {
              params: { id },
            })
          ).data,
        async () =>
          (
            await API.get("/admin/system-users", {
              params: { page: 1, limit: 500 },
            })
          ).data,
        async () =>
          (
            await API.get("/admin/system-users", {
              params: { page: 1, limit: 100, search: id },
            })
          ).data,
      ];

      try {
        let resolvedUser: RoleUser | null = null;

        for (const attempt of attempts) {
          try {
            const data = await attempt();
            const options = extractAccessOptions(data);
            if (options.length > 0 && isMounted) {
              setAccessOptions((prev) =>
                Array.from(new Set([...prev, ...options]))
              );
            }
            const foundUser = findUserInResponse(data, id);
            if (foundUser) {
              resolvedUser = foundUser;
              break;
            }
          } catch {
            // Try the next fallback endpoint format.
          }
        }

        if (isMounted && resolvedUser) {
          updateFromUser(resolvedUser);
        } else if (isMounted) {
          setLoadError("Unable to load user details for this user.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void fetchUserDetails();

    return () => {
      isMounted = false;
    };
  }, [id, passedUser]);

  if (currentAdminRole !== "OWNER") {
    return <Navigate to="/roles" replace />;
  }

  return (
    <div className="flex gap-5 w-full flex-col lg:flex-row">
      {isLoading && (
        <p className="text-sm text-paragraph w-full">Loading user details...</p>
      )}
      {!isLoading && loadError && (
        <p className="text-sm text-[#f50927] w-full">{loadError}</p>
      )}
      <div className="">
        <ImageUploader
          preview={logoPreview}
          onChange={setLogoPreview}
          onFileChange={(file) => {
            setImageFile(file);
            setFieldErrors((prev) => ({ ...prev, image: undefined }));
          }}
          buttonLabel="Upload / Change Image"
          containerClass="w-full max-w-80 lg:w-[340px] m-auto"
        />
        {fieldErrors.image ? (
          <p className="text-destructive text-xs mt-2">{fieldErrors.image}</p>
        ) : null}
        <div className="flex justify-end mt-2">
          <Button
            type="button"
            className="px-8"
            onClick={handleUpdateImage}
            disabled={isUpdatingImage || !imageFile}
          >
            {isUpdatingImage ? "Updating Image..." : "Update Image"}
          </Button>
        </div>
        <div className="rounded-2xl bg-light-blue p-4 md:p-7 flex flex-col gap-5 mt-5">
          <h3 className="text-black text-base font-semibold">Status Of User</h3>

          <div className="grid grid-cols-1 gap-4">
            <Select
              value={formData.user_status}
              onValueChange={(value) =>
                setFormData((prev) => ({
                  ...prev,
                  user_status: value === "Deleted" ? "Deleted" : "Active",
                }))
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select Status" />
              </SelectTrigger>

              <SelectContent>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Deleted">InActive</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col gap-5">
        {/* BASIC DETAILS */}
        <div className="rounded-2xl bg-light-blue p-4 md:p-7 flex flex-col gap-5">
          <h3 className="text-black text-base font-semibold">Basic Details</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Input
                id="first_name"
                placeholder="First Name"
                value={formData.first_name}
                onChange={handleChange}
              />
              {fieldErrors.first_name ? (
                <p className="text-destructive text-xs">{fieldErrors.first_name}</p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <Input
                id="last_name"
                placeholder="Last Name"
                value={formData.last_name}
                onChange={handleChange}
              />
              {fieldErrors.last_name ? (
                <p className="text-destructive text-xs">{fieldErrors.last_name}</p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <Input
                id="email"
                type="email"
                placeholder="Email"
                value={formData.email}
                onChange={handleChange}
              />
              {fieldErrors.email ? (
                <p className="text-destructive text-xs">{fieldErrors.email}</p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex gap-2 relative bg-white rounded-[99px] border">
                <Input
                  id="country_code"
                  list="role-details-country-codes"
                  value={formData.country_code}
                  onChange={handleCountryCodeChange}
                  placeholder="Code"
                  className="w-[105px] border-0 rounded-r-none pr-1"
                />
                <datalist id="role-details-country-codes">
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
                />
              </div>
              {(fieldErrors.country_code || fieldErrors.phone) ? (
                <div className="flex flex-col gap-1">
                  {fieldErrors.country_code ? (
                    <p className="text-destructive text-xs">{fieldErrors.country_code}</p>
                  ) : null}
                  {fieldErrors.phone ? (
                    <p className="text-destructive text-xs">{fieldErrors.phone}</p>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>

          <div className="flex justify-end mt-4">
            <Button
              className="px-12"
              onClick={handleSaveDetails}
              disabled={isSavingDetails}
            >
              {isSavingDetails ? "Saving..." : "Save Details"}
            </Button>
          </div>
        </div>

        {/* ACCESS */}
        <div className="rounded-2xl bg-light-blue p-4 md:p-7 flex flex-col gap-5">
          <h3 className="text-black text-base font-semibold">Access</h3>

          <MultiSelectChips<string>
            options={availableAccessOptions}
            value={tabs}
            onChange={(nextTabs) => {
              setTabs(nextTabs);
              setFieldErrors((prev) => ({ ...prev, access: undefined }));
            }}
            placeholder="Select Access Tabs"
          />
          {fieldErrors.access ? (
            <p className="text-destructive text-xs -mt-2">{fieldErrors.access}</p>
          ) : null}

          <div className="flex justify-end mt-4">
            <Button
              className="px-12"
              onClick={handleSaveAccess}
              disabled={isSavingAccess}
            >
              {isSavingAccess ? "Saving..." : "Save Access"}
            </Button>
          </div>
        </div>

        {/* PASSWORD */}
        <div className="rounded-2xl bg-light-blue p-4 md:p-7 flex flex-col gap-5">
          <h3 className="text-black text-base font-semibold">
            Change Password
          </h3>

          <div className="grid grid-cols-1 gap-4">
            {/* Old password is not required for this update API */}
            <div className="flex flex-col gap-2">
              <div className="relative">
                <Input
                  type={showNewPassword ? "text" : "password"}
                  id="new_password"
                  className="pr-10"
                  placeholder="New Password"
                  value={formData.new_password}
                  onChange={handleChange}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-input-888 hover:text-dark-bg"
                >
                  {showNewPassword ? (
                    <EyeClosed className="w-4 h-4" strokeWidth={0.9} />
                  ) : (
                    <Eye className="w-4 h-4" strokeWidth={0.9} />
                  )}
                </button>
              </div>
              {fieldErrors.new_password ? (
                <p className="text-destructive text-xs">{fieldErrors.new_password}</p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2">
              <div className="relative">
                <Input
                  type={showConfirmPassword ? "text" : "password"}
                  id="confirm_password"
                  className="pr-10"
                  placeholder="Confirm Password"
                  value={formData.confirm_password}
                  onChange={handleChange}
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
              {fieldErrors.confirm_password ? (
                <p className="text-destructive text-xs">{fieldErrors.confirm_password}</p>
              ) : null}
            </div>
          </div>

          <div className="flex justify-end mt-4">
            <Button
              className="px-12"
              onClick={handleUpdatePassword}
              disabled={isSavingPassword}
            >
              {isSavingPassword ? "Updating..." : "Update Password"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
