'use client';

import { useState, useMemo, useEffect } from 'react';
import { IconGrid } from './IconGrid';
import type { Icon } from '../lib/icon-type';
import { categoryLabel } from '../lib/category-label';

interface SearchHeaderProps {
  icons: Icon[];
  categories: string[];
}

export function SearchHeader({ icons, categories }: SearchHeaderProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Support /?q=phantom and /?category=wallets (also advertised via the SearchAction in JSON-LD).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('q');
    const cat = params.get('category');
    if (q) setSearch(q);
    if (cat && categories.includes(cat)) setSelectedCategory(cat);
  }, [categories]);

  const filteredIcons = useMemo(() => {
    let filtered = icons;
    
    if (selectedCategory) {
      filtered = filtered.filter(i => i.category === selectedCategory);
    }
    
    if (search) {
      const searchLower = search.toLowerCase();
      filtered = filtered.filter(i => 
        i.name.toLowerCase().includes(searchLower) ||
        i.category.toLowerCase().includes(searchLower)
      );
    }
    
    return filtered;
  }, [icons, search, selectedCategory]);

  const iconCount = filteredIcons.length;

  return (
    <div className="relative z-10">
      {/* Header */}
      <div className="border-b border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-[#0a0a0a]/80 backdrop-blur-xl sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 flex items-center justify-center">
                <img src="/svg/platforms/solana.svg" alt="Solana" className="w-full h-full" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Solana Icons</h1>
                <p className="text-sm text-gray-600 dark:text-gray-400">Open-source icon library for Solana</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <a 
                href="https://github.com/metasal1/solana-icons"
                target="_blank"
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-900 dark:text-white rounded-lg text-sm transition flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
                </svg>
                GitHub
              </a>
              <code className="px-4 py-2 bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-gray-300 rounded-lg text-sm font-mono">
                npm i solana-icons
              </code>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder={`Search ${icons.length} icons...`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-4 bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-800 rounded-xl text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition"
            />
          </div>

          {/* Category Pills */}
          <div className="flex gap-2 mt-4 flex-wrap">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`px-4 py-2 rounded-lg text-sm transition ${
                selectedCategory === null
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              All ({icons.length})
            </button>
            {categories.map(category => {
              const count = icons.filter(i => i.category === category).length;
              return (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-4 py-2 rounded-lg text-sm transition ${
                    selectedCategory === category
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                  }`}
                >
                  {categoryLabel(category)} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Icon Grid */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {iconCount === 0 ? (
          <div className="text-center py-20">
            <p className="text-gray-600 dark:text-gray-400 text-lg">No icons found</p>
            <p className="text-gray-400 dark:text-gray-600 text-sm mt-2">Try a different search or category</p>
          </div>
        ) : (
          <>
            <p className="text-gray-600 dark:text-gray-400 text-sm mb-6">
              {iconCount} {iconCount === 1 ? 'icon' : 'icons'}
              {selectedCategory && ` in ${categoryLabel(selectedCategory)}`}
              {search && ` matching "${search}"`}
            </p>
            <IconGrid icons={filteredIcons} />
          </>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-gray-200 dark:border-gray-800 mt-20">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex flex-col items-center gap-4">
            <img src="/svg/brand/powered-by-color.svg" alt="Powered by Solana" className="w-44 h-auto" />
            <div className="text-center text-gray-500 dark:text-gray-500 text-sm">
              <p>Made for the Solana ecosystem • MIT License</p>
              <p className="mt-2">
                <a href="https://github.com/metasal1/solana-icons/issues" target="_blank" className="hover:text-purple-400 transition">
                  Request an icon
                </a>
                {' • '}
                <a href="https://github.com/metasal1/solana-icons/blob/main/CONTRIBUTING.md" target="_blank" className="hover:text-purple-400 transition">
                  Contribute
                </a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
