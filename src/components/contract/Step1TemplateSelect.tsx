import React, { useState } from 'react';
import { ContractTemplate } from '@/types';
import { 
  PenTool, 
  Layers, 
  Type, 
  Package, 
  Image as ImageIcon, 
  BookOpen, 
  Layout, 
  Palette, 
  Film, 
  Share2, 
  FileText,
  Search,
  Check
} from 'lucide-react';

interface Step1Props {
  templates: ContractTemplate[];
  selectedSlug: string;
  onSelect: (slug: string) => void;
}

const ICON_MAP: Record<string, React.ReactNode> = {
  PenTool: <PenTool className="w-5 h-5 text-[#FF784D]" />,
  Layers: <Layers className="w-5 h-5 text-[#FF784D]" />,
  Type: <Type className="w-5 h-5 text-[#FF784D]" />,
  Package: <Package className="w-5 h-5 text-[#FF784D]" />,
  Image: <ImageIcon className="w-5 h-5 text-[#FF784D]" />,
  BookOpen: <BookOpen className="w-5 h-5 text-[#FF784D]" />,
  Layout: <Layout className="w-5 h-5 text-[#FF784D]" />,
  Palette: <Palette className="w-5 h-5 text-[#FF784D]" />,
  Film: <Film className="w-5 h-5 text-[#FF784D]" />,
  Share2: <Share2 className="w-5 h-5 text-[#FF784D]" />,
  FileText: <FileText className="w-5 h-5 text-[#FF784D]" />,
};

export const Step1TemplateSelect: React.FC<Step1Props> = ({
  templates,
  selectedSlug,
  onSelect,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const categories = ['all', ...Array.from(new Set(templates.map((t) => t.category)))];

  const filtered = templates.filter((t) => {
    const matchesSearch = t.title.includes(searchTerm) || t.description.includes(searchTerm);
    const matchesCat = selectedCategory === 'all' || t.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="space-y-6">
      <div className="text-center max-w-xl mx-auto space-y-2">
        <h2 className="text-2xl sm:text-3xl font-heading font-black text-[#F7F4F1]">
          چه قراردادی می‌بندی؟
        </h2>
        <p className="text-sm text-[#AAA19A]">
          نوع خدمات را انتخاب کن؛ در گام بعد، جزئیات پروژه و مواد اختصاصی داخل متن قرارداد می‌نشیند.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3 max-w-2xl mx-auto">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-[#77706A] absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="جستجو در بین قالب‌های قرارداد..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#171513] border border-white/10 rounded-xl pr-10 pl-4 py-2.5 text-sm text-[#F7F4F1] placeholder-[#77706A] focus:outline-none focus:border-[#FF784D] transition-colors"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#FF784D] text-[#100F0E] font-bold'
                  : 'bg-[#171513] border border-white/10 text-[#AAA19A] hover:text-[#F7F4F1]'
              }`}
            >
              {cat === 'all' ? 'همه قالب‌ها' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 max-w-4xl mx-auto">
        {filtered.map((tpl) => {
          const isSelected = selectedSlug === tpl.slug;
          return (
            <div
              key={tpl.id}
              onClick={() => onSelect(tpl.slug)}
              className={`relative p-4 rounded-2xl border transition-all duration-200 cursor-pointer text-right flex items-start gap-3.5 ${
                isSelected
                  ? 'bg-[#201C19] border-[#FF784D] shadow-glow ring-1 ring-[#FF784D]/40'
                  : 'bg-[#171513] border-white/10 hover:border-white/20 hover:bg-[#201C19]/60'
              }`}
            >
              {/* Radio Indicator */}
              <div
                className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-1 transition-all ${
                  isSelected
                    ? 'border-[#FF784D] bg-[#FF784D] text-[#100F0E]'
                    : 'border-white/20 bg-white/5'
                }`}
              >
                {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
              </div>

              {/* Icon & Title */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-white/5 shrink-0">
                    {ICON_MAP[tpl.icon] || <FileText className="w-5 h-5 text-[#FF784D]" />}
                  </div>
                  <h3 className="font-heading font-bold text-base text-[#F7F4F1] truncate">
                    {tpl.title}
                  </h3>
                  <span className="text-[10px] px-2 py-0.5 rounded-md bg-white/5 text-[#AAA19A] border border-white/5 mr-auto">
                    {tpl.category}
                  </span>
                </div>
                <p className="text-xs text-[#AAA19A] mt-2 line-clamp-2 leading-relaxed">
                  {tpl.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
