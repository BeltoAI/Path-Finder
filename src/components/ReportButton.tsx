"use client";
import { Download } from "lucide-react";

export function ReportButton({
  filename = "path-finder-report.md",
  content
}: {
  filename?: string;
  content: string;
}) {
  const download = () => {
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <button onClick={download} className="btn inline-flex items-center gap-2">
      <Download className="w-4 h-4" /> Download report (.md)
    </button>
  );
}
