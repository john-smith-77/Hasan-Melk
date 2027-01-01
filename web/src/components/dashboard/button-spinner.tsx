"use client";

export function ButtonSpinner() {
  return (
    <span
      role="status"
      aria-label="در حال انجام"
      className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
    />
  );
}
