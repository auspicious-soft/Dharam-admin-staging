export interface AdminData {
  [key: string]: unknown;
}

export const ADMIN_DATA_UPDATED_EVENT = "admin-data-updated";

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

export const normalizeRoleKey = (role: unknown): string => {
  if (typeof role !== "string") {
    return "";
  }

  const normalized = role
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");

  if (normalized === "SUPERADMIN") {
    return "SUPER_ADMIN";
  }

  return normalized;
};

export const isAuthenticated = (): boolean => {
  return !!localStorage.getItem("adminToken");
};

export const getAdminData = (): AdminData | null => {
  const rawAdminData = localStorage.getItem("adminData");
  if (!rawAdminData) {
    return null;
  }

  try {
    const parsed = JSON.parse(rawAdminData) as unknown;
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

export const getAdminRole = (): string => {
  const admin = getAdminData();
  if (!admin) {
    return "";
  }

  const directRole = pickString(admin.role, admin.roleName, admin.userRole);
  if (directRole) {
    return normalizeRoleKey(directRole);
  }

  if (isRecord(admin.role)) {
    const nestedRole = pickString(
      admin.role.name,
      admin.role.role,
      admin.role.roleName,
      admin.role.title
    );
    if (nestedRole) {
      return normalizeRoleKey(nestedRole);
    }
  }

  return "";
};

export const getAdminDisplayName = (
  adminData: AdminData | null = getAdminData()
): string => {
  if (!adminData) {
    return "User";
  }

  const firstName = pickString(
    adminData.firstname,
    adminData.firstName,
    adminData.first_name
  );
  const lastName = pickString(
    adminData.lastname,
    adminData.lastName,
    adminData.last_name
  );
  const fullName = [firstName, lastName].filter(Boolean).join(" ").trim();

  return (
    pickString(fullName, adminData.fullName, adminData.name, adminData.email) ??
    "User"
  );
};

export const hasAnyRole = (roles: string[]): boolean => {
  const currentRole = getAdminRole();
  return roles.map(normalizeRoleKey).includes(currentRole);
};

const toAccessArray = (value: unknown): string[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim().toUpperCase())
    .filter(Boolean);
};

export const getAdminAccess = (): string[] => {
  const admin = getAdminData();
  if (!admin) {
    return [];
  }

  const directAccess = toAccessArray(admin.access);
  if (directAccess.length > 0) {
    return directAccess;
  }

  if (isRecord(admin.role)) {
    const nestedAccess = toAccessArray(admin.role.access);
    if (nestedAccess.length > 0) {
      return nestedAccess;
    }
  }

  return [];
};

export const hasAccess = (accessKey: string): boolean => {
  const normalizedKey = accessKey.trim().toUpperCase();
  if (!normalizedKey) {
    return false;
  }

  const access = getAdminAccess();
  if (access.length === 0) {
    return true;
  }

  return access.includes(normalizedKey);
};

const ACCESSIBLE_ROUTES = [
  { accessKey: "DASHBOARD", path: "/dashboard" },
  { accessKey: "FILE_UPLOAD", path: "/upload-files" },
  { accessKey: "USER", path: "/users" },
  { accessKey: "COURSE_INTRO", path: "/course-introduction" },
  { accessKey: "LESSONS_VIDEOS", path: "/lessons-videos" },
  { accessKey: "DOMAINS_TASKS", path: "/domains-tasks" },
  { accessKey: "QUESTIONS", path: "/questions" },
  { accessKey: "EXAMS", path: "/exams" },
  { accessKey: "FLASH_CARDS", path: "/flash-cards" },
  { accessKey: "APP_SUPPORT", path: "/application-support" },
  { accessKey: "EXAM_STRATEGY", path: "/exam-strategy" },
  { accessKey: "CERTIFICATES_PDUS", path: "/certificates-pdus" },
  { accessKey: "ANNOUNCEMENTS", path: "/announcements" },
  { accessKey: "NOTIFICATIONS", path: "/notifications" },
  { accessKey: "RATING_REVIEWS", path: "/ratings-reviews" },
  { accessKey: "SUPPORT", path: "/support" },
  { accessKey: "COURSES", path: "/courses" },
  { accessKey: "SUBSCRIPTION_MANAGEMENT", path: "/subscription-management" },
  { accessKey: "SUBSCRIPTION_PURCHASED", path: "/subscriptions-purchased" },
  { accessKey: "MOCK_EXAM", path: "/mock-exams" },
  { accessKey: "TICKETS", path: "/tickets" },
  { accessKey: "USER_NAVIGATION", path: "/userpanelsidebar" },
];

export const getAccessKeyForPath = (path: string): string | null => {
  const matchedRoute = ACCESSIBLE_ROUTES
    .filter((route) => path === route.path || path.startsWith(`${route.path}/`))
    .sort((a, b) => b.path.length - a.path.length)[0];

  return matchedRoute?.accessKey ?? null;
};

export const getDefaultAuthenticatedPath = (): string => {
  return ACCESSIBLE_ROUTES.find((route) => hasAccess(route.accessKey))?.path ?? "/dashboard";
};

export const setAuthData = (token: string, admin: AdminData): void => {
  localStorage.setItem("adminToken", token);
  localStorage.setItem("adminData", JSON.stringify(admin));
};

export const patchAdminData = (patch: Partial<AdminData>): void => {
  const currentAdminData = getAdminData();
  if (!currentAdminData) {
    return;
  }

  const nextAdminData = {
    ...currentAdminData,
    ...patch,
  };

  localStorage.setItem("adminData", JSON.stringify(nextAdminData));
  window.dispatchEvent(new Event(ADMIN_DATA_UPDATED_EVENT));
};

export const logout = (): void => {
  localStorage.removeItem("adminToken");
  localStorage.removeItem("adminData");
};
