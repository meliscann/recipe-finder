import React from 'react';
import { Button } from '@/components/ui/button';
import { Leaf } from 'lucide-react';

export function Header({ onFavClick }) {
  return (
    <header className="w-full px-6 md:px-10 py-4 flex items-center justify-between z-20">
      {/* Sol: Logo */}
      <div className="flex items-center gap-2">
        <Leaf className="w-8 h-8 text-green-600 drop-shadow-sm" strokeWidth={2.5} />
        <span className="text-2xl md:text-3xl font-extrabold text-green-700 tracking-tight drop-shadow-sm">
          RecipeFinder
        </span>
      </div>
      
      {/* Sağ: İkonlu/Şeffaf Buton */}
      <nav className="flex items-center gap-4">
        <Button 
          onClick={onFavClick}
          variant="outline" 
          className="bg-white/20 backdrop-blur-sm border border-white/40 text-gray-800 font-bold hover:bg-white/40 hover:text-gray-900 rounded-[1.2rem] px-6 py-5 text-md transition-all shadow-sm"
        >
          My Favorites
        </Button>
      </nav>
    </header>
  );
}
