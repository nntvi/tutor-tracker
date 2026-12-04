"use client";

import { Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  function toggle() {
    const dark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("tutor-tracker-theme", dark ? "dark" : "light");
    } catch {
      // Giao diện vẫn đổi khi trình duyệt không lưu được tuỳ chọn.
    }
  }

  return (
    <Button type="button" variant="outline" size="icon" className="ml-auto size-11 rounded-xl"
      aria-label="Đổi giao diện sáng hoặc tối" onClick={toggle}>
      <Sun className="hidden size-5 dark:block" aria-hidden="true" />
      <Moon className="size-5 dark:hidden" aria-hidden="true" />
    </Button>
  );
}
