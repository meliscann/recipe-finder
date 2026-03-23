import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { motion } from 'framer-motion';

const generateNutrition = (idStr) => {
  let seed = 0;
  if(idStr) {
    for (let i = 0; i < idStr.length; i++) {
        seed += idStr.charCodeAt(i);
    }
  }
  
  const pseudoRandom = (min, max, offset) => {
      const x = Math.sin(seed + offset) * 10000;
      const rand = x - Math.floor(x);
      return Math.floor(rand * (max - min + 1)) + min;
  }

  return {
    calories: pseudoRandom(300, 800, 1),
    protein: pseudoRandom(15, 60, 2),
    carbs: pseudoRandom(20, 100, 3),
    fat: pseudoRandom(10, 45, 4)
  };
};

const ProgressBar = ({ label, value, max, unit, colorClass }) => {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100));
  
  return (
    <div className="flex flex-col gap-2 w-full">
      <div className="flex justify-between items-center text-sm font-bold text-white drop-shadow-sm">
        <span className="tracking-wide uppercase opacity-90">{label}</span>
        <span>{value}{unit}</span>
      </div>
      <div className="h-2.5 w-full bg-black/40 rounded-full overflow-hidden shadow-inner border border-white/10">
        <motion.div 
           initial={{ width: 0 }}
           animate={{ width: `${percentage}%` }}
           transition={{ duration: 1.2, ease: "easeOut", delay: 0.2 }}
           className={`h-full rounded-full bg-gradient-to-r ${colorClass}`}
        />
      </div>
    </div>
  );
};

export function RecipeDetailModal({ isOpen, onClose, recipeId, colorClass }) {
  const [recipeDetails, setRecipeDetails] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen && recipeId) {
      setLoading(true);
      axios.get(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${recipeId}`)
        .then(res => {
          setRecipeDetails(res.data.meals ? res.data.meals[0] : null);
        })
        .catch(err => console.error("Detay hatası:", err))
        .finally(() => setLoading(false));
    } else {
      setRecipeDetails(null);
    }
  }, [isOpen, recipeId]);

  const ingredients = [];
  if (recipeDetails) {
    for (let i = 1; i <= 20; i++) {
      const ing = recipeDetails[`strIngredient${i}`];
      const msr = recipeDetails[`strMeasure${i}`];
      if (ing && ing.trim()) {
        ingredients.push(`${msr} ${ing}`.trim());
      }
    }
  }

  // Kategorinin rengi (eğer yoksa varsayılan turuncu/pembe)
  const badgeColor = colorClass || "from-orange-400 to-rose-400";
  
  const nutrition = generateNutrition(recipeId);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      {/* Shadcn Modal Container - Güçlü buzlu cam efekti */}
      <DialogContent className="sm:max-w-2xl lg:max-w-4xl w-[95vw] h-[85vh] md:h-[80vh] p-0 overflow-hidden bg-white/10 backdrop-blur-2xl border border-white/20 shadow-2xl rounded-[2.5rem] flex flex-col text-white">
        
        <DialogHeader className="hidden">
          <DialogTitle>{recipeDetails?.strMeal || "Recipe Detail"}</DialogTitle>
          <DialogDescription>Recipe details and ingredients</DialogDescription>
        </DialogHeader>

        {loading ? (
           <div className="w-full h-[60vh] flex flex-col items-center justify-center">
             <div className="w-16 h-16 border-4 border-white/40 border-t-white rounded-full animate-spin"></div>
             <p className="text-white mt-6 font-bold text-xl drop-shadow-md">Loading Details...</p>
           </div>
        ) : !recipeDetails ? (
           <div className="w-full h-[60vh] flex flex-col items-center justify-center">
             <p className="text-white font-bold text-2xl drop-shadow-md">Recipe not found.</p>
           </div>
        ) : (
           <div className="w-full h-full flex flex-col overflow-y-auto overflow-x-hidden relative">
             {/* Dev Yemek Resmi ve Başlığı */}
             <div className="relative w-full h-72 md:h-96 shrink-0 border-b border-white/20">
               <img 
                 src={recipeDetails.strMealThumb} 
                 alt={recipeDetails.strMeal} 
                 className="w-full h-full object-cover" 
               />
               <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent"></div>
               <h2 className="absolute bottom-6 left-6 md:left-10 text-4xl md:text-6xl font-extrabold text-white drop-shadow-lg tracking-tight pr-10">
                 {recipeDetails.strMeal}
               </h2>
             </div>
             
             {/* İçerik: Malzemeler ve Yapılışı */}
             <div className="p-6 md:p-10 flex flex-col gap-10">
               
               {/* Ingredients */}
               <div>
                 <h3 className="text-2xl md:text-3xl font-extrabold mb-6 text-white drop-shadow-md tracking-wide">
                   INGREDIENTS
                 </h3>
                 <div className="flex flex-wrap gap-3">
                    {ingredients.map((item, idx) => (
                       <span 
                         key={idx} 
                         className={`px-5 py-2.5 bg-gradient-to-r ${badgeColor} text-white font-bold text-sm md:text-base rounded-full shadow-[0_0_15px_rgba(255,255,255,0.2)] border border-white/30 tracking-wide hover:scale-105 transition-transform`}
                       >
                          {item}
                       </span>
                    ))}
                 </div>
               </div>

               {/* Nutrition Facts */}
               <div>
                 <h3 className="text-2xl md:text-3xl font-extrabold mb-6 text-white drop-shadow-md tracking-wide">
                   NUTRITION FACTS
                 </h3>
                 <div className="text-white/90 bg-black/20 backdrop-blur-3xl border border-white/20 p-6 md:p-8 rounded-[2rem] shadow-inner grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
                    <ProgressBar label="Calories" value={nutrition.calories} max={1000} unit=" kcal" colorClass="from-rose-500 to-pink-500" />
                    <ProgressBar label="Protein" value={nutrition.protein} max={100} unit="g" colorClass="from-emerald-400 to-teal-500" />
                    <ProgressBar label="Carbs" value={nutrition.carbs} max={150} unit="g" colorClass="from-blue-400 to-indigo-500" />
                    <ProgressBar label="Fat" value={nutrition.fat} max={100} unit="g" colorClass="from-amber-400 to-yellow-500" />
                 </div>
               </div>

               {/* Instructions */}
               <div className="mb-6">
                 <h3 className="text-2xl md:text-3xl font-extrabold mb-6 text-white drop-shadow-md tracking-wide">
                   INSTRUCTIONS
                 </h3>
                 <div className="text-white/90 bg-black/20 backdrop-blur-3xl border border-white/20 p-6 md:p-8 rounded-[2rem] leading-relaxed space-y-4 font-medium text-lg whitespace-pre-wrap shadow-inner">
                    {recipeDetails.strInstructions}
                 </div>
               </div>

             </div>
           </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
