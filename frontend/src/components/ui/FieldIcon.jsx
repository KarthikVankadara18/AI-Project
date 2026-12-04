import React from "react";
import { Building2, CalendarDays, Fingerprint, Hash, IdCard, Mail, Phone, UserRound } from "lucide-react";

const ICONS = {
  employee_id: Hash, name: UserRound, email: Mail, phone: Phone,
  aadhaar: Fingerprint, date_of_joining: CalendarDays, department: Building2,
};

/** Icon for a validated field. `tile` renders it on its own gradient chip (colour set by [data-field]). */
export function FieldIcon({ field, size = 17, tile = false }) {
  const Icon = ICONS[field] ?? IdCard;
  const icon = <Icon size={size} strokeWidth={1.8} aria-hidden="true" />;
  return tile ? <span className="field-tile" data-field={field}>{icon}</span> : icon;
}
