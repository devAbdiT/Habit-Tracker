"use client"

import React, { useState, useEffect } from "react"
import { Sun, Moon } from "lucide-react"
import { Button } from "@/components/ui/button"

/**
 * Toggles light/dark mode by adding/removing the `.dark` class on <html>
 * and persisting the user's choice in localStorage.
 */
export function ThemeToggle() {
  const [isDarkMode, setIsDarkMode] = useState(false)

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme")
    const prefersDark =
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches

    // Always respect the user's saved choice before falling back to OS preference
    const shouldBeDark = savedTheme ? savedTheme === "dark" : prefersDark

    document.documentElement.classList.toggle("dark", shouldBeDark)
    setIsDarkMode(shouldBeDark)
  }, [])

  const toggleTheme = () => {
    const nextDark = !isDarkMode
    document.documentElement.classList.toggle("dark", nextDark)
    localStorage.setItem("theme", nextDark ? "dark" : "light")
    setIsDarkMode(nextDark)
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={toggleTheme}
      aria-label={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
      title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
    >
      {isDarkMode ? (
        <Sun className="w-4 h-4 text-[var(--primary)]" />
      ) : (
        <Moon className="w-4 h-4 text-[var(--foreground)]" />
      )}
    </Button>
  )
}
