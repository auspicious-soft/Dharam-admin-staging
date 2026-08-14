import RolesTable from "@/components/roles/RolesTable";
import { RoleUser } from "@/components/roles/roles.columns";
import TableSearch from "@/components/reusableComponents/TableSearch";
import { Button } from "@/components/ui/button";
import API from "@/services/api";
import { useCallback, useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { getAdminRole, normalizeRoleKey } from "@/utils/auth";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const pickNumber = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return null;
};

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

const mapSystemUserToRoleUser = (item: unknown, index: number): RoleUser => {
  if (!isRecord(item)) {
    return {
      id: `user-${index}`,
      name: "Unnamed User",
      role: "N/A",
      access: [],
      status: "Inactive",
    };
  }

  const roleInfo = isRecord(item.roleId) ? item.roleId : null;

  const firstName = pickString(item.firstName, item.first_name, item.firstname);
  const lastName = pickString(item.lastName, item.last_name, item.lastname);
  const fullNameFromParts = [firstName, lastName].filter(Boolean).join(" ");

  const name =
    pickString(item.fullName, item.full_name, item.name, fullNameFromParts) ??
    pickString(item.email) ??
    "Unnamed User";

  const role =
    pickString(
      item.role,
      item.roleName,
      item.userRole,
      roleInfo?.name,
      roleInfo?.roleName,
      roleInfo?.title
    ) ?? "N/A";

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
    id: pickString(item._id, item.id, item.userId) ?? `user-${index}`,
    name,
    role,
    access,
    status: normalizeStatus(
      pickString(item.status, item.user_status, item.userStatus) ??
        item.isActive ??
        item.active
    ),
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

const extractSystemUsers = (responseData: unknown): unknown[] => {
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

    if (Array.isArray(topLevelData.users)) {
      return topLevelData.users;
    }
  }

  if (Array.isArray(responseData.users)) {
    return responseData.users;
  }

  return [];
};

const canAccessRolesPageForRole = (role: string): boolean =>
  role === "OWNER" || role === "SUPER_ADMIN";

type RolesPagination = {
  totalCount: number;
  totalPages: number;
  page: number;
  limit: number;
  next: boolean;
  previous: boolean;
};

const DEFAULT_PAGE = 1;
const ROLES_PAGE_LIMIT = 10;
const DEFAULT_ROLES_PAGINATION: RolesPagination = {
  totalCount: 0,
  totalPages: 1,
  page: DEFAULT_PAGE,
  limit: ROLES_PAGE_LIMIT,
  next: false,
  previous: false,
};

const DEFAULT_ACCESS_OPTIONS = [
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
];

const extractAccessOptions = (responseData: unknown): string[] => {
  if (!isRecord(responseData)) {
    return [];
  }

  const topData = responseData.data;
  if (isRecord(topData) && Array.isArray(topData.access)) {
    return topData.access
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  if (Array.isArray(responseData.access)) {
    return responseData.access
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
};

const extractPagination = (responseData: unknown): RolesPagination => {
  if (!isRecord(responseData)) {
    return DEFAULT_ROLES_PAGINATION;
  }

  const container = isRecord(responseData.data) ? responseData.data : responseData;
  const rawPagination = isRecord(container.pagination) ? container.pagination : {};

  const page = Math.max(1, Math.floor(pickNumber(rawPagination.page) ?? DEFAULT_PAGE));
  const limit = Math.max(
    1,
    Math.floor(pickNumber(rawPagination.limit) ?? ROLES_PAGE_LIMIT)
  );
  const totalCount = Math.max(
    0,
    Math.floor(
      pickNumber(rawPagination.totalCount) ??
        pickNumber(rawPagination.total) ??
        0
    )
  );
  const totalPagesFromApi = Math.floor(pickNumber(rawPagination.totalPages) ?? 0);
  const totalPages =
    totalPagesFromApi > 0
      ? totalPagesFromApi
      : Math.max(1, Math.ceil(totalCount / limit));

  return {
    totalCount,
    totalPages: Math.max(1, totalPages),
    page,
    limit,
    next:
      typeof rawPagination.next === "boolean"
        ? rawPagination.next
        : page < Math.max(1, totalPages),
    previous:
      typeof rawPagination.previous === "boolean"
        ? rawPagination.previous
        : page > 1,
  };
};

const Roles = () => {
  const navigate = useNavigate();
  const currentAdminRole = getAdminRole();
  const canAccessRolesPage = canAccessRolesPageForRole(currentAdminRole);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(DEFAULT_PAGE);
  const [pagination, setPagination] = useState<RolesPagination>(
    DEFAULT_ROLES_PAGINATION
  );
  const [roles, setRoles] = useState<RoleUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [accessOptions, setAccessOptions] =
    useState<string[]>(DEFAULT_ACCESS_OPTIONS);

  const canViewRoleDetails = useCallback(
    (user: RoleUser): boolean => {
      const targetRole = normalizeRoleKey(user.role);
      if (targetRole === "OWNER") {
        return false;
      }

      return currentAdminRole === "OWNER";
    },
    [currentAdminRole]
  );

  const canDeleteRoleUser = useCallback(
    (user: RoleUser): boolean => {
      const targetRole = normalizeRoleKey(user.role);
      if (targetRole === "OWNER") {
        return false;
      }

      if (currentAdminRole === "OWNER") {
        return true;
      }

      if (currentAdminRole === "SUPER_ADMIN") {
        return targetRole !== "SUPER_ADMIN";
      }

      return false;
    },
    [currentAdminRole]
  );

  const fetchSystemUsers = useCallback(async () => {
    if (!canAccessRolesPage) {
      return;
    }

    try {
      setLoading(true);

      const res = await API.get("/admin/system-users", {
        params: {
          page: currentPage,
          limit: ROLES_PAGE_LIMIT,
          search: debouncedSearch.trim(),
        },
      });

      const nextPagination = extractPagination(res.data as unknown);
      const users = extractSystemUsers(res.data as unknown);
      setPagination(nextPagination);

      if (currentPage > nextPagination.totalPages) {
        setCurrentPage(nextPagination.totalPages);
        return;
      }

      setRoles(users.map(mapSystemUserToRoleUser));
      const backendAccessOptions = extractAccessOptions(res.data as unknown);
      setAccessOptions(
        backendAccessOptions.length > 0
          ? backendAccessOptions
          : DEFAULT_ACCESS_OPTIONS
      );
    } catch (error) {
      console.error("Failed to fetch /admin/system-users:", error);
      setRoles([]);
      setPagination(DEFAULT_ROLES_PAGINATION);
      setAccessOptions(DEFAULT_ACCESS_OPTIONS);
    } finally {
      setLoading(false);
    }
  }, [canAccessRolesPage, currentPage, debouncedSearch]);

  const handleDeleteSystemUser = useCallback(
    async (id: string) => {
      const targetUser = roles.find((user) => user.id === id);
      if (!targetUser || !canDeleteRoleUser(targetUser)) {
        toast.error("You are not allowed to delete this user");
        return;
      }

      try {
        await API.delete("/admin/system-users", {
          params: { id },
        });

        toast.success("User deleted successfully");
        if (roles.length === 1 && currentPage > DEFAULT_PAGE) {
          setCurrentPage((prev) => Math.max(DEFAULT_PAGE, prev - 1));
          return;
        }

        await fetchSystemUsers();
      } catch (error) {
        console.error("Failed to delete /admin/system-users:", error);
        toast.error("Failed to delete user");
        throw error;
      }
    },
    [canDeleteRoleUser, currentPage, fetchSystemUsers, roles]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setCurrentPage(DEFAULT_PAGE);
    }, 350);

    return () => {
      window.clearTimeout(timer);
    };
  }, [search]);

  useEffect(() => {
    fetchSystemUsers();
  }, [fetchSystemUsers]);

  if (!canAccessRolesPage) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-between flex-wrap gap-2 md:gap-4">
        <div className="flex gap-2 flex-wrap item-center">
          <h2 className="text-center justify-start text-Black text-2xl font-bold capitalize leading-[46px]">
            Roles
          </h2>
        </div>
        <div className="flex gap-2 flex-wrap item-center">
          <TableSearch value={search} onChange={setSearch} />
          <Button
            variant="secondary"
            className="h-[44px]"
            onClick={() =>
              navigate("/roles/add", {
                state: { accessOptions },
              })
            }
          >
            Add New
          </Button>
        </div>
      </div>
      <RolesTable
        data={roles}
        isLoading={loading}
        onDelete={handleDeleteSystemUser}
        canView={canViewRoleDetails}
        canDelete={canDeleteRoleUser}
        accessOptions={accessOptions}
      />

      {pagination.totalPages > 1 && (
        <div className="flex justify-center gap-3 mt-3 items-center">
          <Button
            size="sm"
            disabled={loading || !pagination.previous}
            onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
          >
            Previous
          </Button>

          <span className="text-sm">
            Page {pagination.page} of {pagination.totalPages}
          </span>

          <Button
            size="sm"
            disabled={loading || !pagination.next}
            onClick={() =>
              setCurrentPage((prev) => Math.min(pagination.totalPages, prev + 1))
            }
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
};

export default Roles;
