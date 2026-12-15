import { Macros, NutritionPer100g, ScannedFoodItem } from '../types';

/**
 * Curated USDA FoodData Central (SR Legacy & Foundation Foods) reference table.
 * All values are per 100 g edible portion. Zero LLM tokens, zero network latency.
 */
export const USDA_LOCAL_DB: NutritionPer100g[] = [
  // Proteins
  { name: 'Chicken breast, grilled', calories: 165, proteinG: 31.0, carbsG: 0, fatG: 3.6, fiberG: 0, source: 'usda_local', fdcId: '171477', aliases: ['chicken breast', 'grilled chicken', 'roasted chicken breast', 'chicken'] },
  { name: 'Chicken thigh, cooked', calories: 209, proteinG: 26.0, carbsG: 0, fatG: 10.9, fiberG: 0, source: 'usda_local', fdcId: '172385', aliases: ['chicken thigh', 'dark meat chicken'] },
  { name: 'Chicken, fried', calories: 246, proteinG: 22.0, carbsG: 9.2, fatG: 13.5, fiberG: 0.4, source: 'usda_local', fdcId: '171077', aliases: ['fried chicken', 'crispy chicken', 'chicken tenders', 'chicken nuggets'] },
  { name: 'Salmon, baked or grilled', calories: 206, proteinG: 22.1, carbsG: 0, fatG: 12.4, fiberG: 0, source: 'usda_local', fdcId: '175168', aliases: ['salmon', 'grilled salmon', 'baked salmon', 'atlantic salmon', 'salmon fillet'] },
  { name: 'Tuna, canned in water', calories: 116, proteinG: 25.5, carbsG: 0, fatG: 0.8, fiberG: 0, source: 'usda_local', fdcId: '171986', aliases: ['tuna', 'canned tuna', 'tuna salad base'] },
  { name: 'Shrimp, cooked', calories: 99, proteinG: 24.0, carbsG: 0.2, fatG: 0.3, fiberG: 0, source: 'usda_local', fdcId: '175180', aliases: ['shrimp', 'prawns', 'grilled shrimp'] },
  { name: 'Beef steak, sirloin, grilled', calories: 201, proteinG: 27.4, carbsG: 0, fatG: 9.4, fiberG: 0, source: 'usda_local', fdcId: '174036', aliases: ['steak', 'beef steak', 'sirloin', 'ribeye', 'beef'] },
  { name: 'Ground beef, 90% lean, cooked', calories: 217, proteinG: 26.1, carbsG: 0, fatG: 11.8, fiberG: 0, source: 'usda_local', fdcId: '171797', aliases: ['ground beef', 'beef patty', 'minced beef'] },
  { name: 'Turkey breast, roasted', calories: 135, proteinG: 30.1, carbsG: 0, fatG: 0.7, fiberG: 0, source: 'usda_local', fdcId: '171495', aliases: ['turkey', 'turkey breast', 'deli turkey'] },
  { name: 'Pork chop, lean, cooked', calories: 196, proteinG: 27.3, carbsG: 0, fatG: 8.9, fiberG: 0, source: 'usda_local', fdcId: '167820', aliases: ['pork', 'pork chop', 'pork tenderloin'] },
  { name: 'Bacon, pan-fried', calories: 541, proteinG: 37.0, carbsG: 1.4, fatG: 41.8, fiberG: 0, source: 'usda_local', fdcId: '168322', aliases: ['bacon', 'crispy bacon'] },
  { name: 'Egg, whole, boiled or poached', calories: 155, proteinG: 12.6, carbsG: 1.1, fatG: 10.6, fiberG: 0, source: 'usda_local', fdcId: '173424', aliases: ['egg', 'eggs', 'boiled egg', 'hard boiled egg', 'poached egg'] },
  { name: 'Egg, scrambled or fried', calories: 196, proteinG: 11.1, carbsG: 1.6, fatG: 15.8, fiberG: 0, source: 'usda_local', fdcId: '172187', aliases: ['scrambled eggs', 'fried egg', 'omelette', 'omelet'] },
  { name: 'Egg whites, cooked', calories: 52, proteinG: 10.9, carbsG: 0.7, fatG: 0.2, fiberG: 0, source: 'usda_local', fdcId: '172183', aliases: ['egg white', 'egg whites'] },
  { name: 'Tofu, firm, cooked', calories: 144, proteinG: 17.3, carbsG: 2.8, fatG: 8.7, fiberG: 2.3, source: 'usda_local', fdcId: '172475', aliases: ['tofu', 'firm tofu', 'pan fried tofu'] },
  { name: 'Paneer, Indian cottage cheese', calories: 265, proteinG: 18.3, carbsG: 1.2, fatG: 20.8, fiberG: 0, source: 'usda_local', aliases: ['paneer', 'cottage cheese cube'] },
  { name: 'Lentils, cooked', calories: 116, proteinG: 9.0, carbsG: 20.1, fatG: 0.4, fiberG: 7.9, source: 'usda_local', fdcId: '172421', aliases: ['lentils', 'dal', 'daal', 'red lentils'] },
  { name: 'Chickpeas, cooked', calories: 164, proteinG: 8.9, carbsG: 27.4, fatG: 2.6, fiberG: 7.6, source: 'usda_local', fdcId: '173757', aliases: ['chickpeas', 'garbanzo beans', 'chana'] },
  { name: 'Black beans, cooked', calories: 132, proteinG: 8.9, carbsG: 23.7, fatG: 0.5, fiberG: 8.7, source: 'usda_local', fdcId: '173735', aliases: ['black beans', 'beans', 'kidney beans', 'pinto beans'] },
  { name: 'Edamame, cooked', calories: 121, proteinG: 11.9, carbsG: 8.9, fatG: 5.2, fiberG: 5.2, source: 'usda_local', fdcId: '168411', aliases: ['edamame', 'soybeans'] },
  { name: 'Whey protein shake (mixed with water)', calories: 48, proteinG: 9.5, carbsG: 1.5, fatG: 0.6, fiberG: 0.2, source: 'usda_local', aliases: ['protein shake', 'whey shake'] },
  { name: 'Whey protein powder', calories: 390, proteinG: 78.0, carbsG: 8.0, fatG: 5.0, fiberG: 1.0, source: 'usda_local', aliases: ['protein powder', 'whey protein'] },

  // Grains, Breads & Starches
  { name: 'White rice, cooked', calories: 130, proteinG: 2.7, carbsG: 28.2, fatG: 0.3, fiberG: 0.4, source: 'usda_local', fdcId: '169756', aliases: ['white rice', 'rice', 'steamed rice', 'jasmine rice', 'basmati rice'] },
  { name: 'Brown rice, cooked', calories: 123, proteinG: 2.7, carbsG: 25.6, fatG: 1.0, fiberG: 1.6, source: 'usda_local', fdcId: '169704', aliases: ['brown rice', 'whole grain rice'] },
  { name: 'Fried rice', calories: 168, proteinG: 4.5, carbsG: 24.5, fatG: 5.8, fiberG: 1.2, source: 'usda_local', aliases: ['fried rice', 'egg fried rice', 'chicken fried rice'] },
  { name: 'Quinoa, cooked', calories: 120, proteinG: 4.4, carbsG: 21.3, fatG: 1.9, fiberG: 2.8, source: 'usda_local', fdcId: '168917', aliases: ['quinoa'] },
  { name: 'Oatmeal, cooked with water', calories: 71, proteinG: 2.5, carbsG: 12.0, fatG: 1.5, fiberG: 1.7, source: 'usda_local', fdcId: '173905', aliases: ['oatmeal', 'oats', 'cooked oats', 'porridge'] },
  { name: 'Pasta, cooked', calories: 158, proteinG: 5.8, carbsG: 30.9, fatG: 0.9, fiberG: 1.8, source: 'usda_local', fdcId: '168928', aliases: ['pasta', 'spaghetti', 'penne', 'macaroni', 'noodles'] },
  { name: 'Whole wheat bread', calories: 247, proteinG: 13.0, carbsG: 41.3, fatG: 3.4, fiberG: 6.0, source: 'usda_local', fdcId: '172688', aliases: ['whole wheat bread', 'toast', 'bread', 'sourdough bread', 'white bread'] },
  { name: 'Bagel, plain', calories: 257, proteinG: 10.0, carbsG: 50.5, fatG: 1.6, fiberG: 2.3, source: 'usda_local', fdcId: '172669', aliases: ['bagel'] },
  { name: 'Flour tortilla', calories: 312, proteinG: 8.7, carbsG: 51.6, fatG: 7.7, fiberG: 3.3, source: 'usda_local', fdcId: '175035', aliases: ['tortilla', 'wrap', 'burrito tortilla'] },
  { name: 'Naan bread', calories: 291, proteinG: 8.7, carbsG: 50.4, fatG: 5.7, fiberG: 2.0, source: 'usda_local', aliases: ['naan', 'garlic naan', 'butter naan'] },
  { name: 'Roti / chapati, whole wheat', calories: 297, proteinG: 9.8, carbsG: 53.0, fatG: 4.5, fiberG: 7.4, source: 'usda_local', aliases: ['roti', 'chapati', 'phulka', 'paratha'] },
  { name: 'Baked potato', calories: 93, proteinG: 2.5, carbsG: 21.2, fatG: 0.1, fiberG: 2.2, source: 'usda_local', fdcId: '170029', aliases: ['potato', 'baked potato', 'roasted potatoes', 'boiled potato'] },
  { name: 'Mashed potatoes', calories: 113, proteinG: 2.0, carbsG: 15.6, fatG: 4.7, fiberG: 1.5, source: 'usda_local', fdcId: '170032', aliases: ['mashed potato', 'mashed potatoes'] },
  { name: 'French fries', calories: 312, proteinG: 3.4, carbsG: 41.4, fatG: 14.7, fiberG: 3.8, source: 'usda_local', fdcId: '170698', aliases: ['french fries', 'fries', 'chips'] },
  { name: 'Sweet potato, baked', calories: 90, proteinG: 2.0, carbsG: 20.7, fatG: 0.2, fiberG: 3.3, source: 'usda_local', fdcId: '168483', aliases: ['sweet potato', 'roasted sweet potato', 'yam'] },
  { name: 'Pancakes, plain', calories: 227, proteinG: 6.4, carbsG: 28.3, fatG: 9.7, fiberG: 1.0, source: 'usda_local', fdcId: '175005', aliases: ['pancake', 'pancakes', 'waffle', 'waffles'] },
  { name: 'Croissant, butter', calories: 406, proteinG: 8.2, carbsG: 45.8, fatG: 21.0, fiberG: 2.6, source: 'usda_local', fdcId: '172711', aliases: ['croissant'] },

  // Vegetables
  { name: 'Broccoli, steamed', calories: 35, proteinG: 2.4, carbsG: 7.2, fatG: 0.4, fiberG: 3.3, source: 'usda_local', fdcId: '169967', aliases: ['broccoli', 'steamed broccoli', 'roasted broccoli'] },
  { name: 'Mixed green salad', calories: 17, proteinG: 1.5, carbsG: 3.1, fatG: 0.2, fiberG: 1.6, source: 'usda_local', fdcId: '169248', aliases: ['salad', 'mixed greens', 'lettuce', 'greens', 'arugula', 'romaine'] },
  { name: 'Spinach, raw or steamed', calories: 23, proteinG: 2.9, carbsG: 3.6, fatG: 0.4, fiberG: 2.2, source: 'usda_local', fdcId: '168462', aliases: ['spinach', 'sauteed spinach'] },
  { name: 'Asparagus, cooked', calories: 22, proteinG: 2.4, carbsG: 4.1, fatG: 0.2, fiberG: 2.0, source: 'usda_local', fdcId: '168390', aliases: ['asparagus', 'grilled asparagus'] },
  { name: 'Green beans, cooked', calories: 35, proteinG: 1.9, carbsG: 7.9, fatG: 0.3, fiberG: 3.2, source: 'usda_local', fdcId: '169142', aliases: ['green beans', 'string beans'] },
  { name: 'Carrots, raw or steamed', calories: 41, proteinG: 0.9, carbsG: 9.6, fatG: 0.2, fiberG: 2.8, source: 'usda_local', fdcId: '170393', aliases: ['carrot', 'carrots'] },
  { name: 'Tomato, fresh', calories: 18, proteinG: 0.9, carbsG: 3.9, fatG: 0.2, fiberG: 1.2, source: 'usda_local', fdcId: '170457', aliases: ['tomato', 'tomatoes', 'cherry tomatoes'] },
  { name: 'Cucumber, fresh', calories: 15, proteinG: 0.7, carbsG: 3.6, fatG: 0.1, fiberG: 0.5, source: 'usda_local', fdcId: '168409', aliases: ['cucumber', 'cucumbers'] },
  { name: 'Bell pepper', calories: 31, proteinG: 1.0, carbsG: 6.0, fatG: 0.3, fiberG: 2.1, source: 'usda_local', fdcId: '170108', aliases: ['bell pepper', 'red pepper', 'capsicum', 'peppers'] },
  { name: 'Sweet corn, cooked', calories: 96, proteinG: 3.4, carbsG: 21.0, fatG: 1.5, fiberG: 2.4, source: 'usda_local', fdcId: '169999', aliases: ['corn', 'sweet corn'] },
  { name: 'Mushrooms, cooked', calories: 28, proteinG: 2.2, carbsG: 5.3, fatG: 0.5, fiberG: 2.2, source: 'usda_local', fdcId: '169252', aliases: ['mushroom', 'mushrooms'] },
  { name: 'Zucchini, cooked', calories: 15, proteinG: 1.1, carbsG: 2.7, fatG: 0.4, fiberG: 1.0, source: 'usda_local', fdcId: '169292', aliases: ['zucchini', 'courgette'] },
  { name: 'Mixed roasted vegetables', calories: 65, proteinG: 2.1, carbsG: 9.5, fatG: 2.5, fiberG: 2.8, source: 'usda_local', aliases: ['roasted vegetables', 'mixed vegetables', 'stir fry vegetables', 'veggies'] },
  { name: 'Avocado', calories: 160, proteinG: 2.0, carbsG: 8.5, fatG: 14.7, fiberG: 6.7, source: 'usda_local', fdcId: '171705', aliases: ['avocado', 'sliced avocado'] },

  // Fruits
  { name: 'Banana', calories: 89, proteinG: 1.1, carbsG: 22.8, fatG: 0.3, fiberG: 2.6, source: 'usda_local', fdcId: '173944', aliases: ['banana'] },
  { name: 'Apple', calories: 52, proteinG: 0.3, carbsG: 13.8, fatG: 0.2, fiberG: 2.4, source: 'usda_local', fdcId: '171688', aliases: ['apple'] },
  { name: 'Blueberries', calories: 57, proteinG: 0.7, carbsG: 14.5, fatG: 0.3, fiberG: 2.4, source: 'usda_local', fdcId: '171711', aliases: ['blueberries', 'berries', 'mixed berries'] },
  { name: 'Strawberries', calories: 32, proteinG: 0.7, carbsG: 7.7, fatG: 0.3, fiberG: 2.0, source: 'usda_local', fdcId: '167762', aliases: ['strawberries', 'strawberry'] },
  { name: 'Orange', calories: 47, proteinG: 0.9, carbsG: 11.8, fatG: 0.1, fiberG: 2.4, source: 'usda_local', fdcId: '169097', aliases: ['orange'] },
  { name: 'Mango', calories: 60, proteinG: 0.8, carbsG: 15.0, fatG: 0.4, fiberG: 1.6, source: 'usda_local', fdcId: '169910', aliases: ['mango'] },
  { name: 'Grapes', calories: 69, proteinG: 0.7, carbsG: 18.1, fatG: 0.2, fiberG: 0.9, source: 'usda_local', fdcId: '174683', aliases: ['grapes'] },

  // Dairy & Nuts
  { name: 'Greek yogurt, plain, nonfat', calories: 59, proteinG: 10.2, carbsG: 3.6, fatG: 0.4, fiberG: 0, source: 'usda_local', fdcId: '170903', aliases: ['greek yogurt', 'yogurt', 'plain yogurt'] },
  { name: 'Greek yogurt, whole milk', calories: 97, proteinG: 9.0, carbsG: 4.0, fatG: 5.0, fiberG: 0, source: 'usda_local', fdcId: '171304', aliases: ['whole milk yogurt', 'full fat greek yogurt'] },
  { name: 'Cottage cheese, 2% milkfat', calories: 81, proteinG: 10.5, carbsG: 4.8, fatG: 2.3, fiberG: 0, source: 'usda_local', fdcId: '173417', aliases: ['cottage cheese'] },
  { name: 'Milk, 2% reduced fat', calories: 50, proteinG: 3.3, carbsG: 4.8, fatG: 2.0, fiberG: 0, source: 'usda_local', fdcId: '171265', aliases: ['milk', '2% milk', 'skim milk', 'whole milk'] },
  { name: 'Cheddar cheese', calories: 403, proteinG: 24.9, carbsG: 1.3, fatG: 33.1, fiberG: 0, source: 'usda_local', fdcId: '173414', aliases: ['cheddar', 'cheese', 'shredded cheese', 'cheese slice'] },
  { name: 'Mozzarella cheese', calories: 280, proteinG: 27.5, carbsG: 3.1, fatG: 17.1, fiberG: 0, source: 'usda_local', fdcId: '170845', aliases: ['mozzarella'] },
  { name: 'Parmesan cheese, grated', calories: 431, proteinG: 38.5, carbsG: 4.1, fatG: 28.6, fiberG: 0, source: 'usda_local', fdcId: '170848', aliases: ['parmesan', 'parmesan cheese'] },
  { name: 'Feta cheese', calories: 264, proteinG: 14.2, carbsG: 4.1, fatG: 21.3, fiberG: 0, source: 'usda_local', fdcId: '173420', aliases: ['feta', 'feta cheese'] },
  { name: 'Peanut butter', calories: 588, proteinG: 25.1, carbsG: 20.0, fatG: 50.4, fiberG: 6.0, source: 'usda_local', fdcId: '172470', aliases: ['peanut butter', 'almond butter'] },
  { name: 'Almonds', calories: 579, proteinG: 21.2, carbsG: 21.6, fatG: 49.9, fiberG: 12.5, source: 'usda_local', fdcId: '170567', aliases: ['almonds', 'nuts', 'mixed nuts'] },
  { name: 'Walnuts', calories: 654, proteinG: 15.2, carbsG: 13.7, fatG: 65.2, fiberG: 6.7, source: 'usda_local', fdcId: '170187', aliases: ['walnuts'] },
  { name: 'Granola', calories: 471, proteinG: 10.0, carbsG: 64.0, fatG: 20.0, fiberG: 7.0, source: 'usda_local', aliases: ['granola'] },

  // Hidden Calories: Oils, Butter, Sauces & Dressings (crucial for ~95% photo accuracy!)
  { name: 'Olive oil / cooking oil', calories: 884, proteinG: 0, carbsG: 0, fatG: 100.0, fiberG: 0, source: 'usda_local', fdcId: '171413', aliases: ['olive oil', 'cooking oil', 'vegetable oil', 'avocado oil', 'oil', 'oil sheen'] },
  { name: 'Butter', calories: 717, proteinG: 0.9, carbsG: 0.1, fatG: 81.1, fiberG: 0, source: 'usda_local', fdcId: '173410', aliases: ['butter', 'ghee', 'melted butter'] },
  { name: 'Mayonnaise', calories: 680, proteinG: 1.0, carbsG: 0.6, fatG: 75.0, fiberG: 0, source: 'usda_local', fdcId: '171009', aliases: ['mayonnaise', 'mayo', 'aioli'] },
  { name: 'Ranch / creamy salad dressing', calories: 430, proteinG: 1.3, carbsG: 6.0, fatG: 45.0, fiberG: 0, source: 'usda_local', fdcId: '173590', aliases: ['ranch', 'ranch dressing', 'caesar dressing', 'creamy dressing'] },
  { name: 'Vinaigrette dressing', calories: 290, proteinG: 0.2, carbsG: 8.0, fatG: 29.0, fiberG: 0, source: 'usda_local', aliases: ['vinaigrette', 'balsamic vinaigrette', 'salad dressing', 'italian dressing'] },
  { name: 'Pesto sauce', calories: 420, proteinG: 4.5, carbsG: 6.0, fatG: 42.0, fiberG: 1.5, source: 'usda_local', aliases: ['pesto', 'basil pesto'] },
  { name: 'Hummus', calories: 166, proteinG: 7.9, carbsG: 14.3, fatG: 9.6, fiberG: 6.0, source: 'usda_local', fdcId: '174289', aliases: ['hummus'] },
  { name: 'Guacamole', calories: 157, proteinG: 2.0, carbsG: 8.5, fatG: 14.3, fiberG: 6.7, source: 'usda_local', aliases: ['guacamole', 'guac'] },
  { name: 'Salsa', calories: 36, proteinG: 1.5, carbsG: 7.0, fatG: 0.2, fiberG: 1.4, source: 'usda_local', fdcId: '169074', aliases: ['salsa', 'pico de gallo'] },
  { name: 'Tomato marinara sauce', calories: 58, proteinG: 1.6, carbsG: 8.5, fatG: 1.9, fiberG: 1.8, source: 'usda_local', fdcId: '171184', aliases: ['marinara', 'tomato sauce', 'pasta sauce'] },
  { name: 'Alfredo / cream sauce', calories: 185, proteinG: 3.5, carbsG: 5.5, fatG: 16.5, fiberG: 0.2, source: 'usda_local', aliases: ['alfredo', 'alfredo sauce', 'cream sauce'] },
  { name: 'Teriyaki / glaze sauce', calories: 115, proteinG: 3.5, carbsG: 24.0, fatG: 0.2, fiberG: 0.1, source: 'usda_local', aliases: ['teriyaki', 'teriyaki sauce', 'bbq sauce', 'barbecue sauce'] },
  { name: 'Ketchup', calories: 112, proteinG: 1.7, carbsG: 25.8, fatG: 0.1, fiberG: 0.3, source: 'usda_local', fdcId: '168556', aliases: ['ketchup'] },
  { name: 'Soy sauce', calories: 53, proteinG: 8.1, carbsG: 4.9, fatG: 0.6, fiberG: 0.8, source: 'usda_local', fdcId: '174277', aliases: ['soy sauce'] },
  { name: 'Honey / maple syrup', calories: 304, proteinG: 0.3, carbsG: 82.4, fatG: 0, fiberG: 0.2, source: 'usda_local', fdcId: '169640', aliases: ['honey', 'maple syrup', 'syrup'] },
  { name: 'Sour cream', calories: 198, proteinG: 2.4, carbsG: 4.6, fatG: 19.4, fiberG: 0, source: 'usda_local', fdcId: '173415', aliases: ['sour cream'] },

  // Common Composite Dishes & Drinks
  { name: 'Pizza, cheese', calories: 266, proteinG: 11.4, carbsG: 33.3, fatG: 9.7, fiberG: 2.3, source: 'usda_local', fdcId: '173292', aliases: ['cheese pizza', 'pizza', 'margherita pizza'] },
  { name: 'Pizza, pepperoni', calories: 298, proteinG: 13.0, carbsG: 31.8, fatG: 13.2, fiberG: 2.2, source: 'usda_local', fdcId: '173297', aliases: ['pepperoni pizza'] },
  { name: 'Cheeseburger', calories: 263, proteinG: 15.0, carbsG: 24.0, fatG: 12.0, fiberG: 1.3, source: 'usda_local', aliases: ['burger', 'cheeseburger', 'hamburger'] },
  { name: 'Sushi roll (California / salmon)', calories: 145, proteinG: 6.0, carbsG: 24.0, fatG: 2.8, fiberG: 1.2, source: 'usda_local', aliases: ['sushi', 'sushi roll', 'maki'] },
  { name: 'Chicken tikka masala', calories: 148, proteinG: 12.5, carbsG: 7.5, fatG: 7.8, fiberG: 1.2, source: 'usda_local', aliases: ['chicken tikka masala', 'butter chicken', 'chicken curry'] },
  { name: 'Ramen noodle soup', calories: 95, proteinG: 4.5, carbsG: 11.8, fatG: 3.3, fiberG: 0.8, source: 'usda_local', aliases: ['ramen', 'noodle soup', 'pho'] },
  { name: 'Burrito bowl (chicken, rice, beans)', calories: 142, proteinG: 9.8, carbsG: 16.5, fatG: 4.2, fiberG: 2.6, source: 'usda_local', aliases: ['burrito bowl', 'chipotle bowl', 'grain bowl'] },
  { name: 'Latte / cappuccino (whole or 2% milk)', calories: 42, proteinG: 2.6, carbsG: 4.1, fatG: 1.6, fiberG: 0, source: 'usda_local', aliases: ['latte', 'cappuccino', 'iced latte', 'coffee with milk'] },
  { name: 'Black coffee / tea (unsweetened)', calories: 2, proteinG: 0.1, carbsG: 0, fatG: 0, fiberG: 0, source: 'usda_local', aliases: ['coffee', 'black coffee', 'espresso', 'green tea', 'tea'] },
  { name: 'Orange juice', calories: 45, proteinG: 0.7, carbsG: 10.4, fatG: 0.2, fiberG: 0.2, source: 'usda_local', fdcId: '169098', aliases: ['orange juice', 'apple juice', 'fruit juice'] },
  { name: 'Soda / cola, regular', calories: 41, proteinG: 0, carbsG: 10.6, fatG: 0, fiberG: 0, source: 'usda_local', aliases: ['soda', 'cola', 'coke', 'soft drink'] },
];

// In-memory session cache (hydrated from AsyncStorage on app boot)
const nutritionCache = new Map<string, NutritionPer100g>();

export function normalizeFoodQuery(query: string): string {
  return query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function hydrateNutritionCache(entries: Record<string, NutritionPer100g>): void {
  for (const [key, value] of Object.entries(entries)) {
    nutritionCache.set(normalizeFoodQuery(key), value);
  }
}

export function exportNutritionCache(): Record<string, NutritionPer100g> {
  const out: Record<string, NutritionPer100g> = {};
  for (const [key, value] of nutritionCache.entries()) {
    out[key] = value;
  }
  return out;
}

export function clearNutritionCache(): void {
  nutritionCache.clear();
}

function tokenize(text: string): string[] {
  return normalizeFoodQuery(text)
    .split(' ')
    .filter(
      (w) =>
        w.length > 1 &&
        !['with', 'and', 'the', 'of', 'in', 'a', 'an', 'on', 'fresh', 'cooked'].includes(w)
    );
}

const GENERIC_CATEGORY_WORDS = new Set([
  'sauce',
  'dressing',
  'oil',
  'cheese',
  'bread',
  'salad',
  'soup',
  'bowl',
  'roll',
  'juice',
  'powder',
  'shake',
  'meat',
  'dish',
]);

/**
 * Scores similarity between a food query and a USDA local entry (0..1).
 */
function scoreMatch(query: string, entry: NutritionPer100g): number {
  const qNorm = normalizeFoodQuery(query);
  if (!qNorm) return 0;

  const candidates = [entry.name, ...(entry.aliases ?? [])].map(normalizeFoodQuery);

  for (const cand of candidates) {
    if (cand === qNorm) return 1.0;
  }

  let best = 0;
  const qTokens = tokenize(qNorm);
  if (qTokens.length === 0) return 0;

  for (const cand of candidates) {
    if (cand.includes(qNorm) || qNorm.includes(cand)) {
      const lengthRatio = Math.min(cand.length, qNorm.length) / Math.max(cand.length, qNorm.length);
      best = Math.max(best, 0.72 + 0.25 * lengthRatio);
    }

    const cTokens = tokenize(cand);
    if (cTokens.length === 0) continue;

    let overlap = 0;
    let specificOverlap = 0;
    for (const qt of qTokens) {
      if (cTokens.some((ct) => ct === qt || ct.startsWith(qt) || qt.startsWith(ct))) {
        overlap++;
        if (!GENERIC_CATEGORY_WORDS.has(qt)) {
          specificOverlap++;
        }
      }
    }
    const recall = overlap / qTokens.length;
    const precision = overlap / cTokens.length;
    if (recall > 0) {
      const f1 = (2 * recall * precision) / (recall + precision);
      // Prevent matching solely on a generic word like "sauce" or "salad"
      const penalty = specificOverlap === 0 ? 0.45 : 1.0;
      best = Math.max(best, f1 * 0.9 * penalty);
    }
  }

  return best;
}

/**
 * Instant, 0-token local lookup against the bundled USDA table + on-device cache.
 */
export function findLocalUsdaMatch(
  query: string,
  minScore = 0.62
): { entry: NutritionPer100g; score: number } | null {
  const norm = normalizeFoodQuery(query);
  if (!norm) return null;

  const cached = nutritionCache.get(norm);
  if (cached) {
    return { entry: cached, score: 1.0 };
  }

  let bestEntry: NutritionPer100g | null = null;
  let bestScore = 0;

  for (const entry of USDA_LOCAL_DB) {
    const score = scoreMatch(norm, entry);
    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  if (bestEntry && bestScore >= minScore) {
    return { entry: bestEntry, score: bestScore };
  }
  return null;
}

/**
 * Search local USDA foods for instant autocomplete (0 network, 0 tokens).
 */
export function searchLocalFoods(query: string, limit = 12): NutritionPer100g[] {
  const norm = normalizeFoodQuery(query);
  if (!norm) return USDA_LOCAL_DB.slice(0, limit);

  return USDA_LOCAL_DB.map((entry) => ({ entry, score: scoreMatch(norm, entry) }))
    .filter((r) => r.score >= 0.35)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((r) => r.entry);
}

/**
 * Queries the public USDA FoodData Central API (Foundation & SR Legacy datasets).
 * Uses free DEMO_KEY by default — zero LLM tokens.
 */
export async function searchUsdaFdcApi(
  query: string,
  apiKey?: string,
  limit = 5
): Promise<NutritionPer100g[]> {
  const key = apiKey?.trim() || 'DEMO_KEY';
  const url = `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${encodeURIComponent(
    key
  )}&query=${encodeURIComponent(query)}&pageSize=${limit}&dataType=${encodeURIComponent(
    'Foundation,SR Legacy,Survey (FNDDS)'
  )}`;

  try {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      foods?: Array<{
        fdcId?: number;
        description?: string;
        foodNutrients?: Array<{ nutrientNumber?: string; nutrientName?: string; value?: number }>;
      }>;
    };

    if (!Array.isArray(data.foods)) return [];

    const results: NutritionPer100g[] = [];
    for (const food of data.foods) {
      const nutrients = food.foodNutrients ?? [];
      const findVal = (nums: string[], fallbackName: string): number => {
        const byNum = nutrients.find((n) => n.nutrientNumber && nums.includes(n.nutrientNumber));
        if (byNum && typeof byNum.value === 'number') return byNum.value;
        const byName = nutrients.find((n) =>
          (n.nutrientName ?? '').toLowerCase().includes(fallbackName)
        );
        return typeof byName?.value === 'number' ? byName.value : 0;
      };

      const calories = Math.round(findVal(['208', '957', '958'], 'energy'));
      if (calories <= 0 && !food.description) continue;

      results.push({
        name: food.description || query,
        calories,
        proteinG: Math.round(findVal(['203'], 'protein') * 10) / 10,
        carbsG: Math.round(findVal(['205'], 'carbohydrate') * 10) / 10,
        fatG: Math.round(findVal(['204'], 'total lipid') * 10) / 10,
        fiberG: Math.round(findVal(['291'], 'fiber') * 10) / 10,
        source: 'usda_fdc',
        fdcId: food.fdcId ? String(food.fdcId) : undefined,
      });
    }
    return results;
  } catch {
    return [];
  }
}

/**
 * Queries the public Open Food Facts API (free, no key needed) for packaged or restaurant foods.
 */
export async function searchOpenFoodFactsApi(
  query: string,
  limit = 5
): Promise<NutritionPer100g[]> {
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
    query
  )}&search_simple=1&action=process&json=1&page_size=${limit}&fields=code,product_name,brands,nutriments`;

  try {
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'CalPalX/1.0 (https://github.com/CalPalX)',
      },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      products?: Array<{
        code?: string;
        product_name?: string;
        brands?: string;
        nutriments?: Record<string, number | string | undefined>;
      }>;
    };

    if (!Array.isArray(data.products)) return [];

    const results: NutritionPer100g[] = [];
    for (const p of data.products) {
      const n = p.nutriments;
      if (!n || !p.product_name) continue;
      const kcal = Number(n['energy-kcal_100g'] ?? 0);
      if (!Number.isFinite(kcal) || kcal <= 0) continue;

      const label = p.brands ? `${p.product_name} (${p.brands.split(',')[0].trim()})` : p.product_name;
      results.push({
        name: label,
        calories: Math.round(kcal),
        proteinG: Math.round(Number(n['proteins_100g'] ?? 0) * 10) / 10,
        carbsG: Math.round(Number(n['carbohydrates_100g'] ?? 0) * 10) / 10,
        fatG: Math.round(Number(n['fat_100g'] ?? 0) * 10) / 10,
        fiberG: Math.round(Number(n['fiber_100g'] ?? 0) * 10) / 10,
        source: 'open_food_facts',
        barcode: p.code,
      });
    }
    return results;
  } catch {
    return [];
  }
}

/**
 * Lookup a packaged food by barcode via Open Food Facts (0 LLM tokens, ~100% label accuracy).
 */
export async function lookupBarcodeOpenFoodFacts(barcode: string): Promise<NutritionPer100g | null> {
  const clean = barcode.replace(/[^0-9]/g, '');
  if (clean.length < 8) return null;

  const cacheKey = `barcode:${clean}`;
  const cached = nutritionCache.get(cacheKey);
  if (cached) return cached;

  try {
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${clean}.json?fields=code,product_name,brands,nutriments`,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'CalPalX/1.0',
        },
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      status?: number;
      product?: {
        code?: string;
        product_name?: string;
        brands?: string;
        nutriments?: Record<string, number | string | undefined>;
      };
    };

    if (data.status !== 1 || !data.product?.nutriments) return null;
    const p = data.product;
    const n = p.nutriments!;
    const kcal = Number(n['energy-kcal_100g'] ?? 0);
    if (!Number.isFinite(kcal) || kcal <= 0) return null;

    const entry: NutritionPer100g = {
      name: p.brands ? `${p.product_name ?? 'Packaged food'} (${p.brands.split(',')[0].trim()})` : p.product_name ?? `Barcode ${clean}`,
      calories: Math.round(kcal),
      proteinG: Math.round(Number(n['proteins_100g'] ?? 0) * 10) / 10,
      carbsG: Math.round(Number(n['carbohydrates_100g'] ?? 0) * 10) / 10,
      fatG: Math.round(Number(n['fat_100g'] ?? 0) * 10) / 10,
      fiberG: Math.round(Number(n['fiber_100g'] ?? 0) * 10) / 10,
      source: 'open_food_facts',
      barcode: clean,
    };

    nutritionCache.set(cacheKey, entry);
    return entry;
  } catch {
    return null;
  }
}

/**
 * Grounds a detected food name against authoritative public nutrition datasets:
 * 1) On-device cache + curated USDA local table (0 ms, 0 network)
 * 2) USDA FoodData Central public API (Foundation / SR Legacy)
 * 3) Open Food Facts public API
 * 4) LLM fallback kcal/100g only if all public lookups miss
 */
export async function groundFoodNutrition(
  foodName: string,
  options?: {
    usdaApiKey?: string;
    fallbackKcalPer100g?: number;
    allowNetwork?: boolean;
  }
): Promise<{ per100g: NutritionPer100g; matchScore: number }> {
  const norm = normalizeFoodQuery(foodName);
  const local = findLocalUsdaMatch(norm, 0.65);
  if (local) {
    return { per100g: local.entry, matchScore: local.score };
  }

  const allowNetwork = options?.allowNetwork ?? true;
  if (allowNetwork && norm) {
    const usdaResults = await searchUsdaFdcApi(foodName, options?.usdaApiKey, 3);
    if (usdaResults.length > 0) {
      const top = usdaResults[0];
      nutritionCache.set(norm, top);
      return { per100g: top, matchScore: 0.9 };
    }

    const offResults = await searchOpenFoodFactsApi(foodName, 3);
    if (offResults.length > 0) {
      const top = offResults[0];
      nutritionCache.set(norm, top);
      return { per100g: top, matchScore: 0.85 };
    }
  }

  const estKcal = Math.max(5, Math.min(900, Math.round(options?.fallbackKcalPer100g ?? 150)));
  return {
    per100g: {
      name: foodName,
      calories: estKcal,
      proteinG: Math.round(((estKcal * 0.2) / 4) * 10) / 10,
      carbsG: Math.round(((estKcal * 0.45) / 4) * 10) / 10,
      fatG: Math.round(((estKcal * 0.35) / 9) * 10) / 10,
      fiberG: 1.5,
      source: 'llm_fallback',
    },
    matchScore: 0.5,
  };
}

/**
 * Deterministic calorie & macro calculation from per-100g nutrition and portion weight in grams.
 */
export function computeItemNutrition(
  per100g: NutritionPer100g,
  grams: number
): { calories: number; macros: Macros } {
  const safeGrams = Math.max(0, grams);
  const factor = safeGrams / 100;
  return {
    calories: Math.round(per100g.calories * factor),
    macros: {
      proteinG: Math.round(per100g.proteinG * factor * 10) / 10,
      carbsG: Math.round(per100g.carbsG * factor * 10) / 10,
      fatG: Math.round(per100g.fatG * factor * 10) / 10,
      fiberG: Math.round(per100g.fiberG * factor * 10) / 10,
    },
  };
}

/**
 * Helper to create a ScannedFoodItem from a NutritionPer100g entry and weight in grams.
 */
export function buildScannedFoodItem(params: {
  id: string;
  name: string;
  grams: number;
  per100g: NutritionPer100g;
  prepMethod?: string;
  isHiddenCalorie?: boolean;
  confidence?: number;
}): ScannedFoodItem {
  const { calories, macros } = computeItemNutrition(params.per100g, params.grams);
  return {
    id: params.id,
    name: params.name,
    matchedName: params.per100g.name,
    grams: Math.round(params.grams),
    prepMethod: params.prepMethod,
    isHiddenCalorie: params.isHiddenCalorie,
    confidence: params.confidence ?? 0.92,
    source: params.per100g.source,
    per100g: params.per100g,
    calories,
    macros,
  };
}

export function recalcItemGrams(item: ScannedFoodItem, newGrams: number): ScannedFoodItem {
  const clamped = Math.max(0, Math.round(newGrams));
  const { calories, macros } = computeItemNutrition(item.per100g, clamped);
  return {
    ...item,
    grams: clamped,
    calories,
    macros,
  };
}

export function sumMealTotals(items: ScannedFoodItem[]): {
  totalCalories: number;
  totalMacros: Macros;
  groundedRatio: number;
} {
  let totalCalories = 0;
  let groundedCalories = 0;
  const totalMacros: Macros = { proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0 };

  for (const item of items) {
    totalCalories += item.calories;
    if (item.source !== 'llm_fallback') {
      groundedCalories += item.calories;
    }
    totalMacros.proteinG += item.macros.proteinG;
    totalMacros.carbsG += item.macros.carbsG;
    totalMacros.fatG += item.macros.fatG;
    totalMacros.fiberG += item.macros.fiberG;
  }

  return {
    totalCalories: Math.round(totalCalories),
    totalMacros: {
      proteinG: Math.round(totalMacros.proteinG * 10) / 10,
      carbsG: Math.round(totalMacros.carbsG * 10) / 10,
      fatG: Math.round(totalMacros.fatG * 10) / 10,
      fiberG: Math.round(totalMacros.fiberG * 10) / 10,
    },
    groundedRatio: totalCalories > 0 ? Math.round((groundedCalories / totalCalories) * 100) / 100 : 1,
  };
}
