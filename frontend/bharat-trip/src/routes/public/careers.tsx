import { AppShell } from "@/components/AppShell";
import { MarketingNav } from "@/components/MarketingNav";
import { useAuth } from "@/components/AuthProvider";
import { Footer } from "@/components/Footer";
import {
  Briefcase,
  MapPin,
  Clock,
  ArrowRight,
  CheckCircle2,
  Send,
  X,
  Search,
  Upload,
  FileText,
  Sparkles,
  Globe2,
  GraduationCap,
  Zap,
  HeartHandshake,
  Laptop,
  Compass,
  Link2,
  Linkedin,
  Building2,
  Layers,
  Award,
  Loader2,
  Trash2,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import api from "@/lib/api";

type ExperienceLevel = "Internship" | "Junior" | "Mid-Level";
type Department = "Engineering" | "Design" | "Marketing" | "Support";

interface JobOpening {
  id: string;
  reqCode: string;
  title: string;
  dept: Department;
  level: ExperienceLevel;
  experience: string;
  location: string;
  time: string;
  compensation: string;
  summary: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  niceToHave: string[];
  skills: string[];
  perks: string[];
}

const JOBS: JobOpening[] = [
  {
    id: "jr-fs-eng",
    reqCode: "GT-ENG-101",
    title: "Junior Full Stack Developer",
    dept: "Engineering",
    level: "Junior",
    experience: "0–2 years",
    location: "Remote / Bengaluru",
    time: "Full-time",
    compensation: "Not Disclosed",
    summary:
      "Build responsive itinerary views, collaborative trip boards, and fast REST APIs with our product engineering team.",
    description:
      "As a Junior Full Stack Developer at GoTripo, you will work directly with our core product and engineering team to ship user-facing travel planning features across React, TypeScript, Node.js, and MongoDB. This role is designed for ambitious early-career builders who love shipping clean UI and learning modern AI-backed systems.",
    responsibilities: [
      "Build and polish interactive React + TypeScript components for trip planners, maps, and expense splitters.",
      "Develop and maintain Node.js / Express REST endpoints and MongoDB schemas with proper validation.",
      "Collaborate with designers and engineers through daily standups, pair programming, and code reviews.",
      "Write unit and integration checks and debug production issues with structured logging.",
      "Contribute ideas to improve page speed, mobile responsiveness, and user onboarding.",
    ],
    requirements: [
      "0–2 years of experience (or strong full-stack personal/internship projects) with React, TypeScript, and JavaScript.",
      "Working knowledge of Node.js, Express, and REST APIs.",
      "Familiarity with MongoDB or PostgreSQL, Git workflows, and Tailwind CSS.",
      "Strong fundamentals in HTML, CSS, responsive layouts, and browser debugging.",
      "Curiosity, clear written communication, and eagerness to learn from code reviews.",
    ],
    niceToHave: [
      "Experience with Leaflet/Mapbox maps, Socket.IO, or Next.js/Vite.",
      "Hands-on experimentation with OpenAI / Gemini APIs or prompt workflows.",
      "Open-source contributions or deployed side projects.",
    ],
    skills: ["React", "TypeScript", "Node.js", "Tailwind CSS", "MongoDB", "REST APIs"],
    perks: [
      "1-on-1 mentorship from product & engineering leads",
      "Annual travel exploration stipend",
      "Learning & AI tools budget",
    ],
  },
  {
    id: "jr-ui-des",
    reqCode: "GT-DES-102",
    title: "Junior UI/UX & Product Designer",
    dept: "Design",
    level: "Junior",
    experience: "0–2 years",
    location: "Remote",
    time: "Full-time",
    compensation: "Not Disclosed",
    summary:
      "Craft intuitive travel flows, component libraries, and delightful mobile-first experiences for Indian & global travelers.",
    description:
      "We are looking for a Junior UI/UX & Product Designer to help craft clear, inspiring, and friction-free travel planning interfaces. You'll partner with our AI Product Designer and frontend engineers to turn complex itineraries, budgets, and group polls into effortless visual experiences.",
    responsibilities: [
      "Create wireframes, user flows, and high-fidelity UI screens in Figma for web and mobile web.",
      "Maintain and expand GoTripo's dark & light design system tokens, icons, and reusable components.",
      "Conduct quick usability tests with travelers and synthesize insights into actionable improvements.",
      "Work closely with frontend developers during handoff and QA to ensure pixel-level craft.",
    ],
    requirements: [
      "0–2 years of UI/UX design experience or a strong portfolio of web/mobile product case studies.",
      "Fluency in Figma (Auto Layout, components, variables, and interactive prototyping).",
      "Solid grasp of typography, spacing, color contrast, and responsive grid systems.",
      "Ability to explain your design decisions clearly and iterate quickly on feedback.",
    ],
    niceToHave: [
      "Experience designing AI chat interfaces, maps, or consumer travel/fintech apps.",
      "Basic understanding of HTML/CSS or Tailwind CSS.",
      "Motion/micro-interaction skills (Framer Motion or Lottie).",
    ],
    skills: ["Figma", "Design Systems", "Prototyping", "User Research", "Mobile-First UI"],
    perks: [
      "Direct mentorship from product design leadership",
      "Flexible remote hours",
      "Figma & AI design tool subscriptions covered",
    ],
  },
  {
    id: "fe-intern",
    reqCode: "GT-ENG-103",
    title: "Frontend Engineering Intern",
    dept: "Engineering",
    level: "Internship",
    experience: "Students / 0–1 yr",
    location: "Remote",
    time: "Internship (6 months)",
    compensation: "Not Disclosed",
    summary:
      "Ship real production UI features in React & Tailwind with a high-velocity startup team (PPO opportunity available).",
    description:
      "Join GoTripo's engineering team for a hands-on 6-month Frontend Engineering Internship. You won't be stuck on dummy tasks—you'll ship real components, animations, and interactive travel guides used by live travelers, with a direct path to a full-time Junior Developer offer.",
    responsibilities: [
      "Implement responsive UI pages and reusable React components from Figma specs.",
      "Fix UI bugs, improve accessibility, and optimize Lighthouse performance scores.",
      "Integrate frontend views with backend REST APIs and handle loading/error states cleanly.",
      "Participate in weekly product demos and engineering reviews.",
    ],
    requirements: [
      "Currently pursuing or recently graduated in CS/IT or equivalent self-taught portfolio.",
      "Strong grasp of JavaScript (ES6+), React hooks, and CSS / Tailwind CSS.",
      "At least 2 live deployed frontend projects (GitHub + live demo link).",
      "Available for 6 months (25–40 hrs/week) with strong ownership.",
    ],
    niceToHave: [
      "Familiarity with TypeScript and Vite.",
      "Experience with Framer Motion or charting libraries.",
    ],
    skills: ["React", "JavaScript", "TypeScript", "Tailwind CSS", "Git"],
    perks: [
      "Pre-Placement Offer (PPO) pathway to Junior Full Stack Developer",
      "Completion certificate & detailed mentorship",
      "Remote-friendly schedule around exams",
    ],
  },
  {
    id: "jr-growth-assoc",
    reqCode: "GT-MKT-104",
    title: "Junior Growth & Travel Content Associate",
    dept: "Marketing",
    level: "Junior",
    experience: "0–2 years",
    location: "Remote / Mumbai",
    time: "Full-time",
    compensation: "Not Disclosed",
    summary:
      "Create viral travel reels, destination guides, and community campaigns that help young travelers discover GoTripo.",
    description:
      "As a Junior Growth & Travel Content Associate, you'll be at the intersection of storytelling, social media, and community growth. From researching hidden Indian weekend getaways to scripting short-form video hooks and launching campus creator collaborations, you'll help grow GoTripo's organic community.",
    responsibilities: [
      "Research and publish curated city guides, weekend trip itineraries, and SEO blog articles.",
      "Plan, script, and schedule Instagram Reels, YouTube Shorts, and X/LinkedIn content.",
      "Engage with travel creators, college travel clubs, and GoTripo community members.",
      "Track content engagement metrics and run rapid A/B experiments on hooks and formats.",
    ],
    requirements: [
      "0–2 years of experience in content creation, social media marketing, or growth internships.",
      "Sharp, concise copywriting skills and an eye for visual storytelling.",
      "Deep familiarity with Instagram Reels, YouTube Shorts, and SEO basics.",
      "Genuine passion for Indian & international travel.",
    ],
    niceToHave: [
      "Hands-on editing skills in CapCut, Premiere Pro, or Canva.",
      "Experience growing a personal blog, newsletter, or creator page.",
    ],
    skills: ["Content Writing", "Reels & Shorts", "SEO", "Community Growth", "Analytics"],
    perks: [
      "Sponsored creator/research travel opportunities",
      "Work directly with founders on growth experiments",
      "Remote-first culture",
    ],
  },
  {
    id: "social-content-handler",
    reqCode: "GT-MKT-105",
    title: "Social Media & Content Handler",
    dept: "Marketing",
    level: "Junior",
    experience: "0–2 years",
    location: "Remote / Mumbai",
    time: "Full-time",
    compensation: "Not Disclosed",
    summary:
      "Own GoTripo's daily Instagram, YouTube Shorts, X, and LinkedIn content handles—from trend spotting to publishing and community engagement.",
    description:
      "We're looking for an energetic Social Media & Content Handler to run GoTripo's day-to-day social channels and content calendar. You'll turn real trip itineraries, hidden Indian destinations, and AI travel hacks into scroll-stopping posts, carousels, and short-form clips while keeping our community buzzing.",
    responsibilities: [
      "Manage daily publishing, captions, hashtags, and scheduling across Instagram, YouTube Shorts, X, and LinkedIn.",
      "Spot travel & pop-culture trends early and turn them into relatable GoTripo content within hours.",
      "Reply to comments, DMs, and creator tags to build an active, friendly travel community.",
      "Maintain our monthly content calendar and report weekly reach, saves, shares, and follower growth.",
    ],
    requirements: [
      "0–2 years of experience managing brand, college club, or creator social media handles.",
      "Strong command over Instagram carousels, Reels trends, hooks, and punchy copywriting.",
      "Familiarity with Canva, CapCut/VN, Notion, and social scheduling/analytics tools.",
      "Consistent creative instincts and excitement about travel culture in India.",
    ],
    niceToHave: [
      "Experience running meme pages, travel blogs, or campus ambassador communities.",
      "Basic photography or mobile video shooting skills.",
    ],
    skills: ["Instagram & Reels", "Content Calendar", "Copywriting", "Canva", "Community Management"],
    perks: [
      "Creative freedom to shape GoTripo's social voice",
      "Travel & creator meetup allowances",
      "Flexible remote hours",
    ],
  },
  {
    id: "video-reels-creator",
    reqCode: "GT-MKT-106",
    title: "Travel Video Editor & Reels Creator",
    dept: "Marketing",
    level: "Junior",
    experience: "0–2 years",
    location: "Remote",
    time: "Full-time / Contract",
    compensation: "Not Disclosed",
    summary:
      "Edit high-retention travel reels, AI trip-planner demos, and destination storytelling clips with clean pacing and motion graphics.",
    description:
      "As a Travel Video Editor & Reels Creator, you'll bring GoTripo's destinations and product features to life through crisp short-form video. Working closely with our content handlers, you'll transform raw travel footage, screen recordings, and scripts into engaging 30–60 second stories.",
    responsibilities: [
      "Edit vertical short-form videos (Reels & Shorts) with strong visual hooks, captions, sound design, and pacing.",
      "Create crisp product demo clips showing GoTripo's AI itinerary builder, maps, and group split features.",
      "Design eye-catching cover thumbnails and motion-text templates for consistent brand identity.",
      "Iterate quickly based on retention graphs and hook drop-off metrics.",
    ],
    requirements: [
      "0–2 years of video editing experience with a portfolio/reel of short-form edits.",
      "Proficiency in Premiere Pro, After Effects, DaVinci Resolve, or CapCut.",
      "Good ear for music syncing, pacing, and clean kinetic typography.",
    ],
    niceToHave: [
      "Experience editing travel vlogs, SaaS product teasers, or UGC creator ads.",
      "Familiarity with Figma or AI video/audio tools.",
    ],
    skills: ["Reels Editing", "Premiere Pro", "Motion Graphics", "Sound Design", "Storytelling"],
    perks: [
      "100% remote async workflow",
      "Editing & stock media subscriptions covered",
      "Direct credit & portfolio showcase on GoTripo channels",
    ],
  },
  {
    id: "ai-des",
    reqCode: "GT-DES-202",
    title: "AI Product Designer",
    dept: "Design",
    level: "Mid-Level",
    experience: "3–5 years",
    location: "Remote",
    time: "Full-time",
    compensation: "Not Disclosed",
    summary:
      "Define next-generation human-AI travel planning interactions, conversational UIs, and multi-day itinerary canvases.",
    description:
      "Join us as an AI Product Designer to pioneer how travelers collaborate with intelligent agents. You'll own end-to-end product design—from conversational dream-weaving flows to collaborative group trip rooms—and mentor junior designers.",
    responsibilities: [
      "Design intuitive, trustworthy interfaces for GoTripo's AI-powered trip planner and assistant.",
      "Build interactive prototypes to validate novel human-AI interaction patterns.",
      "Own and evolve our multi-theme design system and accessibility standards.",
      "Partner directly with engineering and product leadership on roadmap priorities.",
    ],
    requirements: [
      "3–5 years of product design experience in consumer or SaaS product-led companies.",
      "Portfolio showcasing complex data-rich or AI-assisted user flows.",
      "Mastery of Figma, systems thinking, and qualitative user research.",
      "Strong visual craft and ability to ship pragmatically in fast cycles.",
    ],
    niceToHave: [
      "Experience designing maps, collaborative canvases, or consumer travel products.",
      "Comfort prototyping directly in React / Tailwind.",
    ],
    skills: ["Product Design", "AI UX", "Figma", "Interaction Design", "Design Systems"],
    perks: [
      "Annual travel exploration budget",
      "Flexible async remote culture",
      "AI design tools & learning allowance",
    ],
  },
  {
    id: "cont-strat",
    reqCode: "GT-MKT-203",
    title: "Travel Content Strategist",
    dept: "Marketing",
    level: "Mid-Level",
    experience: "2–4 years",
    location: "Remote / Mumbai",
    time: "Contract / Full-time",
    compensation: "Not Disclosed",
    summary:
      "Lead editorial voice, destination partnerships, and multi-channel storytelling across India and beyond.",
    description:
      "Help shape the editorial voice of GoTripo and build high-trust destination content that inspires millions of trips. You'll oversee editorial calendars, SEO pillars, creator partnerships, and seasonal travel campaigns.",
    responsibilities: [
      "Own GoTripo's multi-channel editorial and SEO content roadmap.",
      "Produce flagship destination playbooks, newsletters, and launch campaigns.",
      "Collaborate with travel creators, boutique stays, and tourism partners.",
      "Measure organic acquisition, retention, and conversion across content funnels.",
    ],
    requirements: [
      "2–4 years of experience in content strategy, editorial leadership, or travel journalism.",
      "Exceptional storytelling, editing, and conversion copywriting skills.",
      "Demonstrated track record growing organic traffic via SEO and social distribution.",
    ],
    niceToHave: [
      "Established network of Indian travel creators and photographers.",
      "Experience with B2C consumer app launches.",
    ],
    skills: ["Content Strategy", "SEO", "Editorial", "Partnerships", "Brand Voice"],
    perks: [
      "Flexible remote or hybrid Mumbai setup",
      "Travel & field research reimbursements",
    ],
  },
  {
    id: "comm-support-assoc",
    reqCode: "GT-SUP-107",
    title: "Community & Customer Support Associate",
    dept: "Support",
    level: "Junior",
    experience: "0–2 years",
    location: "Remote / Bengaluru",
    time: "Full-time",
    compensation: "Not Disclosed",
    summary:
      "Be the friendly voice helping travelers plan smoother trips, manage community groups, and turn user feedback into product fixes.",
    description:
      "As a Community & Customer Support Associate, you'll support GoTripo travelers across email, chat, and community channels while helping shape onboarding guides and FAQs. It's an ideal early-career operations & product-facing role.",
    responsibilities: [
      "Respond warmly and quickly to traveler queries around trip planning, group collaboration, and Yatra kits.",
      "Moderate and engage with GoTripo's traveler community groups and gather feature requests.",
      "Maintain crisp help-center articles, onboarding tips, and bug reports for the engineering team.",
      "Track common user friction points and suggest practical UX improvements.",
    ],
    requirements: [
      "0–2 years of experience in customer support, community management, or travel operations.",
      "Clear, empathetic written communication in English (Hindi or other regional languages is a plus).",
      "Organized mindset with attention to detail and follow-through.",
    ],
    niceToHave: [
      "Familiarity with helpdesk tools, Notion, or travel-tech platforms.",
      "Experience hosting student or travel communities.",
    ],
    skills: ["Traveler Support", "Community Ops", "Documentation", "User Feedback", "Communication"],
    perks: [
      "Remote-first with Bengaluru hub access",
      "Direct cross-functional exposure to product & engineering",
      "Annual travel exploration perks",
    ],
  },
];

const CULTURE_PILLARS = [
  {
    icon: Laptop,
    title: "Remote-First & Async",
    description: "Work from anywhere in India with deep-focus blocks and collaborative hubs in Bengaluru & Mumbai.",
  },
  {
    icon: Compass,
    title: "Annual Travel Stipend",
    description: "Explore new destinations every year using GoTripo—your trips directly help improve the product.",
  },
  {
    icon: GraduationCap,
    title: "Junior-Friendly Mentorship",
    description: "Structured onboarding, weekly 1:1s, and pairing with senior engineers & designers so you grow fast.",
  },
  {
    icon: Zap,
    title: "AI-Native Tooling",
    description: "Full access to modern AI coding, design, and research tools plus an annual learning & conference budget.",
  },
];

const HIRING_STEPS = [
  {
    step: "01",
    title: "Application & Resume Review",
    time: "2–4 days",
    description: "Our hiring team personally reviews your resume, projects, or portfolio—no automated keyword black boxes.",
  },
  {
    step: "02",
    title: "Intro & Curiosity Chat",
    time: "25 mins",
    description: "A relaxed call to learn about your journey, interests, and answer your questions about GoTripo.",
  },
  {
    step: "03",
    title: "Practical Craft Session",
    time: "60 mins",
    description: "Real-world problem solving, code walkthrough, or portfolio deep-dive tailored to your level.",
  },
  {
    step: "04",
    title: "Founder Meet & Offer",
    time: "30 mins",
    description: "Align on mission, growth path, and receive a transparent compensation & mentorship offer.",
  },
];

const LEVEL_STYLES: Record<ExperienceLevel, string> = {
  Internship: "bg-sky-500/10 text-sky-400 border-sky-500/20",
  Junior: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  "Mid-Level": "bg-amber-500/10 text-amber-400 border-amber-500/20",
};

const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024;
const ACCEPTED_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

interface ResumeFilePayload {
  name: string;
  mimeType: string;
  size: number;
  data: string;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function ResumeUploadField({
  resumeFile,
  onFileChange,
  resumeUrl,
  onUrlChange,
}: {
  resumeFile: ResumeFilePayload | null;
  onFileChange: (file: ResumeFilePayload | null) => void;
  resumeUrl: string;
  onUrlChange: (url: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const processFile = (file: File) => {
    const ext = file.name.split(".").pop()?.toLowerCase();
    const isValidExt = ext === "pdf" || ext === "doc" || ext === "docx";
    if (!ACCEPTED_TYPES.includes(file.type) && !isValidExt) {
      toast.error("Please upload a PDF, DOC, or DOCX resume.");
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      toast.error("Resume file must be under 4 MB.");
      return;
    }
    const inferredMime =
      file.type ||
      (ext === "pdf"
        ? "application/pdf"
        : ext === "docx"
          ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          : "application/msword");

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result) {
        toast.error("Could not read file. Please try again.");
        return;
      }
      onFileChange({
        name: file.name,
        mimeType: inferredMime,
        size: file.size,
        data: result,
      });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Resume / CV <span className="text-accent">*</span>
        </label>
        <span className="text-[11px] text-muted-foreground">PDF, DOC, DOCX • Max 4 MB</span>
      </div>

      {!resumeFile ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) processFile(dropped);
          }}
          onClick={() => inputRef.current?.click()}
          className={`cursor-pointer rounded-2xl border-2 border-dashed p-5 text-center transition-all ${
            isDragging
              ? "border-accent bg-accent/10"
              : "border-border bg-background/60 hover:border-accent/60 hover:bg-secondary/30"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="hidden"
            onChange={(e) => {
              const selected = e.target.files?.[0];
              if (selected) processFile(selected);
              e.target.value = "";
            }}
          />
          <div className="mx-auto mb-2.5 size-10 rounded-xl bg-accent/10 text-accent flex items-center justify-center">
            <Upload className="size-5" />
          </div>
          <p className="text-sm font-semibold text-foreground">
            Click to upload or drag & drop your resume
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Or share a Google Drive / Notion link below
          </p>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-accent/30 bg-accent/5 px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-9 rounded-xl bg-accent/15 text-accent flex items-center justify-center shrink-0">
              <FileText className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{resumeFile.name}</p>
              <p className="text-[11px] text-muted-foreground">{formatBytes(resumeFile.size)} • Ready to submit</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onFileChange(null)}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition"
            title="Remove file"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      )}

      <div className="relative">
        <Link2 className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <input
          type="url"
          placeholder={
            resumeFile
              ? "Optional: Google Drive / Resume URL"
              : "Or paste Resume / Google Drive link (https://...)"
          }
          className="w-full h-11 rounded-xl bg-background border border-border pl-10 pr-4 text-sm focus:border-accent focus:ring-1 focus:ring-accent outline-none transition"
          value={resumeUrl}
          onChange={(e) => onUrlChange(e.target.value)}
        />
      </div>
    </div>
  );
}

function ApplicationForm({
  jobTitle,
  jobId,
  department,
  level,
  defaultOpenExperience,
  onSuccess,
}: {
  jobTitle: string;
  jobId: string;
  department?: string;
  level?: string;
  defaultOpenExperience?: string;
  onSuccess?: () => void;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [resumeFile, setResumeFile] = useState<ResumeFilePayload | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    experience: defaultOpenExperience || "0–1 years (Fresher / Intern)",
    noticePeriod: "Immediate / 15 days",
    linkedinUrl: "",
    portfolioUrl: "",
    resume: "",
    note: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resumeFile && !formData.resume.trim()) {
      toast.error("Please upload your resume (PDF/DOC/DOCX) or provide a resume link.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.post("/public/careers/apply", {
        ...formData,
        resumeFile: resumeFile
          ? {
              name: resumeFile.name,
              mimeType: resumeFile.mimeType,
              data: resumeFile.data,
            }
          : undefined,
        jobId,
        jobTitle,
        department,
        level,
      });

      const appId = res.data?.application?._id?.slice(-6)?.toUpperCase() || "RECEIVED";
      setSubmittedRef(appId);
      toast.success("Application submitted! Our hiring team has received your resume.");
      if (onSuccess) onSuccess();
    } catch (err: any) {
      const msg = err?.response?.data?.error || "Failed to submit application. Please try again.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRef) {
    return (
      <div className="rounded-2xl border border-accent/30 bg-accent/5 p-8 text-center space-y-4">
        <div className="mx-auto size-14 rounded-2xl bg-accent/15 text-accent flex items-center justify-center">
          <CheckCircle2 className="size-8" />
        </div>
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/10 text-accent text-xs font-bold uppercase tracking-wider">
            Ref #{submittedRef}
          </div>
          <h4 className="text-2xl font-display font-bold text-foreground">Application Received!</h4>
          <p className="text-sm text-muted-foreground max-w-sm mx-auto leading-relaxed">
            Thanks for applying for <span className="text-foreground font-semibold">{jobTitle}</span>. Our
            hiring team reviews every application within 3–5 business days.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSubmittedRef(null);
            setResumeFile(null);
            setFormData({
              name: "",
              email: "",
              phone: "",
              location: "",
              experience: defaultOpenExperience || "0–1 years (Fresher / Intern)",
              noticePeriod: "Immediate / 15 days",
              linkedinUrl: "",
              portfolioUrl: "",
              resume: "",
              note: "",
            });
          }}
          className="text-xs font-semibold text-accent hover:underline"
        >
          Submit another application
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Full Name <span className="text-accent">*</span>
          </label>
          <input
            required
            type="text"
            placeholder="Aarav Sharma"
            className="w-full h-11 rounded-xl bg-background border border-border px-3.5 text-sm focus:border-accent focus:ring-1 focus:ring-accent outline-none transition"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Email Address <span className="text-accent">*</span>
          </label>
          <input
            required
            type="email"
            placeholder="aarav@email.com"
            className="w-full h-11 rounded-xl bg-background border border-border px-3.5 text-sm focus:border-accent focus:ring-1 focus:ring-accent outline-none transition"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Phone Number
          </label>
          <input
            type="tel"
            placeholder="+91 98765 43210"
            className="w-full h-11 rounded-xl bg-background border border-border px-3.5 text-sm focus:border-accent focus:ring-1 focus:ring-accent outline-none transition"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Current City
          </label>
          <input
            type="text"
            placeholder="Bengaluru / Pune / Remote"
            className="w-full h-11 rounded-xl bg-background border border-border px-3.5 text-sm focus:border-accent focus:ring-1 focus:ring-accent outline-none transition"
            value={formData.location}
            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
          />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Experience Level
          </label>
          <select
            className="w-full h-11 rounded-xl bg-background border border-border px-3 text-sm focus:border-accent focus:ring-1 focus:ring-accent outline-none transition"
            value={formData.experience}
            onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
          >
            <option value="Student / Fresher (0 yrs)">Student / Fresher (0 yrs)</option>
            <option value="0–1 years (Fresher / Intern)">0–1 years (Junior / Intern)</option>
            <option value="1–2 years (Junior)">1–2 years (Junior)</option>
            <option value="2–4 years (Mid-Level)">2–4 years (Mid-Level)</option>
            <option value="4+ years (Experienced)">4+ years (Experienced)</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Availability / Notice
          </label>
          <select
            className="w-full h-11 rounded-xl bg-background border border-border px-3 text-sm focus:border-accent focus:ring-1 focus:ring-accent outline-none transition"
            value={formData.noticePeriod}
            onChange={(e) => setFormData({ ...formData, noticePeriod: e.target.value })}
          >
            <option value="Immediate / 15 days">Immediate / 15 days</option>
            <option value="30 days">30 days</option>
            <option value="60 days">60 days</option>
            <option value="Academic schedule (Intern)">Academic schedule (Intern)</option>
          </select>
        </div>
      </div>

      <ResumeUploadField
        resumeFile={resumeFile}
        onFileChange={setResumeFile}
        resumeUrl={formData.resume}
        onUrlChange={(url) => setFormData({ ...formData, resume: url })}
      />

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            LinkedIn Profile
          </label>
          <div className="relative">
            <Linkedin className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <input
              type="url"
              placeholder="https://linkedin.com/in/..."
              className="w-full h-11 rounded-xl bg-background border border-border pl-10 pr-3.5 text-sm focus:border-accent focus:ring-1 focus:ring-accent outline-none transition"
              value={formData.linkedinUrl}
              onChange={(e) => setFormData({ ...formData, linkedinUrl: e.target.value })}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            GitHub / Portfolio
          </label>
          <div className="relative">
            <Globe2 className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <input
              type="url"
              placeholder="https://github.com/..."
              className="w-full h-11 rounded-xl bg-background border border-border pl-10 pr-3.5 text-sm focus:border-accent focus:ring-1 focus:ring-accent outline-none transition"
              value={formData.portfolioUrl}
              onChange={(e) => setFormData({ ...formData, portfolioUrl: e.target.value })}
            />
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Why GoTripo? / Cover Note (Optional)
        </label>
        <textarea
          placeholder="Highlight a project you're proud of or why this role excites you..."
          className="w-full h-24 rounded-xl bg-background border border-border p-3.5 text-sm focus:border-accent focus:ring-1 focus:ring-accent outline-none transition resize-none"
          value={formData.note}
          onChange={(e) => setFormData({ ...formData, note: e.target.value })}
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full h-12 rounded-2xl bg-warm-gradient text-white font-bold flex items-center justify-center gap-2 shadow-cta hover:opacity-95 disabled:opacity-60 transition"
      >
        {submitting ? (
          <>
            <Loader2 className="size-4 animate-spin" /> Submitting Application...
          </>
        ) : (
          <>
            <Send className="size-4" /> Submit Application
          </>
        )}
      </button>
    </form>
  );
}

function JobPortalModal({
  job,
  initialTab = "jd",
  onClose,
}: {
  job: JobOpening;
  initialTab?: "jd" | "apply";
  onClose: () => void;
}) {
  const [mobileTab, setMobileTab] = useState<"jd" | "apply">(initialTab);
  const applyPanelRef = useRef<HTMLDivElement>(null);

  const handleJumpToApply = () => {
    setMobileTab("apply");
    applyPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-6"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 12 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-6xl max-h-[90vh] flex flex-col rounded-3xl border border-border bg-card shadow-2xl overflow-hidden"
      >
        {/* Top Header */}
        <div className="px-6 py-5 border-b border-border bg-secondary/30 flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-secondary text-muted-foreground border border-border">
                {job.reqCode}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-accent/10 text-accent border border-accent/20">
                {job.dept}
              </span>
              <span
                className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border ${LEVEL_STYLES[job.level]}`}
              >
                {job.level}
              </span>
            </div>
            <h2 className="text-2xl md:text-3xl font-display font-bold text-foreground">{job.title}</h2>
            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-3.5 text-accent" /> {job.location}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-3.5 text-accent" /> {job.time}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Briefcase className="size-3.5 text-accent" /> {job.experience}
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                <Award className="size-3.5 text-accent" /> {job.compensation}
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="size-10 rounded-xl bg-secondary hover:bg-secondary/80 flex items-center justify-center text-muted-foreground hover:text-foreground transition shrink-0"
            aria-label="Close job details"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Mobile Tab Switcher */}
        <div className="lg:hidden flex border-b border-border bg-background/40 px-4 pt-2 gap-2 shrink-0">
          <button
            onClick={() => setMobileTab("jd")}
            className={`flex-1 py-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition ${
              mobileTab === "jd"
                ? "border-accent text-accent"
                : "border-transparent text-muted-foreground"
            }`}
          >
            Job Description
          </button>
          <button
            onClick={() => setMobileTab("apply")}
            className={`flex-1 py-2.5 text-xs font-bold uppercase tracking-wider border-b-2 transition ${
              mobileTab === "apply"
                ? "border-accent text-accent"
                : "border-transparent text-muted-foreground"
            }`}
          >
            Submit Resume & Apply
          </button>
        </div>

        {/* Scrollable Two-Column Portal Body */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8">
          <div className="grid lg:grid-cols-12 gap-8 items-start">
            {/* Left: Complete Job Description */}
            <div
              className={`lg:col-span-7 space-y-8 ${
                mobileTab === "apply" ? "hidden lg:block" : "block"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-secondary/20 p-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Role Overview
                  </p>
                  <p className="text-sm text-foreground font-medium mt-0.5">{job.summary}</p>
                </div>
                <button
                  type="button"
                  onClick={handleJumpToApply}
                  className="lg:hidden inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-warm-gradient text-white text-xs font-bold shadow-cta"
                >
                  Apply Now <ArrowRight className="size-3.5" />
                </button>
              </div>

              <section className="space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-widest text-foreground">
                  About the Role
                </h3>
                <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
                  {job.description}
                </p>
              </section>

              <section className="space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-widest text-foreground">
                  What You&apos;ll Do
                </h3>
                <ul className="space-y-2.5">
                  {job.responsibilities.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-sm text-muted-foreground">
                      <span className="size-1.5 rounded-full bg-accent shrink-0 mt-2" />
                      <span className="leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-widest text-foreground">
                  Qualifications & Requirements
                </h3>
                <ul className="space-y-2.5">
                  {job.requirements.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-sm text-muted-foreground">
                      <CheckCircle2 className="size-4 text-accent shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {job.niceToHave.length > 0 && (
                <section className="space-y-3">
                  <h3 className="text-sm font-bold uppercase tracking-widest text-foreground">
                    Nice to Have
                  </h3>
                  <ul className="space-y-2">
                    {job.niceToHave.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-3 text-sm text-muted-foreground">
                        <Sparkles className="size-4 text-amber-400 shrink-0 mt-0.5" />
                        <span className="leading-relaxed">{item}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section className="space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-widest text-foreground">
                  Core Skills & Stack
                </h3>
                <div className="flex flex-wrap gap-2">
                  {job.skills.map((skill) => (
                    <span
                      key={skill}
                      className="px-3 py-1.5 rounded-xl bg-secondary border border-border text-xs font-semibold text-foreground"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-border bg-secondary/20 p-5 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-widest text-accent">
                  Role Perks & Support
                </h3>
                <ul className="grid sm:grid-cols-2 gap-2.5">
                  {job.perks.map((perk, idx) => (
                    <li key={idx} className="flex items-center gap-2 text-xs text-muted-foreground">
                      <CheckCircle2 className="size-3.5 text-accent shrink-0" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            {/* Right: Sticky Resume Submission Panel */}
            <div
              ref={applyPanelRef}
              className={`lg:col-span-5 lg:sticky lg:top-0 rounded-3xl border border-border bg-secondary/25 p-5 sm:p-6 ${
                mobileTab === "jd" ? "hidden lg:block" : "block"
              }`}
            >
              <div className="mb-5">
                <div className="text-[11px] font-bold uppercase tracking-widest text-accent">
                  Direct Application
                </div>
                <h3 className="text-xl font-display font-bold text-foreground mt-1">
                  Apply for {job.title}
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  Upload your resume (PDF/DOCX) and share links to your best work.
                </p>
              </div>
              <ApplicationForm
                jobId={job.id}
                jobTitle={job.title}
                department={job.dept}
                level={job.level}
                defaultOpenExperience={
                  job.level === "Internship"
                    ? "Student / Fresher (0 yrs)"
                    : job.level === "Junior"
                      ? "0–1 years (Fresher / Intern)"
                      : "2–4 years (Mid-Level)"
                }
              />
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default function Careers() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState<string>("All");
  const [selectedLevel, setSelectedLevel] = useState<string>("All");
  const [activeJob, setActiveJob] = useState<{ job: JobOpening; tab: "jd" | "apply" } | null>(null);
  const [showOpenApp, setShowOpenApp] = useState(false);

  const departments = ["All", "Engineering", "Design", "Marketing", "Support"];
  const levels = ["All", "Internship", "Junior", "Mid-Level"];

  const filteredJobs = useMemo(() => {
    return JOBS.filter((job) => {
      const matchesDept = selectedDept === "All" || job.dept === selectedDept;
      const matchesLevel = selectedLevel === "All" || job.level === selectedLevel;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        job.title.toLowerCase().includes(q) ||
        job.summary.toLowerCase().includes(q) ||
        job.location.toLowerCase().includes(q) ||
        job.reqCode.toLowerCase().includes(q) ||
        job.skills.some((s) => s.toLowerCase().includes(q));
      return matchesDept && matchesLevel && matchesSearch;
    });
  }, [searchQuery, selectedDept, selectedLevel]);

  const juniorAndInternCount = useMemo(
    () => JOBS.filter((j) => j.level === "Junior" || j.level === "Internship").length,
    []
  );

  const content = (
    <div className="min-h-screen bg-background pt-20">
      {/* ── HERO SECTION ── */}
      <section className="max-w-7xl mx-auto px-6 pt-16 pb-16 lg:pt-24 lg:pb-20">
        <div className="max-w-4xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-accent/10 border border-accent/20 text-accent text-xs font-bold uppercase tracking-widest mb-6">
            <Briefcase className="size-3.5" />
            <span>GoTripo Careers • We&apos;re Hiring</span>
          </div>
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-display font-bold tracking-tight leading-[1.06] mb-6">
            Build the future of{" "}
            <span className="bg-warm-gradient bg-clip-text text-transparent">exploration</span>
          </h1>
          <p className="text-muted-foreground text-lg md:text-xl leading-relaxed max-w-2xl mb-10">
            We&apos;re a remote-first team of travelers, engineers, and designers crafting AI-powered
            collaborative travel planning. Whether you&apos;re a first-time builder or a seasoned architect,
            there&apos;s room to make real impact here.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <a
              href="#open-positions"
              className="inline-flex h-12 px-7 items-center gap-2 rounded-2xl bg-warm-gradient text-white font-bold text-sm shadow-cta hover:opacity-95 transition"
            >
              Browse {JOBS.length} Open Roles <ArrowRight className="size-4" />
            </a>
            <a
              href="#open-positions"
              onClick={() => setSelectedLevel("Junior")}
              className="inline-flex h-12 px-6 items-center gap-2 rounded-2xl bg-card border border-border text-foreground font-semibold text-sm hover:border-accent/50 transition"
            >
              <GraduationCap className="size-4 text-accent" />
              Early Career & Junior ({juniorAndInternCount})
            </a>
          </div>
        </div>

        {/* Company Portal Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-14">
          <div className="rounded-2xl border border-border bg-card/60 p-5">
            <div className="text-2xl md:text-3xl font-display font-bold text-foreground">{JOBS.length}</div>
            <div className="text-xs text-muted-foreground font-medium mt-1">Active Open Roles</div>
          </div>
          <div className="rounded-2xl border border-border bg-card/60 p-5">
            <div className="text-2xl md:text-3xl font-display font-bold text-accent">
              {juniorAndInternCount}
            </div>
            <div className="text-xs text-muted-foreground font-medium mt-1">
              Junior & Internship Tracks
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card/60 p-5">
            <div className="text-2xl md:text-3xl font-display font-bold text-foreground">Remote</div>
            <div className="text-xs text-muted-foreground font-medium mt-1">
              Remote-First + BLR / BOM Hubs
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-card/60 p-5">
            <div className="text-2xl md:text-3xl font-display font-bold text-foreground">3–5 Days</div>
            <div className="text-xs text-muted-foreground font-medium mt-1">
              Fast Resume Review Turnaround
            </div>
          </div>
        </div>
      </section>

      {/* ── CULTURE & BENEFITS ── */}
      <section className="max-w-7xl mx-auto px-6 py-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-accent mb-2">
              Life at GoTripo
            </div>
            <h2 className="text-2xl md:text-3xl font-display font-bold">
              Built for high ownership & fast growth
            </h2>
          </div>
          <p className="text-sm text-muted-foreground max-w-md">
            Benefits designed to help you do your best work, explore the world, and grow alongside senior builders.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {CULTURE_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-3xl border border-border bg-card/50 p-6 hover:border-accent/40 transition"
              >
                <div className="size-11 rounded-2xl bg-accent/10 text-accent flex items-center justify-center mb-4">
                  <Icon className="size-5" />
                </div>
                <h3 className="text-base font-display font-bold text-foreground mb-2">
                  {pillar.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{pillar.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── OPEN POSITIONS PORTAL ── */}
      <section id="open-positions" className="max-w-7xl mx-auto px-6 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-accent mb-2">
              Open Positions
            </div>
            <h2 className="text-3xl md:text-4xl font-display font-bold">Find your next role</h2>
          </div>
          <div className="text-sm font-medium text-muted-foreground">
            Showing <span className="text-foreground font-bold">{filteredJobs.length}</span> of{" "}
            {JOBS.length} roles
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="rounded-3xl border border-border bg-card/60 p-4 sm:p-5 mb-8 space-y-4">
          <div className="grid md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-5 relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search role, skill (React, Figma, SEO), or city..."
                className="w-full h-11 rounded-xl bg-background border border-border pl-10 pr-4 text-sm focus:border-accent focus:ring-1 focus:ring-accent outline-none transition"
              />
            </div>

            <div className="md:col-span-7 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mr-1 flex items-center gap-1">
                <Building2 className="size-3.5" /> Team:
              </span>
              {departments.map((dept) => (
                <button
                  key={dept}
                  type="button"
                  onClick={() => setSelectedDept(dept)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                    selectedDept === dept
                      ? "bg-accent text-white shadow-sm"
                      : "bg-secondary/60 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {dept}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-border/60">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mr-1 flex items-center gap-1">
              <Layers className="size-3.5" /> Experience Level:
            </span>
            {levels.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setSelectedLevel(lvl)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  selectedLevel === lvl
                    ? "bg-foreground text-background border-foreground"
                    : "bg-background/60 border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {lvl === "All" ? "All Levels" : lvl}
              </button>
            ))}

            {(searchQuery || selectedDept !== "All" || selectedLevel !== "All") && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedDept("All");
                  setSelectedLevel("All");
                }}
                className="ml-auto text-xs font-semibold text-accent hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>

        {/* Role Cards */}
        <div className="grid gap-4">
          {filteredJobs.length > 0 ? (
            filteredJobs.map((job) => (
              <div
                key={job.id}
                onClick={() => setActiveJob({ job, tab: "jd" })}
                className="group cursor-pointer rounded-3xl border border-border bg-card/50 hover:bg-card hover:border-accent/50 p-6 md:p-7 transition-all duration-200"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-3 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground bg-secondary px-2.5 py-1 rounded-full">
                        {job.reqCode}
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-accent bg-accent/10 px-2.5 py-1 rounded-full">
                        {job.dept}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border ${LEVEL_STYLES[job.level]}`}
                      >
                        {job.level} • {job.experience}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-xl md:text-2xl font-display font-bold text-foreground group-hover:text-accent transition-colors">
                        {job.title}
                      </h3>
                      <p className="text-sm text-muted-foreground mt-1.5 max-w-3xl leading-relaxed">
                        {job.summary}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-muted-foreground font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="size-4 text-accent/80" /> {job.location}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="size-4 text-accent/80" /> {job.time}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-foreground font-semibold">
                        <Award className="size-4 text-accent/80" /> {job.compensation}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {job.skills.slice(0, 4).map((skill) => (
                        <span
                          key={skill}
                          className="text-[11px] px-2.5 py-0.5 rounded-lg bg-secondary/70 text-muted-foreground border border-border/60"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveJob({ job, tab: "jd" });
                      }}
                      className="h-11 px-5 rounded-xl bg-secondary hover:bg-secondary/80 border border-border text-xs sm:text-sm font-bold text-foreground transition inline-flex items-center justify-center gap-2"
                    >
                      <FileText className="size-4 text-accent" /> View JD
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveJob({ job, tab: "apply" });
                      }}
                      className="h-11 px-5 rounded-xl bg-warm-gradient text-white text-xs sm:text-sm font-bold shadow-cta hover:opacity-95 transition inline-flex items-center justify-center gap-2"
                    >
                      Apply Now <ArrowRight className="size-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-3xl border border-dashed border-border bg-card/30 p-12 text-center space-y-3">
              <p className="text-lg font-display font-bold text-foreground">
                No open positions match those filters
              </p>
              <p className="text-sm text-muted-foreground">
                Try clearing your filters or send us an open application with your resume below.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedDept("All");
                  setSelectedLevel("All");
                }}
                className="inline-flex h-10 px-5 items-center rounded-xl bg-secondary text-sm font-bold hover:bg-secondary/80 transition"
              >
                Show all {JOBS.length} roles
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ── TRANSPARENT HIRING PROCESS ── */}
      <section className="max-w-7xl mx-auto px-6 py-12">
        <div className="rounded-[36px] border border-border bg-card/40 p-8 md:p-12">
          <div className="max-w-2xl mb-10">
            <div className="text-xs font-bold uppercase tracking-widest text-accent mb-2">
              Hiring Process
            </div>
            <h2 className="text-2xl md:text-3xl font-display font-bold mb-3">
              Clear, respectful, and practical
            </h2>
            <p className="text-sm text-muted-foreground">
              No endless rounds or trick whiteboard puzzles. Here&apos;s what to expect after you submit your resume.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {HIRING_STEPS.map((item) => (
              <div key={item.step} className="relative rounded-2xl border border-border bg-background/60 p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-accent bg-accent/10 px-2.5 py-1 rounded-lg">
                    Step {item.step}
                  </span>
                  <span className="text-[11px] font-medium text-muted-foreground">{item.time}</span>
                </div>
                <h3 className="text-base font-display font-bold text-foreground mb-1.5">
                  {item.title}
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── GENERAL TALENT NETWORK / OPEN APPLICATION ── */}
      <section className="max-w-7xl mx-auto px-6 pt-8 pb-24">
        <div className="rounded-[40px] bg-surface border border-border p-8 md:p-16 text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-warm-gradient" />
          <div className="relative z-10">
            <AnimatePresence mode="wait">
              {!showOpenApp ? (
                <motion.div
                  key="cta"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <div className="mx-auto mb-5 size-12 rounded-2xl bg-accent/10 text-accent flex items-center justify-center">
                    <HeartHandshake className="size-6" />
                  </div>
                  <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
                    Don&apos;t see your exact role?
                  </h2>
                  <p className="text-muted-foreground text-base md:text-lg mb-8 max-w-2xl mx-auto leading-relaxed">
                    Join our talent network. Upload your resume and tell us what you&apos;d love to build at
                    GoTripo—we proactively reach out as new junior and senior seats open.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowOpenApp(true)}
                    className="inline-flex h-14 items-center gap-2 px-9 rounded-2xl bg-warm-gradient text-white font-bold shadow-cta hover:scale-[1.02] active:scale-95 transition-all"
                  >
                    <Upload className="size-4" /> Submit General Resume
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key="form"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="max-w-2xl mx-auto text-left bg-card p-6 sm:p-8 md:p-10 rounded-[32px] border border-border shadow-2xl"
                >
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-widest text-accent">
                        Talent Network
                      </div>
                      <h3 className="text-2xl font-display font-bold mt-1">Open Application</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowOpenApp(false)}
                      className="size-10 rounded-full bg-secondary flex items-center justify-center hover:bg-secondary/80 transition"
                    >
                      <X className="size-5" />
                    </button>
                  </div>
                  <ApplicationForm
                    jobId="open"
                    jobTitle="Open Application"
                    department="General"
                    level="Flexible"
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* ── FULL JD & APPLICATION MODAL ── */}
      <AnimatePresence>
        {activeJob && (
          <JobPortalModal
            job={activeJob.job}
            initialTab={activeJob.tab}
            onClose={() => setActiveJob(null)}
          />
        )}
      </AnimatePresence>

      {!user && <Footer />}
    </div>
  );

  if (user) {
    return <AppShell>{content}</AppShell>;
  }

  return (
    <>
      <MarketingNav />
      {content}
    </>
  );
}
