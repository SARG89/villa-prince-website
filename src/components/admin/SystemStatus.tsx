import * as React from "react";
import { useState } from "react"; // ✅ FIGMA-SAFE: Direct import
import { Check, AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";

interface SystemStatus {
  payment: {
    status: "ok" | "warning" | "error";
    label: string;
    details: string;
  };
  email: {
    status: "ok" | "warning" | "error";
    label: string;
    details: string;
  };
}

export function SystemStatus() {
  const [expanded, setExpanded] = useState(false);

  // Check system status
  const paynowConfigured =
    typeof process !== "undefined" &&
    process.env &&
    process.env.PAYNOW_INTEGRATION_ID &&
    process.env.PAYNOW_INTEGRATION_KEY;

  const emailConfigured =
    typeof process !== "undefined" &&
    process.env &&
    process.env.RESEND_API_KEY;

  const status: SystemStatus = {
    payment: {
      status: paynowConfigured ? "ok" : "warning",
      label: paynowConfigured ? "Payment ✓" : "Payment ⚠️",
      details: paynowConfigured
        ? "Paynow integration is active and ready to process payments."
        : "Paynow integration requires PAYNOW_INTEGRATION_ID and PAYNOW_INTEGRATION_KEY environment variables.",
    },
    email: {
      status: emailConfigured ? "ok" : "warning",
      label: emailConfigured ? "Email ✓" : "Email ⚠️",
      details: emailConfigured
        ? "Email notifications via Resend are active."
        : "Email notifications require RESEND_API_KEY environment variable.",
    },
  };

  const hasWarnings =
    status.payment.status !== "ok" || status.email.status !== "ok";

  return (
    <div className="rounded-2xl border border-black/5 bg-white shadow-[0_10px_30px_rgba(16,24,40,0.06)]">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full px-6 py-4 flex items-center justify-between hover:bg-black/[0.02] transition-colors rounded-2xl"
      >
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div
              className={`h-2 w-2 rounded-full ${
                hasWarnings ? "bg-amber-500 animate-pulse" : "bg-emerald-500"
              }`}
            />
            <span className="text-sm font-semibold text-[#102a26]">
              System Status
            </span>
          </div>

          <div className="flex items-center gap-3">
            <StatusBadge
              label={status.payment.label}
              status={status.payment.status}
            />
            <StatusBadge
              label={status.email.label}
              status={status.email.status}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-[#102a26]/60">
            {expanded ? "Hide details" : "View details"}
          </span>
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-[#102a26]/60" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#102a26]/60" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="px-6 pb-6 space-y-4 border-t border-black/5 pt-4">
          <StatusDetail
            icon={
              status.payment.status === "ok" ? (
                <Check className="w-5 h-5" />
              ) : (
                <AlertTriangle className="w-5 h-5" />
              )
            }
            label="Payment Integration"
            status={status.payment.status}
            details={status.payment.details}
          />

          <StatusDetail
            icon={
              status.email.status === "ok" ? (
                <Check className="w-5 h-5" />
              ) : (
                <AlertTriangle className="w-5 h-5" />
              )
            }
            label="Email Notifications"
            status={status.email.status}
            details={status.email.details}
          />
        </div>
      )}
    </div>
  );
}

function StatusBadge({
  label,
  status,
}: {
  label: string;
  status: "ok" | "warning" | "error";
}) {
  const statusClasses = {
    ok: "bg-emerald-100 text-emerald-700 border-emerald-200",
    warning: "bg-amber-100 text-amber-700 border-amber-200",
    error: "bg-red-100 text-red-700 border-red-200",
  };

  return (
    <div
      className={`px-3 py-1 rounded-full text-xs font-medium border ${statusClasses[status]}`}
    >
      {label}
    </div>
  );
}

function StatusDetail({
  icon,
  label,
  status,
  details,
}: {
  icon: React.ReactNode;
  label: string;
  status: "ok" | "warning" | "error";
  details: string;
}) {
  const statusClasses = {
    ok: {
      bg: "bg-emerald-100",
      text: "text-emerald-700",
      border: "border-emerald-200",
    },
    warning: {
      bg: "bg-amber-100",
      text: "text-amber-700",
      border: "border-amber-200",
    },
    error: {
      bg: "bg-red-100",
      text: "text-red-700",
      border: "border-red-200",
    },
  };

  const colors = statusClasses[status];

  return (
    <div className="flex items-start gap-3 rounded-xl border border-black/5 bg-[#fbfaf7] p-4">
      <div
        className={`mt-0.5 h-9 w-9 rounded-xl ${colors.bg} ${colors.text} border ${colors.border} flex items-center justify-center flex-shrink-0`}
      >
        {icon}
      </div>

      <div className="flex-1">
        <div className="font-semibold text-[#102a26] mb-1">{label}</div>
        <div className="text-sm text-[#102a26]/70 leading-relaxed">
          {details}
        </div>
      </div>
    </div>
  );
}