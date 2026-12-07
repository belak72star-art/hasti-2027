"use client";

import React, { useEffect, useState } from "react";
import { Upload, Plus, Trash2, Image as ImageIcon, Check } from "lucide-react";
import {
  formatIsoRial,
  formatLocalizedNumber,
  tomanToRial,
  type AppLocale,
} from "@/lib/currency";

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-[var(--hasti-border)]">
      <div>
        <h1 className="text-xl sm:text-2xl font-light text-[var(--hasti-fg)]">{title}</h1>
        {subtitle && (
          <p className="text-xs text-[var(--hasti-fg-muted)] mt-1">{subtitle}</p>
        )}
      </div>
      {action && <div className="flex items-center gap-2 shrink-0">{action}</div>}
    </div>
  );
}

export function EmptyState({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="p-12 text-center bg-[var(--hasti-surface)] border border-[var(--hasti-border-subtle)] space-y-3">
      <p className="text-sm text-[var(--hasti-fg)]">{title}</p>
      {subtitle && <p className="text-xs text-[var(--hasti-fg-muted)]">{subtitle}</p>}
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

/**
 * Single-boundary Toman input component.
 * Accepts/emits Toman integers and displays exact canonical IRR Rial value below.
 */
export function MoneyInput({
  label,
  valueToman,
  onChangeToman,
  locale = "fa",
  required = false,
  placeholder = "0",
  allowEmpty = false,
}: {
  label: string;
  valueToman: number | null;
  onChangeToman: (next: number | null) => void;
  locale?: AppLocale;
  required?: boolean;
  placeholder?: string;
  allowEmpty?: boolean;
}) {
  const numVal = valueToman ?? 0;
  return (
    <div>
      <label className="block text-[11px] text-[var(--hasti-fg-muted)] mb-1">
        {label} ({locale === "fa" ? "تومان" : "Toman"}) {required ? "*" : ""}
      </label>
      <input
        type="number"
        min={0}
        step={10000}
        required={required}
        dir="ltr"
        value={valueToman === null ? "" : valueToman}
        placeholder={placeholder}
        onChange={(e) => {
          const raw = e.target.value;
          if (raw === "" && allowEmpty) {
            onChangeToman(null);
            return;
          }
          const parsed = Number(raw);
          onChangeToman(Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : 0);
        }}
        className="w-full bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-3 py-2 text-xs tabular-nums text-[var(--hasti-fg)] focus:outline-none focus:border-[var(--hasti-gold)]"
      />
      {numVal > 0 && (
        <p className="text-[10px] text-[var(--hasti-fg-muted)] mt-1 tabular-nums">
          {formatLocalizedNumber(numVal, locale)} {locale === "fa" ? "تومان" : "Toman"} ={" "}
          <span className="text-[var(--hasti-gold)]">{formatIsoRial(tomanToRial(numVal), locale)}</span>
        </p>
      )}
    </div>
  );
}

export function MetaDataEditor({
  value,
  onChange,
  locale = "fa",
}: {
  value: Record<string, string>;
  onChange: (next: Record<string, string>) => void;
  locale?: AppLocale;
}) {
  const entries = Object.entries(value || {});
  const [newKey, setNewKey] = useState("");
  const [newVal, setNewVal] = useState("");

  const addRow = () => {
    const k = newKey.trim();
    if (!k) return;
    onChange({ ...value, [k]: newVal.trim() });
    setNewKey("");
    setNewVal("");
  };

  const removeRow = (key: string) => {
    const copy = { ...value };
    delete copy[key];
    onChange(copy);
  };

  return (
    <div className="space-y-2.5">
      <p className="text-[11px] uppercase tracking-wider text-[var(--hasti-gold)]">
        {locale === "fa" ? "متادیتای سفارشی (MetaData)" : "Custom Metadata"}
      </p>
      {entries.map(([k, v]) => (
        <div key={k} className="flex items-center gap-2 text-xs">
          <input
            type="text"
            readOnly
            value={k}
            className="w-1/3 bg-[var(--hasti-surface-elevated)] border border-[var(--hasti-border-subtle)] px-2.5 py-1.5 text-[var(--hasti-fg-muted)]"
          />
          <input
            type="text"
            value={v}
            onChange={(e) => onChange({ ...value, [k]: e.target.value })}
            className="flex-1 bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-2.5 py-1.5 text-[var(--hasti-fg)]"
          />
          <button
            type="button"
            onClick={() => removeRow(k)}
            className="p-1.5 text-[var(--hasti-fg-muted)] hover:text-red-400 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
      <div className="flex items-center gap-2 text-xs">
        <input
          type="text"
          value={newKey}
          onChange={(e) => setNewKey(e.target.value)}
          placeholder={locale === "fa" ? "کلید (مثلاً season)" : "Key (e.g. season)"}
          className="w-1/3 bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-2.5 py-1.5 text-[var(--hasti-fg)]"
        />
        <input
          type="text"
          value={newVal}
          onChange={(e) => setNewVal(e.target.value)}
          placeholder={locale === "fa" ? "مقدار" : "Value"}
          className="flex-1 bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] px-2.5 py-1.5 text-[var(--hasti-fg)]"
        />
        <button
          type="button"
          onClick={addRow}
          className="px-3 py-1.5 border border-[var(--hasti-gold)] text-[var(--hasti-gold)] hover:bg-[var(--hasti-gold)] hover:text-[#080808] cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

interface MediaItem {
  id: number;
  url: string;
  originalName: string;
  sizeBytes: number;
}

export function MediaUploader({
  onSelectUrl,
  selectedUrls = [],
  locale = "fa",
  compact = false,
}: {
  onSelectUrl: (url: string) => void;
  selectedUrls?: string[];
  locale?: AppLocale;
  compact?: boolean;
}) {
  const [library, setLibrary] = useState<MediaItem[]>([]);
  const [openPicker, setOpenPicker] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const loadLibrary = async () => {
    const res = await fetch("/api/admin/media", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setLibrary(d.items ?? []);
    }
  };

  useEffect(() => {
    if (openPicker) void loadLibrary();
  }, [openPicker]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload failed");
        return;
      }
      if (data.item?.url) {
        onSelectUrl(data.item.url);
        await loadLibrary();
      }
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs border border-[var(--hasti-gold)] text-[var(--hasti-gold)] hover:bg-[var(--hasti-gold)] hover:text-[#080808] transition cursor-pointer">
          <Upload className="w-3.5 h-3.5" />
          <span>
            {uploading
              ? locale === "fa"
                ? "در حال آپلود..."
                : "Uploading..."
              : locale === "fa"
                ? "آپلود تصویر (JPG/PNG/WEBP)"
                : "Upload Public Image"}
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        <button
          type="button"
          onClick={() => setOpenPicker((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border border-[var(--hasti-border)] text-[var(--hasti-fg-muted)] hover:text-[var(--hasti-fg)] cursor-pointer"
        >
          <ImageIcon className="w-3.5 h-3.5" />
          <span>
            {locale === "fa" ? "انتخاب از کتابخانه تصاویر" : "Media Library"}
          </span>
        </button>
      </div>

      {error && <p className="text-[11px] text-red-400">{error}</p>}

      {openPicker && (
        <div
          className={`grid ${
            compact ? "grid-cols-4" : "grid-cols-4 sm:grid-cols-6"
          } gap-2 p-3 bg-[var(--hasti-input-bg)] border border-[var(--hasti-border)] max-h-56 overflow-y-auto`}
        >
          {library.map((m) => {
            const isSel = selectedUrls.includes(m.url);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onSelectUrl(m.url);
                  if (compact) setOpenPicker(false);
                }}
                className={`relative aspect-square overflow-hidden border bg-[#141414] cursor-pointer group ${
                  isSel ? "border-[var(--hasti-gold)]" : "border-[var(--hasti-border-subtle)]"
                }`}
                title={m.originalName}
              >
                <img src={m.url} alt={m.originalName} className="w-full h-full object-cover" />
                {isSel && (
                  <span className="absolute top-1 end-1 w-4 h-4 bg-[var(--hasti-gold)] text-[#080808] flex items-center justify-center">
                    <Check className="w-2.5 h-2.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
