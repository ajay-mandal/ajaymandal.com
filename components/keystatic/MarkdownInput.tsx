"use client";

import { TextArea } from "@keystar/ui/text-field";
import type { FormFieldInputProps } from "@keystatic/core";

export default function MarkdownInput({
  label,
  description,
  value,
  onChange,
  autoFocus,
}: FormFieldInputProps<string> & { label: string; description?: string }) {
  return (
    <div className="cms-markdown">
      <TextArea
        label={label}
        description={description}
        value={value}
        onChange={onChange}
        autoFocus={autoFocus}
        width="100%"
        spellCheck="true"
      />
    </div>
  );
}
