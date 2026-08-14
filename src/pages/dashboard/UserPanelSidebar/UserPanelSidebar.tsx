import API from "@/services/api";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, Pencil, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

type NavigationItem = {
  id: string;
  key: string;
  name: string;
};

const extractNavigations = (responseData: unknown): NavigationItem[] => {
  if (!isRecord(responseData)) {
    return [];
  }

  const rawList = Array.isArray(responseData.data)
    ? responseData.data
    : isRecord(responseData.data) && Array.isArray(responseData.data.data)
      ? responseData.data.data
      : [];

  return rawList
    .filter(isRecord)
    .map((item, index) => ({
      id:
        (typeof item._id === "string" && item._id.trim()) ||
        (typeof item.id === "string" && item.id.trim()) ||
        `navigation-${index}`,
      key:
        (typeof item.key === "string" && item.key.trim()) ||
        "-",
      name:
        (typeof item.name === "string" && item.name.trim()) ||
        "-",
    }));
};

const UserPanelSidebar = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [navigations, setNavigations] = useState<NavigationItem[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [savingId, setSavingId] = useState<string | null>(null);

  const handleStartEdit = (item: NavigationItem) => {
    if (savingId) {
      return;
    }
    setEditingId(item.id);
    setDraftName(item.name);
  };

  const handleCancelEdit = () => {
    if (savingId) {
      return;
    }
    setEditingId(null);
    setDraftName("");
  };

  const handleSave = async (item: NavigationItem) => {
    const nextName = draftName.trim();
    if (!nextName) {
      toast.error("Name is required.");
      return;
    }

    try {
      setSavingId(item.id);
      await API.post("/admin/navigations", {
        key: item.key,
        name: nextName,
      });

      setNavigations((prev) =>
        prev.map((entry) =>
          entry.id === item.id ? { ...entry, name: nextName } : entry,
        ),
      );
      setEditingId(null);
      setDraftName("");
      toast.success("Navigation updated successfully.");
    } catch (error) {
      toast.error("Failed to update navigation.");
      console.error("Failed to post /admin/navigations:", error);
    } finally {
      setSavingId(null);
    }
  };

  useEffect(() => {
    let isCancelled = false;

    const loadNavigations = async () => {
      try {
        setIsLoading(true);
        const response = await API.get("/admin/navigations");

        if (isCancelled) {
          return;
        }

        const navigationList = extractNavigations(response.data as unknown);
        setNavigations(navigationList);
        console.log("Fetched /admin/navigations:", response.data);
      } catch (error) {
        if (isCancelled) {
          return;
        }

        setNavigations([]);
        toast.error("Failed to load navigations.");
        console.error("Failed to fetch /admin/navigations:", error);
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    loadNavigations();

    return () => {
      isCancelled = true;
    };
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-black text-lg md:text-2xl font-bold md:leading-[46px]">
        User Navigation
      </h2>

      <div className="rounded-[12px] border border-[#E6E6E6] bg-white overflow-hidden">
        <div className="grid grid-cols-2 bg-light-blue px-4 py-3 text-sm font-semibold text-dark-bg">
          <p>Key</p>
          <p>Name</p>
        </div>

        {isLoading ? (
          <p className="px-4 py-4 text-sm text-paragraph">Loading navigations...</p>
        ) : navigations.length === 0 ? (
          <p className="px-4 py-4 text-sm text-paragraph">No navigation items found.</p>
        ) : (
          <div>
            {navigations.map((item) => (
              <div
                key={item.id}
                className="grid grid-cols-2 gap-2 px-4 py-3 text-sm border-t border-[#F1F1F1]"
              >
                <p className="text-dark-bg break-all">{item.key}</p>
                {editingId === item.id ? (
                  <div className="flex items-center gap-2">
                    <Input
                      value={draftName}
                      onChange={(event) => setDraftName(event.target.value)}
                      className="h-9"
                      disabled={savingId === item.id}
                    />
                    <Button
                      type="button"
                      size="icon"
                      variant="secondary"
                      className="h-9 w-9"
                      onClick={() => handleSave(item)}
                      disabled={savingId === item.id}
                    >
                      <Check className="w-4 h-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      className="h-9 w-9"
                      onClick={handleCancelEdit}
                      disabled={savingId === item.id}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-paragraph">{item.name}</p>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      onClick={() => handleStartEdit(item)}
                      disabled={Boolean(savingId)}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default UserPanelSidebar;
