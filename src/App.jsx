import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Header } from './components/Header';
import { RecipeDetailModal } from './components/RecipeDetailModal';
import { Button } from '@/components/ui/button';
import { Search, Beef, Drumstick, Cake, Utensils, Heart, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const gridVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } },
  exit: { opacity: 0, transition: { duration: 0.2, ease: "easeIn" } }
};

const cardVariants = {
  hidden: { opacity: 0, y: 30 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
};

const getSearchVariations = (word) => {
  const w = word.trim().toLowerCase();
  if (!w) return [];
  
  const variations = new Set([w]);
  
  if (w.endsWith('es')) {
     variations.add(w.slice(0, -2)); 
     variations.add(w.slice(0, -1)); 
  } else if (w.endsWith('s')) {
     variations.add(w.slice(0, -1)); 
  } else {
     variations.add(w + 's');
     variations.add(w + 'es');
  }
  
  if (w === 'leaf') variations.add('leaves');
  if (w === 'leaves') variations.add('leaf');
  if (w === 'tomato') variations.add('tomatoes');
  if (w === 'potato') variations.add('potatoes');
  
  return Array.from(variations);
};

const decorImages = [
  { src: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=500&q=80', top: '-8%', left: '-5%', width: '28vw', transform: 'rotate(-5deg)' },
  { src: 'https://images.unsplash.com/photo-1596484552834-6a58f8b031b4?w=500&q=80', top: '2%', right: '-8%', width: '24vw', transform: 'rotate(12deg)' },
  { src: 'https://images.unsplash.com/photo-1550411294-8ef839e55711?w=500&q=80', bottom: '15%', left: '-5%', width: '25vw', transform: 'rotate(8deg)' },
  { src: 'https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=500&q=80', bottom: '5%', right: '-2%', width: '30vw', transform: 'rotate(-8deg)' },
  { src: 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=400&q=80', top: '45%', left: '-6%', width: '15vw', transform: 'rotate(25deg)' },
  { src: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&q=80', top: '35%', right: '-4%', width: '18vw', transform: 'rotate(-15deg)' },
];

const styleMapping = [
  { color: 'from-red-500 to-orange-600', Icon: Beef },
  { color: 'from-amber-400 to-yellow-600', Icon: Drumstick },
  { color: 'from-pink-400 to-rose-500', Icon: Cake },
  { color: 'from-orange-300 to-amber-500', Icon: Utensils },
];

function App() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Arama ve malzemeler için eklendi
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIngredients, setSelectedIngredients] = useState([]);

  const [recipes, setRecipes] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  // Favoriler için eklendi
  const [favorites, setFavorites] = useState(() => {
    const saved = localStorage.getItem('recipeFinderFavs');
    return saved ? JSON.parse(saved) : [];
  });
  const [showFavorites, setShowFavorites] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState(null);

  useEffect(() => {
    async function fetchCategories() {
      try {
        const response = await axios.get('https://www.themealdb.com/api/json/v1/1/categories.php');
        const data = response.data.categories.slice(0, 4);
        
        const mappedCategories = data.map((cat, index) => ({
          id: cat.idCategory,
          name: cat.strCategory,
          image: cat.strCategoryThumb,
          color: styleMapping[index] ? styleMapping[index].color : 'from-gray-400 to-gray-500',
          Icon: styleMapping[index] ? styleMapping[index].Icon : Utensils
        }));
        setCategories(mappedCategories);
      } catch (error) {
        console.error("API'den veriler çekilemedi:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchCategories();
  }, []);

  const handleSearch = async () => {
    // 1) Eğer inputta bir şeyler yazılı kaldıysa, önce onu etiketlere ekle
    let tagsToSearch = [...selectedIngredients];
    if (searchTerm.trim()) {
       tagsToSearch = [...tagsToSearch, searchTerm.trim()];
       setSelectedIngredients(tagsToSearch);
       setSearchTerm('');
    }

    if (tagsToSearch.length === 0) return;
    
    setIsSearching(true);
    setHasSearched(true);
    setShowFavorites(false); 

    try {
      const firstIngVariations = getSearchVariations(tagsToSearch[0]);
      
      // Tüm varyasyonlar için aynı anda ilk API isteğini at
      const initialPromises = firstIngVariations.map(variation => 
         axios.get(`https://www.themealdb.com/api/json/v1/1/filter.php?i=${variation}`).catch(() => ({ data: { meals: null } }))
      );
      const initialResponses = await Promise.all(initialPromises);
      
      let mealsMap = new Map();
      initialResponses.forEach(res => {
         if (res.data && res.data.meals) {
             res.data.meals.forEach(m => mealsMap.set(m.idMeal, m));
         }
      });
      
      let meals = Array.from(mealsMap.values());
      
      // Eğer malzemeden bulamazsa ve tek etiketse, ismine göre search at (fallback) - Tüm varyasyonlarla
      if (meals.length === 0 && tagsToSearch.length === 1) {
         const namePromises = firstIngVariations.map(variation => 
            axios.get(`https://www.themealdb.com/api/json/v1/1/search.php?s=${variation}`).catch(() => ({ data: { meals: null } }))
         );
         const nameResponses = await Promise.all(namePromises);
         nameResponses.forEach(res => {
            if (res.data && res.data.meals) {
                res.data.meals.forEach(m => mealsMap.set(m.idMeal, m));
            }
         });
         meals = Array.from(mealsMap.values());
      }

      // Frontend Multi-Ingredient Filtering
      if (meals.length > 0 && tagsToSearch.length > 1) {
         // Diğer tüm elementlerin de varyasyonlarını alıyoruz
         const otherIngsVariationsList = tagsToSearch.slice(1).map(i => getSearchVariations(i));
         setIsSearching(true);
         
         // Her bir yemeğin detaylarını paralel olarak çekiyoruz
         const detailedMealsPromises = meals.map(meal => 
            axios.get(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${meal.idMeal}`)
         );
         
         const detailedResponses = await Promise.all(detailedMealsPromises);
         const fullMeals = detailedResponses.map(res => res.data.meals ? res.data.meals[0] : null).filter(Boolean);

         meals = fullMeals.filter(meal => {
            const mealIngredients = [];
            for (let i = 1; i <= 20; i++) {
               const ing = meal[`strIngredient${i}`];
               if (ing && ing.trim()) mealIngredients.push(ing.toLowerCase().trim());
            }
            // Yemek içinde diğer aranılan etiketlerin varyasyonlarından en az biri var mı kontrol et
            return otherIngsVariationsList.every(variationsList => 
               mealIngredients.some(mi => 
                  variationsList.some(v => mi.includes(v) || v.includes(mi))
               )
            );
         });
      }

      setRecipes(meals);
    } catch (error) {
      console.error("Arama hatası:", error);
      setRecipes([]);
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    // Eğer tüm etiketler silindiyse formata geri dön
    if (selectedIngredients.length === 0 && searchTerm === '') {
      setHasSearched(false);
      setRecipes([]);
    }
  }, [selectedIngredients, searchTerm]);

  const handleCategorySearch = async (cName) => {
    setIsSearching(true);
    setHasSearched(true);
    setShowFavorites(false);
    try {
      const response = await axios.get(`https://www.themealdb.com/api/json/v1/1/filter.php?c=${cName}`);
      setRecipes(response.data.meals || []);
    } catch (error) {
      console.error("Kategori arama hatası:", error);
      setRecipes([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (searchTerm.trim()) {
        setSelectedIngredients([...selectedIngredients, searchTerm.trim()]);
        setSearchTerm('');
      } else if (selectedIngredients.length > 0) {
        // Eğer input boşsa ama etiketler varsa direkt arama yap
        handleSearch();
      }
    }
  };

  const removeIngredient = (idx) => {
    setSelectedIngredients(selectedIngredients.filter((_, i) => i !== idx));
  };

  const toggleFavorite = (recipeObj, e) => {
    e.stopPropagation(); // Buton click'in event bubling'ini engelle
    const isFav = favorites.find(fav => fav.idMeal === recipeObj.idMeal);
    let updatedFavs;
    if (isFav) {
      updatedFavs = favorites.filter(fav => fav.idMeal !== recipeObj.idMeal);
    } else {
      updatedFavs = [...favorites, recipeObj];
    }
    setFavorites(updatedFavs);
    localStorage.setItem('recipeFinderFavs', JSON.stringify(updatedFavs));
  };
  
  const handleShowFavorites = () => {
    setShowFavorites(!showFavorites);
    if (!showFavorites) {
      // Favorilere geçerken search form'u kapatmaya gerek yok ama ekranda tarifler favoriler olsun
    }
  };

  // Hangi liste render edilecek?
  let displayList = [];
  if (showFavorites) {
    displayList = favorites;
  } else if (hasSearched) {
    displayList = recipes;
  } else {
    displayList = categories;
  }

  const getGridTitle = () => {
    if (showFavorites) return 'YOUR FAVORITE RECIPES';
    if (hasSearched) return isSearching ? 'SEARCHING RECIPES...' : recipes.length > 0 ? `FOUND RECIPES (${recipes.length})` : 'NO RECIPE FOUND';
    return 'RECIPES WAITING TO BE DISCOVERED';
  };

  return (
    <div className="relative min-h-[100dvh] bg-[#FDFBF7] flex flex-col items-center p-2 sm:p-4 md:p-6 font-sans overflow-x-hidden">
      
      {/* Background Decor Images */}
      {decorImages.map((img, i) => (
        <img 
          key={i}
          src={img.src}
          className="fixed object-cover opacity-80 drop-shadow-2xl rounded-[3rem] -z-0 pointer-events-none"
          style={{
            top: img.top,
            left: img.left,
            right: img.right,
            bottom: img.bottom,
            width: img.width,
            transform: img.transform,
          }}
          alt=""
        />
      ))}

      {/* Main Glass Panel */}
      <div className="relative w-full max-w-7xl min-h-[92vh] h-auto bg-white/20 backdrop-blur-2xl border border-white/50 rounded-[2.5rem] shadow-[0_8px_40px_rgba(0,0,0,0.06)] flex flex-col z-10 my-2 md:my-4 pb-6">
        
        <Header onFavClick={handleShowFavorites} />

        <main className="flex-1 flex flex-col items-center px-4 md:px-12 w-full mt-2">
          
          {/* Grid Başlığı ve Kategoriler / Arama Sonuçları */}
          <div className="mt-4 mb-2 flex flex-col items-center w-full z-20">
            <h2 className="text-lg md:text-xl font-extrabold text-[#2A3423] drop-shadow-sm tracking-widest uppercase mb-2 md:mb-4 text-center">
              {getGridTitle()}
            </h2>
            
            <AnimatePresence mode="wait">
              {loading || isSearching ? (
                /* SKELETON / LOADING STATE */
                <motion.div 
                  key="skeleton-grid"
                  variants={gridVariants}
                  initial="hidden"
                  animate="show"
                  exit="exit"
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-14 md:gap-y-16 w-full max-w-6xl mt-12 md:mt-16 mb-4"
                >
                  {[1, 2, 3, 4].map(idx => (
                    <motion.div 
                      key={idx} 
                      variants={cardVariants}
                      className="relative backdrop-blur-xl bg-white/30 border border-white/50 rounded-3xl p-5 flex flex-col items-center justify-end h-56"
                    >
                      <motion.div 
                        animate={{ opacity: [0.3, 0.7, 0.3] }} 
                        transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                        className="absolute -top-12 md:-top-16 w-32 h-32 bg-white/40 border border-white/20 rounded-full shadow-lg"
                      />
                      <div className="w-full mt-auto flex flex-col items-center gap-4">
                        <div className="flex items-center gap-3">
                          <motion.div animate={{ opacity: [0.3, 0.7, 0.3] }} transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut", delay: 0.2 }} className="w-8 h-8 rounded-full bg-white/50"></motion.div>
                          <motion.div animate={{ opacity: [0.3, 0.7, 0.3] }} transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut", delay: 0.3 }} className="h-5 w-28 bg-white/50 rounded-md"></motion.div>
                        </div>
                        <motion.div animate={{ opacity: [0.3, 0.7, 0.3] }} transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut", delay: 0.4 }} className="w-full h-10 bg-white/50 rounded-xl"></motion.div>
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              ) : (
                /* REAL FETCHED CONTENT OR SEARCH RESULTS OR FAVORITES */
                <motion.div 
                  key={showFavorites ? "favorites-grid" : hasSearched ? "search-grid" : "categories-grid"}
                  variants={gridVariants}
                  initial="hidden"
                  animate="show"
                  exit="exit"
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-14 md:gap-y-16 w-full max-w-6xl mt-12 md:mt-16 mb-4"
                >
                  {displayList.map((item, index) => {
                    
                    const isCategoriesActive = !showFavorites && !hasSearched;
                    const itemId = isCategoriesActive ? item.id : item.idMeal;
                    
                    // Use ID to assign pseudorandom icons to recipes, instead of index.
                    const styleIndex = isCategoriesActive ? index : ((parseInt(itemId) || 0) % styleMapping.length);
                    
                    const colorClass = isCategoriesActive ? item.color : styleMapping[styleIndex].color;
                    const IconComp = isCategoriesActive ? item.Icon : styleMapping[styleIndex].Icon;
                    
                    const itemName = isCategoriesActive ? item.name : item.strMeal;
                    const itemImage = isCategoriesActive ? item.image : item.strMealThumb;

                    const isFav = favorites.some(fav => fav.idMeal === itemId);
                    
                    const recipeObj = {
                      idMeal: itemId,
                      strMeal: itemName,
                      strMealThumb: itemImage
                    };

                    return (
                      <motion.div 
                        key={itemId} 
                        variants={cardVariants}
                        className="group relative backdrop-blur-xl bg-white/30 border border-white/50 rounded-3xl p-5 flex flex-col items-center justify-end h-56 transition-[box-shadow,background-color] duration-300 hover:bg-white/40 hover:shadow-[0_8px_30px_rgba(0,0,0,0.08)] cursor-pointer"
                      >
                        
                        {/* Dışarı Taşan Görsel Hover */}
                        <div className="absolute -top-12 md:-top-16 w-32 h-32 drop-shadow-2xl transition-transform duration-500 group-hover:rotate-3 group-hover:scale-110">
                          <img src={itemImage} alt={itemName} className="w-full h-full object-cover rounded-full filter drop-shadow-[0_10px_10px_rgba(0,0,0,0.15)] bg-white/20 backdrop-blur-md" />
                        </div>

                        <div className="w-full mt-auto flex flex-col items-center gap-4">
                          <div className={`flex items-center justify-center w-full ${isCategoriesActive ? 'gap-2' : 'px-1'}`}>
                            {isCategoriesActive && (
                              <div className={`flex-shrink-0 p-1.5 rounded-full bg-gradient-to-br ${colorClass} text-white shadow-md shadow-black/5`}>
                                <IconComp className="w-4 h-4" />
                              </div>
                            )}
                            <h3 className="text-gray-800 text-base font-extrabold drop-shadow-sm tracking-tight text-center line-clamp-2 leading-snug">
                              {itemName}
                            </h3>
                          </div>
                          
                          <div className="w-full flex items-center gap-2 relative z-10">
                            <Button 
                              onClick={(e) => {
                                e.stopPropagation();
                                if (isCategoriesActive) {
                                  setSearchTerm(item.name);
                                  handleCategorySearch(item.name);
                                } else {
                                  setSelectedRecipe({ id: itemId, colorClass });
                                }
                              }} 
                              variant="ghost" 
                              className="flex-1 rounded-xl bg-white/50 text-gray-800 border border-white/70 hover:bg-white/70 hover:text-gray-900 transition-all shadow-sm font-bold text-sm h-10"
                            >
                              View Recipe
                            </Button>
                            <Button  
                              onClick={(e) => toggleFavorite(recipeObj, e)}
                              variant="ghost" 
                              className="w-10 h-10 rounded-xl bg-white/50 border border-white/70 hover:bg-white/70 flex items-center justify-center p-0 transition-all shadow-sm shrink-0"
                            >
                              <Heart className={`w-5 h-5 transition-all ${isFav ? 'fill-red-500 text-red-500' : 'text-gray-600'}`} />
                            </Button>
                          </div>
                        </div>

                      </motion.div>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
          {/* Center Search Blob */}
          <div className="w-full max-w-4xl bg-white/30 backdrop-blur-3xl border border-white/60 p-8 md:p-10 rounded-[2rem] shadow-2xl shadow-black/5 flex flex-col items-center text-center z-20 transition-all mt-4 mb-6 relative">
            
            {showFavorites && (
              <div className="absolute -top-4 bg-white/40 backdrop-blur-xl border border-white/70 px-5 py-1.5 rounded-full shadow-lg">
                <span className="text-gray-800 font-bold text-xs tracking-wide">Showing Your Favorite Recipes</span>
              </div>
            )}

            <h1 className="text-4xl md:text-5xl font-extrabold text-[#2A3423] mb-3 drop-shadow-sm tracking-tight leading-tight">
              What should I cook today?
            </h1>
            <p className="text-gray-700 font-medium text-base md:text-lg mb-6 max-w-xl leading-relaxed">
              Discover thousands of delicious recipes instantly with the ingredients you have at home or by the meal name.
            </p>
            
            <div className="w-full max-w-3xl relative flex items-center bg-white/60 backdrop-blur-xl border border-white/80 rounded-full p-2.5 shadow-lg focus-within:shadow-xl transition-all">
              <Search className="absolute left-6 text-gray-500 h-6 w-6" />
              <input 
                type="text" 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Enter an ingredient and press Enter..." 
                className="w-full bg-transparent border-none outline-none pl-14 pr-4 h-14 text-gray-800 placeholder:text-gray-500 text-lg md:text-xl font-medium"
              />
              <Button onClick={() => handleSearch()} disabled={isSearching} size="lg" className="rounded-full bg-gradient-to-r from-orange-500 to-orange-400 hover:from-orange-600 hover:to-orange-500 text-white font-bold px-8 md:px-10 h-14 text-lg shadow-md transition-transform hover:scale-105">
                {isSearching ? 'Searching...' : 'Find Recipe'}
              </Button>
            </div>
            
            {/* Ingredients Tags Area */}
            <div className="flex flex-wrap items-center justify-center gap-2 mt-5 w-full max-w-3xl min-h-[36px]">
              <AnimatePresence>
                {selectedIngredients.map((ing, idx) => (
                  <motion.div 
                    key={`${ing}-${idx}`}
                    initial={{ opacity: 0, scale: 0.8, y: -10 }} 
                    animate={{ opacity: 1, scale: 1, y: 0 }} 
                    exit={{ opacity: 0, scale: 0.5, y: 10 }} 
                    className="flex items-center gap-2 px-5 py-2.5 bg-white/20 backdrop-blur-md border border-white/50 rounded-full shadow-lg"
                  >
                    <span className="text-gray-800 font-extrabold tracking-wide drop-shadow-sm text-md">{ing}</span>
                    <button 
                      onClick={() => removeIngredient(idx)}
                      className="text-gray-500 hover:text-rose-500 transition-colors bg-white/30 w-6 h-6 flex items-center justify-center rounded-full hover:bg-white/50 shadow-sm"
                    >
                      <X className="w-4 h-4" strokeWidth={3} />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

          </div>
          
        </main>
      </div>
      
      {/* Detay Modalı */}
      <RecipeDetailModal 
        isOpen={!!selectedRecipe} 
        onClose={() => setSelectedRecipe(null)} 
        recipeId={selectedRecipe?.id}
        colorClass={selectedRecipe?.colorClass}
      />
    </div>
  );
}

export default App;
