
import React from 'react';
import { ShoppingItem } from '../types';

interface CostTrackerViewProps {
  items: ShoppingItem[];
  onItemsUpdate: (items: ShoppingItem[]) => void;
}

const CostTrackerView: React.FC<CostTrackerViewProps> = ({ items, onItemsUpdate }) => {
  const handleCostChange = (id: string, cost: number) => {
    onItemsUpdate(items.map(item => item.id === id ? { ...item, actualCost: cost } : item));
  };

  const estimatedTotal = items.reduce((sum, item) => sum + (item.quantity * (item.unitCost || 0)), 0);
  const actualTotal = items.reduce((sum, item) => sum + (item.actualCost || (item.quantity * (item.unitCost || 0))), 0);

  const downloadExcel = () => {
    const headers = ['Ingredient', 'Quantity', 'Unit', 'Unit Cost (LKR)', 'Estimated Total (LKR)', 'Actual Spent (LKR)'];
    const rows = items.map(item => {
      const est = item.quantity * (item.unitCost || 0);
      return [
        item.name,
        item.quantity,
        item.unit,
        item.unitCost || 0,
        est,
        item.actualCost || est
      ];
    });
    
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers, ...rows].map(e => e.join(",")).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `household_budget_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-20">
      <div className="flex flex-col lg:flex-row items-stretch gap-6">
        {/* Expenditure Summary Cards */}
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block mb-1">Estimated Budget</span>
            <span className="text-2xl font-black text-slate-800">LKR {estimatedTotal.toLocaleString()}</span>
            <p className="text-[10px] text-slate-400 mt-2 italic">Based on Master Library rates</p>
          </div>
          <div className="bg-indigo-600 rounded-2xl p-6 shadow-lg text-white">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-200 block mb-1">Current Expenditure</span>
                <span className="text-2xl font-black">LKR {actualTotal.toLocaleString()}</span>
              </div>
              <button 
                onClick={downloadExcel}
                className="bg-white/20 hover:bg-white/30 p-2.5 rounded-xl transition-all"
              >
                <i className="fa-solid fa-file-export text-lg"></i>
              </button>
            </div>
            <div className="mt-4 w-full bg-indigo-500/30 rounded-full h-1.5">
              <div 
                className="bg-white h-1.5 rounded-full transition-all duration-500" 
                style={{ width: `${Math.min((actualTotal / (estimatedTotal || 1)) * 100, 100)}%` }}
              ></div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
          <h3 className="font-bold text-slate-700 text-sm uppercase tracking-tight">Cost Breakdown</h3>
          <span className="text-[10px] font-bold text-indigo-500 bg-indigo-50 px-2 py-1 rounded-md">{items.length} LINE ITEMS</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 text-slate-400 text-[10px] uppercase tracking-widest border-b border-slate-100">
                <th className="px-6 py-4 font-semibold">Item & Unit Cost</th>
                <th className="px-6 py-4 font-semibold">Order Qty</th>
                <th className="px-6 py-4 font-semibold text-right">Est. Subtotal</th>
                <th className="px-6 py-4 font-semibold text-right">Actual Spent (LKR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => {
                const estSubtotal = item.quantity * (item.unitCost || 0);
                const isOverBudget = item.actualCost && item.actualCost > estSubtotal;
                
                return (
                  <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="text-sm font-semibold text-slate-700">{item.name}</div>
                      <div className="text-[10px] text-indigo-500 font-bold">LKR {item.unitCost?.toFixed(2)} / {item.unit}</div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 font-mono">
                      {item.quantity} <span className="text-[10px] text-slate-400">{item.unit}</span>
                    </td>
                    <td className="px-6 py-4 text-right text-xs font-bold text-slate-400">
                      LKR {estSubtotal.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex flex-col items-end gap-1">
                        <input 
                          type="number"
                          placeholder={estSubtotal.toString()}
                          value={item.actualCost || ''}
                          onChange={(e) => handleCostChange(item.id, parseFloat(e.target.value) || 0)}
                          className={`bg-slate-50 border ${isOverBudget ? 'border-red-200 text-red-600' : 'border-slate-200 text-slate-700'} rounded-lg px-3 py-1.5 text-sm text-right w-32 focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-bold`}
                        />
                        {isOverBudget && <span className="text-[9px] text-red-400 font-bold uppercase tracking-tighter">Above Estimate</span>}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {items.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-slate-400 text-sm italic">
                    Generate a shopping list to start financial tracking
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default CostTrackerView;
