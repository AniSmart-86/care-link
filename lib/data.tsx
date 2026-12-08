import { Bot, Calendar, CreditCard, FileText, FlaskConical, Pill, ShieldCheck, Stethoscope, Video } from "lucide-react";

export const features = [
  {
    icon: <FlaskConical className="h-6 w-6 text-emerald-400" />,
    title: "AI Lab Test Analyzer",
    description:
      "Snap a photo or upload your laboratory test slip and get clear, everyday explanations of every value alongside personalized wellness tips.",
  },
  {
    icon: <FileText className="h-6 w-6 text-emerald-400" />,
    title: "Printable Health History",
    description:
      "Maintain a well-organized medical timeline of lab analyses and doctor consultation notes that you can print or export as PDF anytime.",
  },
  {
    icon: <Video className="h-6 w-6 text-emerald-400" />,
    title: "HD Video Consultations",
    description:
      "Connect face-to-face with certified doctors from your phone or laptop through private, encrypted telehealth rooms.",
  },
  {
    icon: <Stethoscope className="h-6 w-6 text-emerald-400" />,
    title: "Verified Specialists",
    description:
      "Browse vetted specialists across key clinical fields with transparent consultation fees displayed upfront.",
  },
  {
    icon: <Pill className="h-6 w-6 text-emerald-400" />,
    title: "NAFDAC Drug Verification",
    description:
      "Check official registration codes to verify medicine authenticity and protect yourself from counterfeit products.",
  },
  {
    icon: <Bot className="h-6 w-6 text-emerald-400" />,
    title: "Smart Symptom Assistant",
    description:
      "Describe how you feel in plain language to receive helpful guidance and get matched directly to the right doctor specialty.",
  },
];

export const testimonials = [
  {
    name: "Sandra",
    role: "Software Engineer",
    initials: "S",
    testimonial:
      "Snapping my blood test slip and seeing every number explained in plain English saved me hours of stress before my doctor visit!",
  },
  {
    name: "Jane Smith",
    role: "Graphic Designer",
    initials: "JS",
    testimonial:
      "Having my lab reports and doctor consultation notes organized in one place that I can export as a clean PDF for my clinic is amazing.",
  },
  {
    name: "Michael Johnson",
    role: "Project Manager",
    initials: "MJ",
    testimonial:
      "No confusing subscriptions—I saw my specialist's fee right on their card, booked my slot, and got instant email confirmation.",
  },
];

export const faqs = [
  {
    question: "How does the AI Lab Test Analyzer work?",
    answer:
      "Simply snap a photo of your lab result or upload the report inside your Patient Portal. Our clinical analyzer extracts your markers, translates medical terms into simple everyday language, and provides practical health tips.",
  },
  {
    question: "Can I print or export my medical history as PDF?",
    answer:
      "Yes! Every analyzed lab report and doctor consultation note is automatically compiled into your Personal Health History, where you can print or download a clean PDF document anytime.",
  },
  {
    question: "Do I need a monthly subscription?",
    answer:
      "No. There are no recurring subscriptions. You see each doctor's transparent consultation fee upfront on their profile card and only pay when you book an appointment.",
  },
  {
    question: "What happens if a doctor cancels my paid appointment?",
    answer:
      "If a doctor cancels a booked consultation, you will immediately see the cancellation reason along with a Refund Pending status in your dashboard while our administration team completes your refund.",
  },
  {
    question: "Are the doctors on NduLinka verified?",
    answer:
      "Every physician undergoes credential and license verification by our clinical review team before they can accept consultations on the platform.",
  },
];

export const consultationBenefits = [
  "Understand laboratory reports effortlessly — <strong class='text-emerald-400'>snap or upload any lab slip</strong> for instant plain-English explanations.",
  "Keep an organized medical record — <strong class='text-emerald-400'>print or export your full health history as PDF</strong> whenever needed.",
  "No monthly subscriptions — <strong class='text-emerald-400'>pay only when you book</strong> with transparent doctor-set consultation fees.",
  "Instant confirmation and consultation links delivered directly to your inbox for both patients and doctors.",
  "Protected cancellation policy with visible <strong class='text-emerald-400'>Refund Pending to Paid</strong> tracking if a doctor cancels.",
];
