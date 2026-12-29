"use client"

import React, { useState, useEffect } from "react"
import { Category, Recurrence } from "@/lib/types"
import { formatDateKey } from "@/lib/date"
import { X, Calendar, Clock, Tag, RefreshCw, Sparkles } from "lucide-react"
import { toast } from "sonner"

export interface TaskFormData {
  id?: string
  title: string
  category: Category | ""
  recurrence: Recurrence
  repeatDays?: number[]
  scheduledTime: string
  startDate: string
  emailReminderEnabled: boolean
}

const WEEKDAY_OPTIONS = [
  { value: 0, label: "Sun" },
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
]

interface AddEditTaskModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: TaskFormData) => Promise<void>
  initialData?: TaskFormData | null
}

export function AddEditTaskModal({
  isOpen,
  onClose,
  onSubmit,
  initialData,
}: AddEditTaskModalProps) {
  const [formData, setFormData] = useState<TaskFormData>({
    title: "",
    category: Category.PERSONAL,
    recurrence: Recurrence.DAILY,
    repeatDays: [],
    scheduledTime: "08:00 AM",
    startDate: formatDateKey(new Date()),
    emailReminderEnabled: true,
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [naturalText, setNaturalText] = useState("")
  const [isParsing, setIsParsing] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [isOpen, onClose])

  const handleParse = async () => {
    if (!naturalText.trim()) return
    setIsParsing(true)
    try {
      const res = await fetch("/api/ai/parse-task", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: naturalText })
      })
      if (!res.ok) {
        throw new Error("Parse failed")
      }
      const data = await res.json()
      
      setFormData(prev => ({
        ...prev,
        title: data.title || prev.title,
        recurrence: data.recurrence || prev.recurrence,
        scheduledTime: data.scheduledTime || prev.scheduledTime,
        category: data.category || prev.category
      }))
      setNaturalText("")
      toast.success("Parsed successfully! Review the fields below.")
    } catch (e) {
      toast.error("Couldn't parse that — try the form below")
    } finally {
      setIsParsing(false)
    }
  }

  const toggleWeekday = (dayValue: number) => {
    setFormData((prev) => {
      const current = prev.repeatDays ?? []
      const exists = current.includes(dayValue)
      const next = exists
        ? current.filter((d) => d !== dayValue)
        : [...current, dayValue].sort((a, b) => a - b)
      return { ...prev, repeatDays: next }
    })
  }

  useEffect(() => {
    if (initialData) {
      setFormData({
        ...initialData,
        repeatDays: initialData.repeatDays ?? [],
      })
    } else {
      setFormData({
        title: "",
        category: Category.PERSONAL,
        recurrence: Recurrence.DAILY,
        repeatDays: [],
        scheduledTime: "08:00 AM",
        startDate: formatDateKey(new Date()),
        emailReminderEnabled: true,
      })
    }
  }, [initialData, isOpen])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title.trim()) {
      setFormError("Please enter a habit title.")
      return
    }
    setFormError(null)

    setIsSubmitting(true)
    try {
      await onSubmit(formData)
      onClose()
    } catch (error) {
      console.error("Error submitting task:", error)
      setFormError("Could not save habit. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="bg-[var(--card)] text-[var(--card-foreground)] rounded-2xl shadow-xl border border-[var(--border)] max-w-md w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b pb-3 border-[var(--border)]">
          <h2 className="text-lg font-semibold tracking-tight">
            {initialData ? "Edit Habit" : "Add New Habit"}
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-[var(--muted-foreground)] hover:bg-[var(--muted)] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Natural Language Input */}
          {!initialData && (
            <div className="bg-[var(--primary)]/5 dark:bg-[var(--primary)]/10 border border-[var(--primary)]/20 p-3 rounded-lg flex flex-col gap-2">
              <label className="text-xs font-semibold text-[var(--primary)] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Describe your task in plain English
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. remind me to study React every weekday at 4pm"
                  value={naturalText}
                  onChange={(e) => setNaturalText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      handleParse()
                    }
                  }}
                  className="flex-1 px-3 py-2 text-sm rounded-md border border-[var(--primary)]/30 bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] transition-all placeholder:text-[var(--primary)]/40"
                />
                <button
                  type="button"
                  onClick={handleParse}
                  disabled={isParsing || !naturalText.trim()}
                  className="px-3 py-2 bg-[var(--primary)] text-[var(--primary-foreground)] rounded-md text-sm font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity"
                >
                  {isParsing ? "..." : "Auto-fill"}
                </button>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-[var(--border)] bg-[var(--muted)] px-3 py-2 text-sm text-[var(--foreground)]"
              >
                {formError}
              </div>
            )}
            <div>
            <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1">
              Habit Title
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Morning Meditation, Read 20 Pages"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] transition-all"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1 flex items-center gap-1">
                <Tag className="w-3.5 h-3.5" /> Category
              </label>
              <select
                value={formData.category}
                onChange={(e) =>
                  setFormData({ ...formData, category: e.target.value as Category })
                }
                className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              >
                <option value={Category.HEALTH}>Health</option>
                <option value={Category.WORK}>Work</option>
                <option value={Category.LEARNING}>Learning</option>
                <option value={Category.PERSONAL}>Personal</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1 flex items-center gap-1">
                <RefreshCw className="w-3.5 h-3.5" /> Frequency
              </label>
              <select
                value={formData.recurrence}
                onChange={(e) =>
                  setFormData({ ...formData, recurrence: e.target.value as Recurrence })
                }
                className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              >
                <option value={Recurrence.DAILY}>Daily</option>
                <option value={Recurrence.WEEKLY}>Weekly</option>
                <option value={Recurrence.MONTHLY}>Monthly</option>
                <option value={Recurrence.YEARLY}>Yearly</option>
              </select>
            </div>
          </div>

          {/* Optional Weekday Picker */}
          {(formData.recurrence === Recurrence.DAILY ||
            formData.recurrence === Recurrence.WEEKLY) && (
            <div>
              <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1.5">
                Repeat on specific days{" "}
                <span className="font-normal opacity-75">(optional)</span>
              </label>
              <div className="grid grid-cols-7 gap-1.5">
                {WEEKDAY_OPTIONS.map((day) => {
                  const selected = (formData.repeatDays ?? []).includes(day.value)
                  return (
                    <button
                      key={day.value}
                      type="button"
                      onClick={() => toggleWeekday(day.value)}
                      className={`py-1.5 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                        selected
                          ? "bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]"
                          : "bg-[var(--background)] text-[var(--foreground)] border-[var(--border)] hover:bg-[var(--muted)]"
                      }`}
                    >
                      {day.label}
                    </button>
                  )
                })}
              </div>
              <p className="text-[11px] text-[var(--muted-foreground)] mt-1">
                Leave unselected to repeat every day (Daily) or on the start date&apos;s weekday (Weekly).
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> Time
              </label>
              <input
                type="text"
                placeholder="e.g. 07:00 AM"
                value={formData.scheduledTime}
                onChange={(e) => setFormData({ ...formData, scheduledTime: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--muted-foreground)] mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> Start Date
              </label>
              <input
                type="date"
                required
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2 pb-2">
            <input
              type="checkbox"
              id="emailReminder"
              checked={formData.emailReminderEnabled}
              onChange={(e) => setFormData({ ...formData, emailReminderEnabled: e.target.checked })}
              className="w-4 h-4 rounded border-gray-300 text-[var(--primary)] focus:ring-[var(--primary)]"
            />
            <label htmlFor="emailReminder" className="text-sm font-medium text-[var(--foreground)]">
              Enable Email Reminders
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-md border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--muted)] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-medium rounded-md bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {isSubmitting ? "Saving..." : initialData ? "Update Habit" : "Create Habit"}
            </button>
          </div>
        </form>
        </div>
      </div>
    </div>
  )
}
