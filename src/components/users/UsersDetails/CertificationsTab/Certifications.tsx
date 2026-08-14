import TableSearch from "@/components/reusableComponents/TableSearch";
import { Button } from "@/components/ui/button";
import React, { useMemo, useState } from "react";
import { Download } from "iconoir-react";
import AddCertificate from "./AddCertificate";

export type UserCertificationItem = {
  id: string;
  title: string;
  subtitle: string;
  pdus: number;
  image?: string | null;
  pdfUrl?: string | null;
};

type Props = {
  data?: UserCertificationItem[];
  isLoading?: boolean;
};

const Certifications = ({ data = [], isLoading = false }: Props) => {
  const [search, setSearch] = useState("");

  const filteredCertifications = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    if (!normalizedSearch) {
      return data;
    }

    return data.filter((item) => {
      const title = item.title.toLowerCase();
      const subtitle = item.subtitle.toLowerCase();
      return (
        title.includes(normalizedSearch) || subtitle.includes(normalizedSearch)
      );
    });
  }, [data, search]);

  const handleDownload = async (
    pdfUrl: string,
    fileName: string = "certificate.pdf"
  ): Promise<void> => {
    try {
      const response = await fetch(pdfUrl);

      if (!response.ok) {
        throw new Error("Failed to fetch PDF");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();

      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("PDF download error:", error);
    }
  };



  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-end items-center flex-wrap gap-3">
        <div className="flex gap-1 md:gap-3 items-center">
          <TableSearch value={search} onChange={setSearch} />
          <AddCertificate />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-5">
        {isLoading ? (
          <p className="col-span-full text-sm text-paragraph">
            Loading certifications...
          </p>
        ) : filteredCertifications.length === 0 ? (
          <p className="col-span-full text-sm text-paragraph">
            No certifications found.
          </p>
        ) : (
          filteredCertifications.map((item) => (
            <div
              key={item.id}
              className="p-3 pb-5 bg-[#DBE8FB] rounded-lg inline-flex flex-col gap-4 lg:gap-5"
            >
              <div className="relative">
                {item.image ? (
                  <img
                    src={item.image}
                    alt="Certifications"
                    className="w-full object-cover rounded-lg"
                  />
                ) : null}
                <Button
                  className="!px-4 !py-[10px] absolute top-4 right-4 z-[1]"
                  onClick={() =>
                    item.pdfUrl
                      ? handleDownload(item.pdfUrl, `${item.title || "certificate"}.pdf`)
                      : undefined
                  }
                  disabled={!item.pdfUrl}
                >
                  <Download className="!w-5 !h-5" /> Download
                </Button>
              </div>

              <div className="flex flex-wrap items-start gap-4 w-full">
                <div className="flex flex-col gap-1 flex-1">
                  <h4 className="text-black text-lg font-bold capitalize">
                    {item.title || "-"}
                  </h4>
                  <p className="text-paragraph text-sm font-medium">
                    {item.subtitle || "-"}
                  </p>
                </div>

                {/* <div className="px-[15.6px] py-2 bg-primary_blue rounded-lg flex flex-col items-center">
                  <div className="text-white text-xl font-semibold">
                    {item.pdus}
                  </div>
                  <div className="text-white text-sm font-medium">PDUs</div>
                </div> */}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Certifications;
