import { INPUT } from "@/components/dashboard/styles";

interface LineFieldProps {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  /** Its limit, in characters, and its height in lines. */
  maxLength?: number;
  rows?: number;
}

/** One of the card's own printed lines: a label over a short textarea. */
export function LineField({
  id,
  label,
  placeholder,
  value,
  onChange,
  maxLength = 120,
  rows = 3,
}: LineFieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="editor-heading">
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        maxLength={maxLength}
        placeholder={placeholder}
        value={value}
        onChange={(control) => onChange(control.target.value)}
        className={`${INPUT} resize-none`}
      />
    </div>
  );
}
