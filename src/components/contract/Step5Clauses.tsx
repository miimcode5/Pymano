import React, { useState } from 'react';
import { ContractClause } from '@/types';
import { 
  Check, 
  Trash2, 
  Edit3, 
  ChevronUp, 
  ChevronDown, 
  Plus, 
  ToggleLeft, 
  ToggleRight,
  Save,
  X
} from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';

interface Step5Props {
  clauses: ContractClause[];
  onChange: (clauses: ContractClause[]) => void;
}

export const Step5Clauses: React.FC<Step5Props> = ({ clauses, onChange }) => {
  const [editingClause, setEditingClause] = useState<ContractClause | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');

  const toggleClause = (id: string) => {
    onChange(
      clauses.map((c) => (c.id === id ? { ...c, is_active: !c.is_active } : c))
    );
  };

  const moveClause = (index: number, direction: 'up' | 'down') => {
    if (
      (direction === 'up' && index === 0) ||
      (direction === 'down' && index === clauses.length - 1)
    ) {
      return;
    }
    const newClauses = [...clauses];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const temp = newClauses[index];
    newClauses[index] = newClauses[targetIndex];
    newClauses[targetIndex] = temp;
    onChange(newClauses);
  };

  const deleteClause = (id: string) => {
    onChange(clauses.filter((c) => c.id !== id));
  };

  const handleSaveEdit = () => {
    if (!editingClause) return;
    onChange(
      clauses.map((c) => (c.id === editingClause.id ? editingClause : c))
    );
    setEditingClause(null);
  };

  const handleAddClause = () => {
    if (!newTitle.trim() || !newContent.trim()) return;
    const nextNumber = `ماده ${clauses.length + 1}`;
    const newClause: ContractClause = {
      id: `cls-custom-${Date.now()}`,
      number: nextNumber,
      title: newTitle.trim(),
      content: newContent.trim(),
      is_active: true,
      is_custom: true,
    };
    onChange([...clauses, newClause]);
    setNewTitle('');
    setNewContent('');
    setIsAddModalOpen(false);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto text-right">
      <div className="text-center max-w-xl mx-auto space-y-1">
        <h2 className="text-2xl font-heading font-black text-[#F7F4F1]">
          پیش‌نویس را بررسی و ویرایش کن
        </h2>
        <p className="text-xs text-[#AAA19A]">
          بندهای قرارداد را با چند کلیک فعال یا غیرفعال کن، متن آن‌ها را ویرایش نما یا ماده دلخواه جدید بیفزا.
        </p>
      </div>

      {/* Clauses List */}
      <div className="space-y-3.5">
        {clauses.map((clause, idx) => {
          return (
            <div
              key={clause.id}
              className={`p-4 rounded-2xl border transition-all duration-200 ${
                clause.is_active
                  ? 'bg-[#171513] border-white/10 shadow-sm'
                  : 'bg-[#171513]/40 border-white/5 opacity-60'
              }`}
            >
              {/* Header Bar */}
              <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
                {/* Active Toggle Switch */}
                <button
                  type="button"
                  onClick={() => toggleClause(clause.id)}
                  className="flex items-center gap-2 text-xs font-bold transition-colors cursor-pointer select-none"
                >
                  <div
                    className={`w-9 h-5 rounded-full p-0.5 transition-colors duration-200 flex items-center ${
                      clause.is_active ? 'bg-[#FF784D] justify-end' : 'bg-white/20 justify-start'
                    }`}
                  >
                    <div className="w-4 h-4 rounded-full bg-[#100F0E]" />
                  </div>
                  <span className={clause.is_active ? 'text-[#FF784D]' : 'text-[#77706A]'}>
                    {clause.is_active ? 'فعال در قرارداد' : 'غیرفعال شده'}
                  </span>
                </button>

                {/* Actions */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setEditingClause(clause)}
                    className="p-1.5 rounded-lg text-[#AAA19A] hover:text-[#F7F4F1] hover:bg-white/5 transition-colors cursor-pointer"
                    title="ویرایش متن ماده"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => moveClause(idx, 'up')}
                    disabled={idx === 0}
                    className="p-1.5 rounded-lg text-[#AAA19A] hover:text-[#F7F4F1] hover:bg-white/5 disabled:opacity-20 cursor-pointer"
                    title="انتقال به بالا"
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => moveClause(idx, 'down')}
                    disabled={idx === clauses.length - 1}
                    className="p-1.5 rounded-lg text-[#AAA19A] hover:text-[#F7F4F1] hover:bg-white/5 disabled:opacity-20 cursor-pointer"
                    title="انتقال به پایین"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteClause(clause.id)}
                    className="p-1.5 rounded-lg text-[#AAA19A] hover:text-[#E45E58] hover:bg-white/5 transition-colors cursor-pointer"
                    title="حذف ماده"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Title & Body */}
              <div className="mt-3">
                <h4 className="font-heading font-bold text-sm text-[#F7F4F1] flex items-center gap-1.5">
                  <span className="text-[#FF784D] font-mono">{clause.number}:</span>
                  <span>{clause.title}</span>
                </h4>
                <p className="text-xs text-[#AAA19A] mt-1.5 leading-relaxed font-sans">
                  {clause.content}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Custom Clause CTA */}
      <div className="pt-2 text-center">
        <Button
          variant="secondary"
          onClick={() => setIsAddModalOpen(true)}
          icon={<Plus className="w-4 h-4" />}
          className="border-dashed hover:border-[#FF784D]/40"
        >
          افزودن ماده دلخواه به قرارداد
        </Button>
      </div>

      {/* Edit Clause Modal */}
      {editingClause && (
        <Modal
          isOpen={true}
          onClose={() => setEditingClause(null)}
          title={`ویرایش ${editingClause.number} — ${editingClause.title}`}
          maxWidth="lg"
        >
          <div className="space-y-4 text-right">
            <div>
              <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">عنوان ماده:</label>
              <input
                type="text"
                value={editingClause.title}
                onChange={(e) => setEditingClause({ ...editingClause, title: e.target.value })}
                className="w-full bg-[#100F0E] border border-white/10 rounded-xl px-3 py-2 text-sm text-[#F7F4F1] focus:outline-none focus:border-[#FF784D]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">متن کامل ماده:</label>
              <textarea
                rows={5}
                value={editingClause.content}
                onChange={(e) => setEditingClause({ ...editingClause, content: e.target.value })}
                className="w-full bg-[#100F0E] border border-white/10 rounded-xl p-3 text-sm text-[#F7F4F1] focus:outline-none focus:border-[#FF784D] leading-relaxed resize-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="tertiary" size="sm" onClick={() => setEditingClause(null)}>
                انصراف
              </Button>
              <Button variant="primary" size="sm" onClick={handleSaveEdit} icon={<Save className="w-4 h-4" />}>
                ذخیره تغییرات
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Add Clause Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="افزودن ماده و توافق جدید"
        maxWidth="lg"
      >
        <div className="space-y-4 text-right">
          <div>
            <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">عنوان ماده (مثال: محرمانگی اطلاعات اختصاصی):</label>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="عنوان ماده..."
              className="w-full bg-[#100F0E] border border-white/10 rounded-xl px-3 py-2 text-sm text-[#F7F4F1] focus:outline-none focus:border-[#FF784D]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">متن کامل و تعهدات این ماده:</label>
            <textarea
              rows={4}
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="شرح دقیق توافق طرفین را در این قسمت وارد نمایید..."
              className="w-full bg-[#100F0E] border border-white/10 rounded-xl p-3 text-sm text-[#F7F4F1] focus:outline-none focus:border-[#FF784D] leading-relaxed resize-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="tertiary" size="sm" onClick={() => setIsAddModalOpen(false)}>
              انصراف
            </Button>
            <Button variant="primary" size="sm" onClick={handleAddClause} icon={<Plus className="w-4 h-4" />}>
              افزودن ماده به قرارداد
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
