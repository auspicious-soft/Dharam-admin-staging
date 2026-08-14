import { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { ItemPurchased } from "./certificates.types";

type ColumnProps = {
  onView: (row: ItemPurchased) => void;
  onIssue?: (row: ItemPurchased) => void;
  issuingCertificateId?: string | null;
};

export const CertificatesColumns = ({
  onView,
  onIssue,
  issuingCertificateId,
}: ColumnProps): ColumnDef<ItemPurchased>[] => [
  { accessorKey: "CompON", header: "Comp. Date", },
  { accessorKey: "userName", header: "User Name", enableSorting: false, },
  { accessorKey: "email", header: "Email", enableSorting: false, },
  { accessorKey: "course", header: "Course/Program", enableSorting: false, },
  { accessorKey: "status", header: "Status", },
  {
    header: "Action",
    cell: ({ row }) => {
      const { status } = row.original;

      if (status === "Sent") {
        return (
          <Button
            variant="link"
            className="px-0 text-primary_blue"
            onClick={() => onView(row.original)}
          >
            View
          </Button>
        );
      }

      if (status === "To be Issued") {
        const isIssuing = issuingCertificateId === row.original.id;

        return (
          <Button
            variant="link"
            className="px-0 text-primary_blue"
            disabled={isIssuing}
            onClick={() => onIssue?.(row.original)}
          >
            {isIssuing ? "Issuing..." : "Issue Certificate"}
          </Button>
        );
      }

      return null;
    },
  },
];
