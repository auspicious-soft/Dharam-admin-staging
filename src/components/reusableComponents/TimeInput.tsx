import { Input } from "@/components/ui/input";
import { Clock } from "iconoir-react";

interface TimeInputProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  native?: boolean;
  disabled?: boolean;
}

const TimeInput = ({
  value,
  onChange,
  className,
  native = false,
  disabled = false,
}: TimeInputProps) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (native) {
      onChange(e.target.value);
      return;
    }

    let raw = e.target.value.replace(/[^0-9]/g, ""); // digits only

    // Auto-insert colon after 2 digits: "0130" → "01:30"
    if (raw.length > 2) {
      raw = raw.slice(0, 2) + ":" + raw.slice(2, 4);
    }

    onChange(raw);
  };

  return (
    <div className={`relative w-full ${className ?? ""}`}>
      <Input
        type={native ? "time" : "text"}
        inputMode={native ? undefined : "numeric"}
        maxLength={native ? undefined : 5}
        placeholder={native ? undefined : "hh:mm"}
        value={value}
        onChange={handleChange}
        disabled={disabled}
        className={disabled ? "bg-gray-100 text-gray-400 cursor-not-allowed" : undefined}
      />
      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
        <Clock className="w-4" />
      </span>
    </div>
  );
};

export default TimeInput;
