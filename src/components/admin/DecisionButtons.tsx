"use client";
import { decideApplication } from "@/app/admin/actions";
import { CheckIcon, MailIcon, XSmallIcon } from "@/components/ui/Icons";
import { ConfirmAction } from "./ConfirmAction";

export function DecisionButtons({ id, name, status, compact = false, fullWidth = false, withInfo = false }: {
  id: string; name: string; status: string; compact?: boolean; fullWidth?: boolean; withInfo?: boolean;
}) {
  const size = compact ? "sm" : "md";
  const w = fullWidth ? "w-full" : "";
  const open = status === "pending" || status === "info_requested";
  return (
    <>
      {status !== "approved" && (
        <ConfirmAction action={decideApplication} hidden={{ id, decision: "approved" }}
          trigger="Approve" triggerVariant="primary" triggerSize={size} className={w}
          icon={compact ? undefined : <CheckIcon className="size-4" />}
          title={`Approve ${name}?`}
          body={<>This adds {name} to Members and records today as the decision date. An approval email is sent if email is configured.</>}
          confirmLabel="Approve" />
      )}
      {status !== "rejected" && (open || !compact) && (
        <ConfirmAction action={decideApplication} hidden={{ id, decision: "rejected" }}
          trigger="Reject" triggerVariant="secondary" triggerSize={size} className={w}
          icon={compact ? undefined : <XSmallIcon className="size-4" />}
          title={`Reject ${name}?`}
          body={<>A respectful notification is sent if email is configured. Your note below stays private.{status === "approved" && " The linked member will be marked inactive."}</>}
          textarea={{ name: "note", label: "Private note (optional)", placeholder: "Reason, for your records only" }}
          confirmLabel="Reject" confirmVariant="danger" />
      )}
      {withInfo && open && (
        <ConfirmAction action={decideApplication} hidden={{ id, decision: "info_requested" }}
          trigger="Request information" triggerVariant="ghost" triggerSize={size} className={w}
          icon={compact ? undefined : <MailIcon className="size-4" />}
          title="Request more information"
          body="The application stays on file and is marked as awaiting information. Your message is emailed to the applicant if email is configured."
          textarea={{ name: "message", label: "Message to the applicant", required: true, placeholder: "e.g. Could you send a clearer photo of the car with the plate covered?" }}
          confirmLabel="Send request" />
      )}
    </>
  );
}
