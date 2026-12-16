import { ActionForm } from "./ActionForm";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { savePartner } from "@/app/admin/actions";

export type PartnerRow = {
  id: string; business_name: string; contact_person: string | null; email: string | null; phone: string | null;
  instagram: string | null; category: string | null; notes: string | null; status: "potential" | "contacted" | "active" | "inactive";
};

export const PARTNER_CATEGORIES = ["Garage / workshop", "Detailing", "Car club", "Venue / hospitality", "Dealer", "Photography / media", "Other"];

export function PartnerForm({ partner }: { partner?: PartnerRow }) {
  return (
    <ActionForm action={savePartner} submitLabel={partner ? "Save partner" : "Add partner"} className="space-y-6">
      <input type="hidden" name="id" value={partner?.id ?? ""} />
      <div className="grid gap-6 sm:grid-cols-2">
        <Field id="business_name" label="Business name" required><Input id="business_name" name="business_name" defaultValue={partner?.business_name} required maxLength={120} /></Field>
        <Field id="contact_person" label="Contact person" optional><Input id="contact_person" name="contact_person" defaultValue={partner?.contact_person ?? ""} maxLength={120} /></Field>
        <Field id="p_email" label="Email" optional><Input id="p_email" name="email" type="email" defaultValue={partner?.email ?? ""} maxLength={254} /></Field>
        <Field id="phone" label="Phone" optional><Input id="phone" name="phone" type="tel" defaultValue={partner?.phone ?? ""} maxLength={40} /></Field>
        <Field id="p_instagram" label="Instagram" optional><Input id="p_instagram" name="instagram" defaultValue={partner?.instagram ?? ""} maxLength={60} placeholder="@handle" /></Field>
        <Field id="category" label="Category" optional>
          <Select id="category" name="category" defaultValue={partner?.category ?? ""}>
            <option value="">Select</option>
            {PARTNER_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </Select>
        </Field>
        <Field id="p_status" label="Status" required>
          <Select id="p_status" name="status" defaultValue={partner?.status ?? "potential"}>
            <option value="potential">Potential</option><option value="contacted">Contacted</option><option value="active">Active</option><option value="inactive">Inactive</option>
          </Select>
        </Field>
      </div>
      <Field id="p_notes" label="Partnership notes" optional><Textarea id="p_notes" name="notes" rows={3} defaultValue={partner?.notes ?? ""} maxLength={4000} /></Field>
    </ActionForm>
  );
}
