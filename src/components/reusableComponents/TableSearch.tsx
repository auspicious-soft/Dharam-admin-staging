import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search } from "iconoir-react";
import React from "react";

interface TableSearchProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

export default function TableSearch({
  value,
  onChange,
  disabled = false,
  placeholder = "Search",
}: TableSearchProps) {
  return (
    <form
      className="relative"
      onSubmit={(e) => e.preventDefault()}
    >
      <Input
        id="search"
        type="text"
        placeholder={placeholder}
        name="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="pr-9 py-2 h-[44px]"
      />

      <Button
        type="submit"
        size="icon"
        variant="ghost"
        disabled={disabled}
        className="text-paragraph rounded-lg absolute top-1/2 right-2 -translate-y-1/2"
      >
        <Search />
      </Button>
    </form>
  );
}
