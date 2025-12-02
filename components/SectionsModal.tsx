import React, { useState } from 'react';
import { BuilderElement } from '../types';

interface Template {
  label: string;
  icon: string;
  root: BuilderElement;
  category?: string; // Optional category for filtering
}

interface SectionsModalProps {
  templates: Template[];
  onSelect: (root: BuilderElement) => void;
  onClose: () => void;
}

export const SectionsModal: React.FC<SectionsModalProps> = ({ templates, onSelect, onClose }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // Derive categories from templates (if we add category property later, for now hardcode or deduce)
  // For this implementation, I'll map based on labels or add a simple category logic
  const categories = ['All', 'Navbar', 'Hero', 'Feature', 'Content', 'Form', 'Footer'];

  const getCategory = (label: string) => {
    if (label.includes('Navbar')) return 'Navbar';
    if (label.includes('Hero')) return 'Hero';
    if (label.includes('Feature')) return 'Feature';
    if (label.includes('Pricing') || label.includes('Testimonials') || label.includes('FAQ')) return 'Content';
    if (label.includes('Contact')) return 'Form';
    if (label.includes('Footer')) return 'Footer';
    return 'Other';
  };

  const filteredTemplates = templates.filter(t => {
    const matchesSearch = t.label.toLowerCase().includes(searchTerm.toLowerCase());
    const category = getCategory(t.label);
    const matchesCategory = selectedCategory === 'All' || category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="fixed inset-0 bg-black/60 z-[100] flex items-center justify-center p-6 animate-fade-in" onClick={onClose}>
      <div 
        className="bg-white dark:bg-gray-800 w-full max-w-5xl h-[80vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden" 
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b dark:border-gray-700 flex justify-between items-center bg-white dark:bg-gray-800">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Section Library</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Choose a pre-built section to add to your page.</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors text-gray-500 dark:text-gray-400"
          >
            <span className="material-icons">close</span>
          </button>
        </div>

        <div className="flex flex-1 min-h-0">
          {/* Sidebar Filters */}
          <div className="w-64 border-r dark:border-gray-700 p-4 overflow-y-auto bg-gray-50 dark:bg-gray-900/50">
            <div className="mb-6 relative">
              <span className="material-icons absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">search</span>
              <input 
                type="text" 
                placeholder="Search..." 
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              />
            </div>
            
            <div className="space-y-1">
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`w-full text-left px-4 py-2 rounded-lg text-sm font-medium transition-colors flex justify-between items-center ${selectedCategory === cat ? 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'}`}
                >
                  {cat}
                  {selectedCategory === cat && <span className="material-icons text-xs">chevron_right</span>}
                </button>
              ))}
            </div>
          </div>

          {/* Grid Content */}
          <div className="flex-1 p-6 overflow-y-auto bg-gray-100 dark:bg-gray-900/20">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredTemplates.map((temp, idx) => (
                <div 
                  key={idx}
                  onClick={() => { onSelect(temp.root); onClose(); }}
                  className="group cursor-pointer flex flex-col bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-lg hover:border-indigo-500 dark:hover:border-indigo-500 transition-all duration-200"
                >
                  {/* Preview Placeholder */}
                  <div className="h-32 bg-gray-50 dark:bg-gray-900 flex items-center justify-center relative overflow-hidden">
                     {/* Abstract Visual Representation */}
                     <div className="absolute inset-x-4 top-4 bottom-0 bg-white dark:bg-gray-800 rounded-t-lg shadow-sm opacity-50 group-hover:opacity-100 group-hover:-translate-y-1 transition-all">
                        <div className="p-3 space-y-2">
                           <div className="h-2 w-1/3 bg-gray-200 dark:bg-gray-700 rounded"></div>
                           <div className="h-2 w-2/3 bg-gray-100 dark:bg-gray-700/50 rounded"></div>
                           <div className="flex gap-2 mt-2">
                              <div className="h-8 w-full bg-gray-100 dark:bg-gray-700/50 rounded"></div>
                              <div className="h-8 w-full bg-gray-100 dark:bg-gray-700/50 rounded"></div>
                           </div>
                        </div>
                     </div>
                     <span className="material-icons text-4xl text-gray-300 dark:text-gray-600 absolute z-0 group-hover:scale-110 transition-transform opacity-30">{temp.icon}</span>
                  </div>
                  
                  <div className="p-4 border-t dark:border-gray-700">
                    <h3 className="font-bold text-gray-900 dark:text-white text-sm flex items-center gap-2">
                      <span className="material-icons text-gray-400 text-sm">{temp.icon}</span>
                      {temp.label}
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-1">
                       Click to add this {getCategory(temp.label).toLowerCase()} section.
                    </p>
                  </div>
                </div>
              ))}
            </div>
            
            {filteredTemplates.length === 0 && (
               <div className="flex flex-col items-center justify-center h-full text-gray-400">
                  <span className="material-icons text-4xl mb-2">search_off</span>
                  <p>No templates found for this category.</p>
               </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
