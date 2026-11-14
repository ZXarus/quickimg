"use client";

import { EXPIRY_OPTIONS, type ExpiryOption } from "@/types/media";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Clock } from "lucide-react";

interface ExpirySelectorProps {
  value: ExpiryOption;
  onChange: (value: ExpiryOption) => void;
}

export function ExpirySelector({ value, onChange }: ExpirySelectorProps) {
  return (
    <div className="flex items-center gap-2">
      <Clock className="h-4 w-4 shrink-0 text-gray-400" />
      <span className="text-sm text-gray-600">Expires in</span>
      <Select value={value} onValueChange={(v) => onChange(v as ExpiryOption)}>
        <SelectTrigger className="w-32 border-gray-200 bg-white text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {EXPIRY_OPTIONS.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
