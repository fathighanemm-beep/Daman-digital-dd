import React, { useState, useMemo } from "react";
import { useLocation } from "wouter";
import {
  Search, LogOut, Users, Clock, Filter, CheckCircle2, AlertCircle,
  TrendingUp, Award, FileText, ChevronDown, ChevronUp, MessageSquare, GraduationCap, Plus, Trash2, Eye, EyeOff, Lightbulb, UserCheck, ShoppingBag, ToggleLeft, ToggleRight, BarChart2, KeyRound, X, Home,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useGetAdminOrganizations, Organization } from "@workspace/api-client-react";
import {
  apiFetch,
  clearTokens,
  getRefreshToken,
} from "@/lib/auth";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { GREEN, GOLD, LIGHT_GOLD, BG, TEXT, FONT, LOGO_SRC, ORG_TYPE_AR, authedFetch } from "@/lib/dashboard-shared";
import { ScoreBadge, SignedBadge, PendingBadge, StatusBadge } from "@/components/admin-badges";

export const TRACK_LABELS: Record<string, string> = {
  "ecommerce":       "أساسيات التجارة الإلكترونية",
  "cybersecurity":   "الأمن السيبراني وحماية البيانات",
  "consumer-rights": "حقوق المستهلك واللوائح التنظيمية",
};

export const TRACK_OPTIONS = [
  { value: "ecommerce",       label: "التجارة الإلكترونية" },
  { value: "cybersecurity",   label: "الأمن السيبراني" },
  { value: "consumer-rights", label: "حقوق المستهلك" },
];

export const LEVEL_OPTIONS = [
  "مستوى مبتدئ",
  "مستوى متوسط",
  "مستوى متقدم",
];

export interface Course {
  _id: string;
  Title: string;
  Description: string;
  Track: string;
  Level: string;
  Duration: string;
  IsPublished: boolean;
  Order: number;
}

export function CoursesTab() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    Title: "",
    Description: "",
    Track: "ecommerce",
    Level: "مستوى مبتدئ",
    Duration: "ساعتان",
  });

  const { data, isLoading } = useQuery<{ courses: Course[]; total: number }>({
    queryKey: ["admin-courses"],
    queryFn: () => authedFetch("/api/admin/courses"),
  });

  const createMut = useMutation({
    mutationFn: (body: typeof form) =>
      authedFetch("/api/admin/courses", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-courses"] });
      setShowForm(false);
      setForm({ Title: "", Description: "", Track: "ecommerce", Level: "مستوى مبتدئ", Duration: "ساعتان" });
      toast({ title: "تم إضافة الدورة بنجاح" });
    },
  });

  const patchMut = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<typeof form & { IsPublished: boolean }> }) =>
      authedFetch(`/api/admin/courses/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-courses"] });
      setEditingId(null);
      toast({ title: "تم تحديث الدورة" });
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) =>
      authedFetch(`/api/admin/courses/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-courses"] });
      toast({ title: "تم حذف الدورة" });
    },
  });

  const grouped = useMemo(() => {
    if (!data?.courses) return {};
    return data.courses.reduce<Record<string, Course[]>>((acc, c) => {
      if (!acc[c.Track]) acc[c.Track] = [];
      acc[c.Track].push(c);
      return acc;
    }, {});
  }, [data?.courses]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-extrabold" style={{ color: TEXT, fontFamily: FONT }}>
            إدارة المحتوى التعليمي
          </h2>
          <p className="text-xs mt-0.5" style={{ color: "#888", fontFamily: FONT }}>
            {data?.total ?? 0} دورة في {Object.keys(grouped).length} مسار
          </p>
        </div>
        <button
          onClick={() => { setShowForm(!showForm); setEditingId(null); }}
          className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all"
          style={{
            background: showForm ? "#F5F5F5" : GREEN,
            color: showForm ? "#666" : "#fff",
            border: "none",
            cursor: "pointer",
            fontFamily: FONT,
          }}
        >
          <Plus className="h-4 w-4" />
          {showForm ? "إلغاء" : "إضافة دورة"}
        </button>
      </div>

      {/* Add form */}
      {showForm && (
        <div
          className="rounded-2xl p-5 space-y-4"
          style={{ background: "#fff", border: `1.5px solid ${GREEN}30` }}
        >
          <h3 className="text-sm font-extrabold" style={{ color: TEXT, fontFamily: FONT }}>
            دورة جديدة
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1" style={{ color: "#555", fontFamily: FONT }}>
                عنوان الدورة
              </label>
              <input
                value={form.Title}
                onChange={e => setForm(p => ({ ...p, Title: e.target.value }))}
                className="w-full rounded-xl px-4 py-2 text-sm"
                style={{ border: "1.5px solid #E5E7EB", fontFamily: FONT, outline: "none", direction: "rtl" }}
                placeholder="عنوان الدورة"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1" style={{ color: "#555", fontFamily: FONT }}>
                المسار
              </label>
              <select
                value={form.Track}
                onChange={e => setForm(p => ({ ...p, Track: e.target.value }))}
                className="w-full rounded-xl px-4 py-2 text-sm"
                style={{ border: "1.5px solid #E5E7EB", fontFamily: FONT, outline: "none", direction: "rtl" }}
              >
                {TRACK_OPTIONS.map(t => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1" style={{ color: "#555", fontFamily: FONT }}>
                المستوى
              </label>
              <select
                value={form.Level}
                onChange={e => setForm(p => ({ ...p, Level: e.target.value }))}
                className="w-full rounded-xl px-4 py-2 text-sm"
                style={{ border: "1.5px solid #E5E7EB", fontFamily: FONT, outline: "none", direction: "rtl" }}
              >
                {LEVEL_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1" style={{ color: "#555", fontFamily: FONT }}>
                المدة
              </label>
              <input
                value={form.Duration}
                onChange={e => setForm(p => ({ ...p, Duration: e.target.value }))}
                className="w-full rounded-xl px-4 py-2 text-sm"
                style={{ border: "1.5px solid #E5E7EB", fontFamily: FONT, outline: "none", direction: "rtl" }}
                placeholder="مثال: ساعتان"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1" style={{ color: "#555", fontFamily: FONT }}>
              وصف الدورة
            </label>
            <textarea
              value={form.Description}
              onChange={e => setForm(p => ({ ...p, Description: e.target.value }))}
              rows={3}
              className="w-full rounded-xl px-4 py-3 text-sm resize-none"
              style={{ border: "1.5px solid #E5E7EB", fontFamily: FONT, outline: "none", direction: "rtl" }}
              placeholder="وصف مختصر للدورة"
            />
          </div>
          <div className="flex justify-end">
            <button
              onClick={() => createMut.mutate(form)}
              disabled={createMut.isPending || !form.Title.trim() || !form.Description.trim()}
              className="rounded-xl px-6 py-2.5 text-sm font-bold"
              style={{
                background: GREEN,
                color: "#fff",
                border: "none",
                cursor: createMut.isPending ? "not-allowed" : "pointer",
                opacity: createMut.isPending ? 0.7 : 1,
                fontFamily: FONT,
              }}
            >
              {createMut.isPending ? "جاري الحفظ…" : "حفظ الدورة"}
            </button>
          </div>
        </div>
      )}

      {/* Courses by track */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          {Object.entries(TRACK_LABELS).map(([track, label]) => {
            const courses = grouped[track] ?? [];
            return (
              <div key={track}>
                <div className="flex items-center gap-3 mb-3">
                  <div
                    className="rounded-xl px-3 py-1 text-xs font-bold"
                    style={{ background: "#E8F4F0", color: GREEN, fontFamily: FONT }}
                  >
                    {label}
                  </div>
                  <span className="text-xs" style={{ color: "#888", fontFamily: FONT }}>
                    {courses.length} دورة
                  </span>
                </div>
                <div className="space-y-3">
                  {courses.length === 0 && (
                    <p className="text-xs text-center py-6" style={{ color: "#BBB", fontFamily: FONT }}>
                      لا توجد دورات في هذا المسار
                    </p>
                  )}
                  {courses.map(course => (
                    <div
                      key={course._id}
                      className="rounded-2xl p-4"
                      style={{
                        background: "#fff",
                        border: "1px solid #E0EAE7",
                        opacity: course.IsPublished ? 1 : 0.65,
                      }}
                    >
                      {editingId === course._id ? (
                        <EditCourseInline
                          course={course}
                          onSave={(body) => patchMut.mutate({ id: course._id, body })}
                          onCancel={() => setEditingId(null)}
                          isPending={patchMut.isPending}
                        />
                      ) : (
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <span className="text-sm font-bold" style={{ color: TEXT, fontFamily: FONT }}>
                                {course.Title}
                              </span>
                              <span
                                className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                                style={{
                                  background: course.IsPublished ? "#E8F4F0" : "#F5F5F5",
                                  color: course.IsPublished ? GREEN : "#999",
                                  fontFamily: FONT,
                                }}
                              >
                                {course.IsPublished ? "منشور" : "مخفي"}
                              </span>
                              <span
                                className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                                style={{ background: "#FDF5E4", color: "#B8860B", fontFamily: FONT }}
                              >
                                {course.Level}
                              </span>
                              <span className="text-[10px]" style={{ color: "#999", fontFamily: FONT }}>
                                ⏱ {course.Duration}
                              </span>
                            </div>
                            <p className="text-xs line-clamp-2" style={{ color: "#666", fontFamily: FONT }}>
                              {course.Description}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <button
                              onClick={() =>
                                patchMut.mutate({ id: course._id, body: { IsPublished: !course.IsPublished } })
                              }
                              title={course.IsPublished ? "إخفاء" : "نشر"}
                              className="rounded-lg p-1.5 transition-colors"
                              style={{
                                background: "#F5F5F5",
                                border: "none",
                                cursor: "pointer",
                                color: course.IsPublished ? GOLD : "#999",
                              }}
                            >
                              {course.IsPublished ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                            </button>
                            <button
                              onClick={() => setEditingId(course._id)}
                              className="rounded-lg p-1.5 transition-colors"
                              style={{ background: "#F5F5F5", border: "none", cursor: "pointer", color: GREEN }}
                            >
                              <FileText className="h-3.5 w-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                if (confirm("هل أنت متأكد من حذف هذه الدورة؟"))
                                  deleteMut.mutate(course._id);
                              }}
                              className="rounded-lg p-1.5 transition-colors"
                              style={{ background: "#FDE8E8", border: "none", cursor: "pointer", color: "#B22222" }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function EditCourseInline({
  course,
  onSave,
  onCancel,
  isPending,
}: {
  course: Course;
  onSave: (body: Partial<Course>) => void;
  onCancel: () => void;
  isPending: boolean;
}) {
  const [title, setTitle] = useState(course.Title);
  const [desc,  setDesc]  = useState(course.Description);
  const [dur,   setDur]   = useState(course.Duration);
  const [level, setLevel] = useState(course.Level);
  const [track, setTrack] = useState(course.Track);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          className="rounded-xl px-3 py-2 text-sm"
          style={{ border: "1.5px solid #E5E7EB", fontFamily: FONT, outline: "none", direction: "rtl" }}
        />
        <select
          value={track}
          onChange={e => setTrack(e.target.value)}
          className="rounded-xl px-3 py-2 text-sm"
          style={{ border: "1.5px solid #E5E7EB", fontFamily: FONT, outline: "none", direction: "rtl" }}
        >
          {TRACK_OPTIONS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <select
          value={level}
          onChange={e => setLevel(e.target.value)}
          className="rounded-xl px-3 py-2 text-sm"
          style={{ border: "1.5px solid #E5E7EB", fontFamily: FONT, outline: "none", direction: "rtl" }}
        >
          {LEVEL_OPTIONS.map(l => <option key={l} value={l}>{l}</option>)}
        </select>
        <input
          value={dur}
          onChange={e => setDur(e.target.value)}
          className="rounded-xl px-3 py-2 text-sm"
          style={{ border: "1.5px solid #E5E7EB", fontFamily: FONT, outline: "none", direction: "rtl" }}
          placeholder="المدة"
        />
      </div>
      <textarea
        value={desc}
        onChange={e => setDesc(e.target.value)}
        rows={2}
        className="w-full rounded-xl px-3 py-2 text-sm resize-none"
        style={{ border: "1.5px solid #E5E7EB", fontFamily: FONT, outline: "none", direction: "rtl" }}
      />
      <div className="flex gap-2 justify-end">
        <button
          onClick={onCancel}
          className="rounded-xl px-4 py-1.5 text-xs font-bold"
          style={{ background: "#F5F5F5", border: "none", cursor: "pointer", color: "#666", fontFamily: FONT }}
        >
          إلغاء
        </button>
        <button
          onClick={() => onSave({ Title: title, Description: desc, Duration: dur, Level: level, Track: track })}
          disabled={isPending}
          className="rounded-xl px-4 py-1.5 text-xs font-bold"
          style={{
            background: GREEN,
            color: "#fff",
            border: "none",
            cursor: isPending ? "not-allowed" : "pointer",
            opacity: isPending ? 0.7 : 1,
            fontFamily: FONT,
          }}
        >
          {isPending ? "…" : "حفظ"}
        </button>
      </div>
    </div>
  );
}

// ── Main Dashboard ────────────────────────────────────────────────────────────
