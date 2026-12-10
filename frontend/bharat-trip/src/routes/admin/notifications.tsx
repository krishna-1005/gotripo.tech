import { AdminProtectedRoute } from "@/components/AdminProtectedRoute";
import { AdminShell } from "@/components/AdminShell";
import { useEffect, useState } from "react";
import api from "@/lib/api";
import { 
  Bell, 
  Send, 
  Mail, 
  Info, 
  AlertTriangle, 
  CheckCircle2, 
  Megaphone,
  Loader2,
  Globe,
  ExternalLink,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Plus,
  Sparkles,
  RefreshCw,
  MessageSquareHeart
} from "lucide-react";
import { toast } from "sonner";

export default function AdminNotificationsPage() {
  return (
    <AdminProtectedRoute>
      <AdminNotifications />
    </AdminProtectedRoute>
  );
}

function AdminNotifications() {
  const [loading, setLoading] = useState(false);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [automationStats, setAutomationStats] = useState<any>(null);
  const [runningTrigger, setRunningTrigger] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    type: "info",
    link: "",
    targetPage: "all",
    isActive: true,
    sendEmail: false
  });
  const [showForm, setShowForm] = useState(false);

  const fetchAnnouncements = async () => {
    try {
      const res = await api.get("/admin/announcements");
      setAnnouncements(res.data);
    } catch (err) {
      console.error("Fetch announcements error:", err);
    }
  };

  const fetchAutomationStats = async () => {
    try {
      const res = await api.get("/admin/email-automation/stats");
      setAutomationStats(res.data);
    } catch (err) {
      console.error("Fetch automation stats error:", err);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
    fetchAutomationStats();
  }, []);

  const triggerAutomation = async (type: "digest" | "new-plan" | "feedback" | "seasonal-plan", force = false) => {
    try {
      setRunningTrigger(type);
      const res = await api.post("/admin/email-automation/run", { type, force });
      const result = res.data?.result || {};
      const sent = result.sentCount ?? 0;
      if (type === "seasonal-plan") {
        const createdTitle = result.trip?.title;
        if (createdTitle && result.emailError) {
          toast.warning(`Published "${createdTitle}", but emails failed: ${result.emailError}`);
        } else {
          toast.success(
            createdTitle
              ? `Published seasonal plan "${createdTitle}" & emailed ${sent} subscriber(s)!`
              : `Seasonal check complete (${result.reason || "up to date"}).`
          );
        }
      } else if (result.skipped || result.skippedReason) {
        toast.warning(`Skipped (${type}): ${result.reason || result.skippedReason}`);
      } else if (sent === 0 && (result.lastError || result.failedCount > 0)) {
        toast.error(`0 emails sent (${type}): ${result.lastError || "SMTP delivery failed"}`);
      } else if (sent === 0 && result.checkedUsers === 0) {
        toast.warning(`0 eligible users matched for ${type}.`);
      } else {
        toast.success(`Automation completed (${type}): ${sent} email(s) sent.`);
      }
      fetchAutomationStats();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to run email automation");
    } finally {
      setRunningTrigger(null);
    }
  };

  const handleTestEmail = async () => {
    try {
      setRunningTrigger("test");
      const res = await api.post("/admin/test-email");
      toast.success(res.data?.message || "Test email sent! Check your inbox.");
      fetchAutomationStats();
    } catch (err: any) {
      const details = err?.response?.data?.details || err?.response?.data?.error || "Test email failed";
      toast.error(details);
    } finally {
      setRunningTrigger(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.content) {
      return toast.error("Please fill in all required fields");
    }

    setLoading(true);
    try {
      await api.post("/admin/announcements", formData);
      toast.success("Announcement created " + (formData.sendEmail ? "and emails sent!" : "successfully!"));
      setFormData({
        title: "",
        content: "",
        type: "info",
        link: "",
        targetPage: "all",
        isActive: true,
        sendEmail: false
      });
      setShowForm(false);
      fetchAnnouncements();
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Failed to create announcement");
    } finally {
      setLoading(false);
    }
  };

  const toggleStatus = async (id: string, currentStatus: boolean) => {
    try {
      await api.patch(`/admin/announcements/${id}`, { isActive: !currentStatus });
      toast.success("Status updated");
      fetchAnnouncements();
    } catch (err) {
      toast.error("Failed to update status");
    }
  };

  const deleteAnnouncement = async (id: string) => {
    if (!confirm("Are you sure?")) return;
    try {
      await api.delete(`/admin/announcements/${id}`);
      toast.success("Deleted successfully");
      fetchAnnouncements();
    } catch (err) {
      toast.error("Failed to delete");
    }
  };

  return (
    <AdminShell>
      <div className="space-y-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-display font-bold tracking-tight">Announcements & Banners</h1>
            <p className="text-muted-foreground mt-1">Manage global site banners and promotional content.</p>
          </div>
          <button 
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-xl font-bold shadow-lg hover:shadow-xl transition"
          >
            {showForm ? "Cancel" : <><Plus className="size-4" /> Create New</>}
          </button>
        </div>

        {/* Email Automation Overview & Controls */}
        <div className="rounded-3xl border border-border bg-card p-6 shadow-sm space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Sparkles className="size-4 text-primary" />
                <h2 className="text-lg font-display font-bold">Automated Email Engine</h2>
                <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                  automationStats?.schedulerActive
                    ? "bg-emerald-500/10 text-emerald-500"
                    : "bg-amber-500/10 text-amber-500"
                }`}>
                  {automationStats?.schedulerActive ? "Scheduler Active" : "Loading"}
                </span>
                {automationStats && (
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                    automationStats.emailConfigured && !automationStats.lastEmailError
                      ? "bg-emerald-500/10 text-emerald-500"
                      : "bg-red-500/10 text-red-500"
                  }`}>
                    {!automationStats.emailConfigured
                      ? "Missing Email Credentials"
                      : automationStats.lastEmailError
                        ? "Mail Transport Error"
                        : `${automationStats.emailProvider || "SMTP"} Ready`}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Automatically sends login security alerts &amp; feedback prompts on sign-in, plus regular new-plan &amp; update digests every {automationStats?.digestIntervalDays ?? 3} days.
              </p>
              {automationStats?.lastEmailError && (
                <p className="text-xs text-red-500 font-medium mt-1">
                  Last Error: {automationStats.lastEmailError}
                  {/timeout|ETIMEDOUT/i.test(automationStats.lastEmailError) &&
                    " — Render Free Tier blocks SMTP ports (465/587). Add BREVO_API_KEY or RESEND_API_KEY in Render Environment Variables to send over HTTPS."}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={runningTrigger !== null}
                onClick={() => triggerAutomation("digest", true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 disabled:opacity-50 transition"
              >
                {runningTrigger === "digest" ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
                Send Updates &amp; Plans Digest
              </button>
              <button
                type="button"
                disabled={runningTrigger !== null}
                onClick={() => triggerAutomation("new-plan")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-secondary border border-border text-xs font-bold hover:bg-secondary/80 disabled:opacity-50 transition"
              >
                {runningTrigger === "new-plan" ? <Loader2 className="size-3.5 animate-spin" /> : <Mail className="size-3.5" />}
                Notify Latest Plan
              </button>
              <button
                type="button"
                disabled={runningTrigger !== null}
                onClick={() => triggerAutomation("seasonal-plan")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:opacity-90 disabled:opacity-50 transition"
              >
                {runningTrigger === "seasonal-plan" ? <Loader2 className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
                Auto-Generate Seasonal Plan
              </button>
              <button
                type="button"
                disabled={runningTrigger !== null}
                onClick={() => triggerAutomation("feedback")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-secondary border border-border text-xs font-bold hover:bg-secondary/80 disabled:opacity-50 transition"
              >
                {runningTrigger === "feedback" ? <Loader2 className="size-3.5 animate-spin" /> : <MessageSquareHeart className="size-3.5" />}
                Send Feedback Mail
              </button>
              <button
                type="button"
                disabled={runningTrigger !== null}
                onClick={handleTestEmail}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-secondary border border-border text-xs font-bold hover:bg-secondary/80 disabled:opacity-50 transition"
              >
                {runningTrigger === "test" ? <Loader2 className="size-3.5 animate-spin" /> : <Mail className="size-3.5" />}
                Test My Email
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            <div className="rounded-2xl bg-secondary/40 border border-border p-3.5">
              <div className="text-lg font-display font-bold">{automationStats?.subscribedUsers ?? "—"}</div>
              <div className="text-[11px] text-muted-foreground">Subscribed Users</div>
            </div>
            <div className="rounded-2xl bg-secondary/40 border border-border p-3.5">
              <div className="text-lg font-display font-bold">{automationStats?.loggedInUsers ?? "—"}</div>
              <div className="text-[11px] text-muted-foreground">Active Logged-In</div>
            </div>
            <div className="rounded-2xl bg-secondary/40 border border-border p-3.5">
              <div className="text-lg font-display font-bold capitalize">
                {automationStats?.autoGeneratedPlansCount ?? "—"} ({automationStats?.currentSeason ?? "season"})
              </div>
              <div className="text-[11px] text-muted-foreground">Auto Seasonal Plans</div>
            </div>
            <div className="rounded-2xl bg-secondary/40 border border-border p-3.5">
              <div className="text-lg font-display font-bold text-emerald-500">{automationStats?.newPlanEmailsSent ?? "—"}</div>
              <div className="text-[11px] text-muted-foreground">New Plan Mails Sent</div>
            </div>
            <div className="rounded-2xl bg-secondary/40 border border-border p-3.5">
              <div className="text-lg font-display font-bold">{automationStats?.loginEmailsSent ?? "—"}</div>
              <div className="text-[11px] text-muted-foreground">Login Alerts Sent</div>
            </div>
            <div className="rounded-2xl bg-secondary/40 border border-border p-3.5">
              <div className="text-lg font-display font-bold">{automationStats?.feedbackEmailsSent ?? "—"}</div>
              <div className="text-[11px] text-muted-foreground">Feedback Mails Sent</div>
            </div>
            <div className="rounded-2xl bg-secondary/40 border border-border p-3.5">
              <div className="text-lg font-display font-bold">{automationStats?.digestsSent ?? "—"}</div>
              <div className="text-[11px] text-muted-foreground">Regular Digests Sent</div>
            </div>
          </div>
        </div>

        {showForm && (
          <div className="grid md:grid-cols-3 gap-8 animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="md:col-span-2">
              <form onSubmit={handleSubmit} className="rounded-3xl border border-border bg-card p-8 shadow-sm space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold">Banner Title</label>
                  <input 
                    type="text" 
                    value={formData.title}
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    className="w-full bg-secondary border border-border rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                    placeholder="e.g. Monsoon Sale: Get 20% off on all plans!"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold">Banner Content</label>
                  <textarea 
                    value={formData.content}
                    onChange={(e) => setFormData({...formData, content: e.target.value})}
                    className="w-full bg-secondary border border-border rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary/20 outline-none min-h-[100px] resize-none"
                    placeholder="Short and catchy description..."
                  />
                </div>

                <div className="grid md:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-bold">Type</label>
                    <select 
                      value={formData.type}
                      onChange={(e) => setFormData({...formData, type: e.target.value})}
                      className="w-full bg-secondary border border-border rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                    >
                      <option value="info">Info (Blue)</option>
                      <option value="success">Success (Green)</option>
                      <option value="warning">Warning (Orange)</option>
                      <option value="promotion">Promotion (Purple)</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold">Target Page</label>
                    <select 
                      value={formData.targetPage}
                      onChange={(e) => setFormData({...formData, targetPage: e.target.value})}
                      className="w-full bg-secondary border border-border rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                    >
                      <option value="all">All Pages</option>
                      <option value="home">Homepage</option>
                      <option value="explore">Explore</option>
                      <option value="planner">Planner</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-bold">Link (Optional)</label>
                    <input 
                      type="text" 
                      value={formData.link}
                      onChange={(e) => setFormData({...formData, link: e.target.value})}
                      className="w-full bg-secondary border border-border rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-primary/20 outline-none"
                      placeholder="/explore"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-3 p-4 rounded-2xl bg-primary/5 border border-primary/10">
                  <input 
                    type="checkbox"
                    id="sendEmail"
                    checked={formData.sendEmail}
                    onChange={(e) => setFormData({...formData, sendEmail: e.target.checked})}
                    className="size-5 rounded-lg accent-primary"
                  />
                  <label htmlFor="sendEmail" className="flex items-center gap-2 text-sm font-bold cursor-pointer">
                    <Mail className="size-4 text-primary" /> Send Email Notification to all users
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-xl bg-primary text-primary-foreground font-bold shadow-lg hover:shadow-xl transition flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {loading ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />}
                  Publish Announcement
                </button>
              </form>
            </div>

            <div className="space-y-6">
              <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
                <h3 className="font-display font-bold text-lg mb-4 flex items-center gap-2">
                  <Info className="size-5 text-primary" /> Live Preview
                </h3>
                <div className={`p-4 rounded-2xl border space-y-2 ${
                  formData.type === 'promotion' ? "bg-purple-500/10 border-purple-500/20" :
                  formData.type === 'warning' ? "bg-orange-500/10 border-orange-500/20" :
                  formData.type === 'success' ? "bg-emerald-500/10 border-emerald-500/20" :
                  "bg-blue-500/10 border-blue-500/20"
                }`}>
                  <div className="flex items-center gap-2">
                    <NotificationIcon type={formData.type} />
                    <span className="font-bold text-sm">{formData.title || "Announcement Title"}</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {formData.content || "Your message will appear here..."}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="rounded-3xl border border-border bg-card overflow-hidden shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-secondary/50 text-muted-foreground font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-6 py-4">Announcement</th>
                <th className="px-6 py-4">Target</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {announcements.map((ann) => (
                <tr key={ann._id} className="hover:bg-secondary/20 transition">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className={`size-10 rounded-xl grid place-items-center ${
                        ann.type === 'promotion' ? "bg-purple-500/10 text-purple-500" :
                        ann.type === 'warning' ? "bg-orange-500/10 text-orange-500" :
                        ann.type === 'success' ? "bg-emerald-500/10 text-emerald-500" :
                        "bg-blue-500/10 text-blue-500"
                      }`}>
                        <NotificationIcon type={ann.type} />
                      </div>
                      <div>
                        <div className="font-bold">{ann.title}</div>
                        <div className="text-[10px] text-muted-foreground line-clamp-1 max-w-[300px]">{ann.content}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 capitalize">
                    <span className="text-xs font-medium">{ann.targetPage}</span>
                  </td>
                  <td className="px-6 py-4">
                    <button 
                      onClick={() => toggleStatus(ann._id, ann.isActive)}
                      className={`flex items-center gap-2 text-xs font-bold ${ann.isActive ? "text-emerald-500" : "text-muted-foreground"}`}
                    >
                      {ann.isActive ? <ToggleRight className="size-5" /> : <ToggleLeft className="size-5" />}
                      {ann.isActive ? "Active" : "Paused"}
                    </button>
                  </td>
                  <td className="px-6 py-4 text-xs text-muted-foreground">
                    {new Date(ann.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => deleteAnnouncement(ann._id)}
                      className="p-2 rounded-lg hover:bg-destructive/10 hover:text-destructive text-muted-foreground transition"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {announcements.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground italic">
                    No announcements created yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}

function NotificationIcon({ type }: { type: string }) {
  switch (type) {
    case "success": return <CheckCircle2 className="size-4" />;
    case "warning": return <AlertTriangle className="size-4" />;
    case "promotion": return <Megaphone className="size-4" />;
    default: return <Info className="size-4" />;
  }
}
