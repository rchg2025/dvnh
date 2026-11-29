"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { ChevronDown, Search, X, Check } from "lucide-react";

export interface OptionItem {
  value: string;
  label: string;
  subLabel?: string;
  badge?: string;
}

interface SearchableSelectProps {
  options: OptionItem[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  allLabel?: string;
  allValue?: string;
  className?: string;
  disabled?: boolean;
  icon?: React.ReactNode;
}

// Bỏ dấu tiếng Việt để tìm kiếm thông minh không phân biệt dấu và hoa thường
function normalizeVietnamese(str: string): string {
  return (str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .trim();
}

export function SearchableSelect({
  options,
  value,
  onChange,
  placeholder = "Chọn...",
  searchPlaceholder = "Gõ để tìm kiếm...",
  allLabel,
  allValue = "ALL",
  className = "",
  disabled = false,
  icon,
}: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Đóng dropdown khi click ra ngoài
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Focus ô tìm kiếm khi mở
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    } else {
      setSearchTerm("");
    }
  }, [isOpen]);

  // Tìm kiếm thông minh qua label, subLabel, badge và value
  const filteredOptions = useMemo(() => {
    if (!searchTerm.trim()) return options;
    const term = normalizeVietnamese(searchTerm);
    return options.filter((opt) => {
      const matchLabel = normalizeVietnamese(opt.label).includes(term);
      const matchSub = opt.subLabel ? normalizeVietnamese(opt.subLabel).includes(term) : false;
      const matchBadge = opt.badge ? normalizeVietnamese(opt.badge).includes(term) : false;
      const matchVal = normalizeVietnamese(opt.value).includes(term);
      return matchLabel || matchSub || matchBadge || matchVal;
    });
  }, [options, searchTerm]);

  // Tìm option đang được chọn
  const selectedOption = useMemo(() => {
    return options.find((opt) => opt.value === value);
  }, [options, value]);

  const displayLabel = useMemo(() => {
    if (allLabel && value === allValue) return allLabel;
    if (selectedOption) return selectedOption.label;
    if (allLabel) return allLabel;
    return placeholder;
  }, [selectedOption, value, allLabel, allValue, placeholder]);

  return (
    <div ref={dropdownRef} className={`relative w-full ${className}`}>
      {/* Nút bấm hiển thị dropdown */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full px-3 py-2 rounded-xl border text-xs sm:text-sm font-medium flex items-center justify-between gap-2 text-left transition-all ${
          disabled
            ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
            : isOpen
            ? "border-blue-500 ring-2 ring-blue-500/20 bg-white text-slate-900 shadow-sm"
            : "border-slate-300 bg-white text-slate-800 hover:border-slate-400 hover:bg-slate-50/50"
        }`}
      >
        <div className="flex items-center gap-2 truncate min-w-0">
          {icon && <span className="text-slate-400 shrink-0">{icon}</span>}
          <span className="truncate">{displayLabel}</span>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-blue-600" : ""
          }`}
        />
      </button>

      {/* Menu xổ xuống với ô tìm kiếm thông minh */}
      {isOpen && (
        <div className="absolute z-50 left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 min-w-[220px]">
          {/* Header ô tìm kiếm */}
          <div className="p-2 border-b border-slate-100 bg-slate-50/70">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                ref={inputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full pl-8 pr-7 py-1.5 rounded-lg border border-slate-200 text-xs bg-white text-slate-900 focus:outline-hidden focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="absolute right-2 top-2 p-0.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
            {searchTerm && (
              <div className="text-[10px] text-slate-400 mt-1 px-1">
                Tìm thấy {filteredOptions.length} kết quả
              </div>
            )}
          </div>

          {/* Danh sách các tùy chọn */}
          <div className="max-h-60 overflow-y-auto p-1 divide-y divide-slate-50 text-xs">
            {/* Lựa chọn "Tất cả" nếu có cấu hình */}
            {allLabel && !searchTerm && (
              <button
                type="button"
                onClick={() => {
                  onChange(allValue);
                  setIsOpen(false);
                }}
                className={`w-full px-3 py-2 rounded-xl text-left font-semibold flex items-center justify-between gap-2 transition-colors ${
                  value === allValue
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                <span>{allLabel}</span>
                {value === allValue && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
              </button>
            )}

            {filteredOptions.length === 0 ? (
              <div className="py-6 px-3 text-center text-xs text-slate-400">
                Không tìm thấy kết quả phù hợp
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                    }}
                    className={`w-full px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? "bg-blue-50 text-blue-700 font-bold"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <div className="truncate min-w-0 flex-1">
                      <div className="truncate flex items-center gap-1.5">
                        {opt.badge && (
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0 font-bold border border-slate-200">
                            {opt.badge}
                          </span>
                        )}
                        <span className="truncate">{opt.label}</span>
                      </div>
                      {opt.subLabel && (
                        <div className="text-[11px] text-slate-400 truncate mt-0.5 font-normal">
                          {opt.subLabel}
                        </div>
                      )}
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
