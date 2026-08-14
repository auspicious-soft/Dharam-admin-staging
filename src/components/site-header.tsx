import { useEffect, useState } from "react";
import { SidebarFooter, SidebarTrigger } from "@/components/ui/sidebar"
import { NavUser } from "./nav-user";
import { ADMIN_DATA_UPDATED_EVENT, getAdminData } from "@/utils/auth";

const pickString = (...values: unknown[]): string | null => {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return null;
};

const resolveUserName = (adminData: Record<string, unknown> | null): string => {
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
    pickString(
      fullName,
      adminData.fullName,
      adminData.name,
      adminData.email
    ) ?? "User"
  );
};

const resolveUserAvatar = (
  adminData: Record<string, unknown> | null
): string | undefined => {
  if (!adminData) {
    return undefined;
  }

  const image = pickString(
    adminData.image,
    adminData.imageUrl,
    adminData.profileImage,
    adminData.avatar
  );

  if (!image) {
    return undefined;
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

type HeaderUser = {
  name: string;
  avatar?: string;
};

const resolveHeaderUser = (
  adminData: Record<string, unknown> | null
): HeaderUser => ({
  name: resolveUserName(adminData),
  avatar: resolveUserAvatar(adminData),
});

export function SiteHeader() {
  const [user, setUser] = useState<HeaderUser>(() =>
    resolveHeaderUser(getAdminData() as Record<string, unknown> | null)
  );

  useEffect(() => {
    const syncUserFromStorage = () => {
      setUser(resolveHeaderUser(getAdminData() as Record<string, unknown> | null));
    };

    window.addEventListener(ADMIN_DATA_UPDATED_EVENT, syncUserFromStorage);
    window.addEventListener("storage", syncUserFromStorage);

    return () => {
      window.removeEventListener(ADMIN_DATA_UPDATED_EVENT, syncUserFromStorage);
      window.removeEventListener("storage", syncUserFromStorage);
    };
  }, []);

  return (
    <header className="sticky top-0 z-10 group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 flex h-14 md:h-16 shrink-0 items-center gap-2 bg-light-blue transition-[width,height] ease-linear">
      <div className="flex w-full items-center justify-between gap-1 px-3 lg:gap-2 lg:px-3">
        <SidebarTrigger className="-ml-1" />
    
        <SidebarFooter>
         <NavUser user={user} />
         </SidebarFooter>
      </div>
    </header>
  )
}
