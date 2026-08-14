"use client";

import React from "react";
import DataTableActions from "@/components/tableData/DataTableActions";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { FileItem } from "./manageCategories.data";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";

type Props = {
  data: FileItem[];
  onEdit: (row: FileItem) => void;
  onDelete: (id: string) => void;
  onReorder: (activeId: string, overId: string) => void;
  isReordering?: boolean;
};

type SortableRowProps = {
  row: FileItem;
  onEdit: (row: FileItem) => void;
  onDelete: (id: string) => void;
  disabled: boolean;
};

const SortableRow = ({ row, onEdit, onDelete, disabled }: SortableRowProps) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({
      id: row.id,
      disabled,
    });

  return (
    <TableRow
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={isDragging ? "bg-blue-50" : ""}
    >
      <TableCell>
        <Button
          type="button"
          variant="outline"
          className="h-8 px-3 text-xs"
          disabled={disabled}
          {...attributes}
          {...listeners}
        >
          Drag
        </Button>
      </TableCell>
      <TableCell>{row.nameCategory}</TableCell>
      <TableCell>{row.numberFlashCards}</TableCell>
      <TableCell>${row.price}</TableCell>
      <TableCell>#{row.order}</TableCell>
      <TableCell>
        <DataTableActions
          onEdit={() => onEdit(row)}
          onDelete={() => onDelete(row.id)}
        />
      </TableCell>
    </TableRow>
  );
};

const ManageCategoriesTable = ({
  data,
  onEdit,
  onDelete,
  onReorder,
  isReordering = false,
}: Props) => {
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id || isReordering) {
      return;
    }

    onReorder(String(active.id), String(over.id));
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="text-white">Reorder</TableHead>
            <TableHead className="text-white">Name of Category</TableHead>
            <TableHead className="text-white">Total Number of Flash Cards</TableHead>
            <TableHead className="text-white">Price</TableHead>
            <TableHead className="text-white">Order</TableHead>
            <TableHead className="text-white">Action</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          <SortableContext
            items={data.map((item) => item.id)}
            strategy={verticalListSortingStrategy}
          >
            {data.map((row) => (
              <SortableRow
                key={row.id}
                row={row}
                onEdit={onEdit}
                onDelete={onDelete}
                disabled={isReordering}
              />
            ))}
          </SortableContext>
        </TableBody>
      </Table>
    </DndContext>
  );
};

export default ManageCategoriesTable;
