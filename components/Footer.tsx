import { BookOpen } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-slate-600">
            <BookOpen className="w-5 h-5 text-brand" />
            <span className="font-semibold">AcademicLink</span>
          </div>
          <p className="text-sm text-slate-400">
            &copy; {new Date().getFullYear()} AcademicLink. 学术互助，共同成长。
          </p>
        </div>
      </div>
    </footer>
  );
}
