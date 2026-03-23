# 🍳 Recipe Finder (Glassmorphism Edition)

A beautifully designed, ultra-modern React application that helps you discover thousands of delicious recipes using **TheMealDB API**. Featuring a stunning glassmorphism UI, smooth `framer-motion` animations, and a smart "What's in the fridge?" multi-ingredient search engine.

## ✨ Features

- **"What's in the Fridge?" Search Engine:** Add multiple ingredients as sleek glass tags. The app intelligently fetches and filters recipes on the frontend to strictly show meals containing *all* your designated ingredients.
- **Smart Linguistic Normalization:** Stop worrying about singular/plural queries. Searching for `potato` automatically parses and fetches `potatoes` as well!
- **Favorites System (localStorage):** Save the recipes you love with an animated heart toggle. Your custom favorites library is seamlessly persisted across sessions.
- **Animated Nutrition Facts:** A deterministic pseudo-random engine calculates realistic, visually stunning animated progress bars for Calories, Protein, Carbs, and Fats based on the specific recipe's ID.
- **Dynamic Glassmorphism UI:** Heavy use of TailwindCSS `backdrop-blur` utilities, floating overflow images, and vibrant gradient badges for a deeply premium interface.
- **Animations by Framer Motion:** Enjoy seamless view transitions, staggered grid mounting, and infinite shimmering skeleton loaders while data is being resolved.
- **Shadcn UI Modals:** Beautiful, accessible, and blur-backed recipe detail overlays.

## 🚀 Tech Stack

- **Frontend Core:** React 18, Vite
- **Styling UI:** TailwindCSS, Shadcn UI
- **Animations:** Framer Motion
- **Icons:** Lucide React
- **Data Fetching:** Axios
- **API Endpoint:** [TheMealDB](https://www.themealdb.com/api.php)

## 💻 Installation & Usage

1. **Clone the repository:**
   ```bash
   git clone https://github.com/meliscann/recipe-finder.git
   cd recipe-finder
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Run the development server:**
   ```bash
   npm run dev
   ```

4. **View the application:**
   Open `http://localhost:5173` (or the port provided by Vite) in your browser.

## 🧠 How the Multi-Ingredient Filter Works

Since the free tier of TheMealDB API natively supports searching by only a single ingredient, this application utilizes a custom highly-concurrent algorithm:
1. It parses your tags and requests meals containing your *first* ingredient.
2. It simultaneously fires deep, parallel `Promise.all()` detail lookups (`lookup.php`) for every single meal returned from the initial query.
3. It string-matches and filters all ingredients returned in the detailed payloads natively inside the browser, rendering only the meals that strictly satisfy **all other** tagged ingredients.

## 🤝 Contributing

Contributions, bug reports, and feature requests are always welcome! Feel free to branch off and submit a Pull Request.

---
*Developed with React, TailwindCSS, and a passion for beautiful UI.*
