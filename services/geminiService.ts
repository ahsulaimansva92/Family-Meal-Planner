
import { GoogleGenAI, Type } from "@google/genai";
import { DayPlan, MealOptions, MealIngredient } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const suggestIngredientsForMeal = async (mealName: string): Promise<MealIngredient[]> => {
  const prompt = `
    Suggest a comprehensive list of ingredients and their exact quantities for the Sri Lankan dish: "${mealName}".
    The quantities MUST be suitable for a single meal for a household of 5 people (3 adults and 2 children).
    
    CRITICAL: For each ingredient, also provide an "unitCost" which is the ESTIMATED CURRENT PRICE IN LKR per 1 unit of that measure (e.g. price per 1g, price per 1ml, or price per 1 unit).
    Base your prices on current Sri Lankan market trends (e.g. Chicken ~1300/kg so unitCost for 'g' is 1.3).

    Provide the output as a JSON array of objects with 'name', 'amount' (number), 'unit' (string like g, kg, ml, l, units), and 'unitCost' (number).
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING, description: 'Ingredient name' },
            amount: { type: Type.NUMBER, description: 'Numerical quantity' },
            unit: { type: Type.STRING, description: 'Unit of measurement' },
            unitCost: { type: Type.NUMBER, description: 'LKR price per 1 unit' }
          },
          required: ['name', 'amount', 'unit', 'unitCost']
        }
      }
    }
  });

  try {
    const text = response.text || "[]";
    return JSON.parse(text);
  } catch (error) {
    console.error("Failed to parse suggested ingredients:", error);
    return [];
  }
};

export const suggestBatchIngredients = async (mealNames: string[]): Promise<Record<string, MealIngredient[]>> => {
  const prompt = `
    ACT AS A SRI LANKAN CULINARY AND MARKET EXPERT.
    For each of the following dishes/combinations, suggest a complete ingredient list, portions for 5 people, AND current market prices.
    
    IMPORTANT: If a name contains multiple components (e.g. "Bathala + Pol Sambol + Katta Sambol"), provide ingredients for ALL parts.
    
    Dishes:
    ${mealNames.map(name => `- ${name}`).join('\n')}
    
    Return a JSON object where the keys are the EXACT dish names.
    Values are arrays of objects with 'name', 'amount' (number), 'unit' (string), and 'unitCost' (number - LKR price per 1 unit).
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      responseMimeType: 'application/json'
    }
  });

  try {
    const text = response.text || "{}";
    return JSON.parse(text);
  } catch (error) {
    console.error("Failed to parse batch ingredients:", error);
    return {};
  }
};

export const generateShoppingList = async (plans: DayPlan[], mealOptions: MealOptions) => {
  const allCategories: (keyof MealOptions)[] = [
    'breakfastCombos', 'lunchMains', 'lunchVeg1', 'lunchVeg2', 'lunchMeat', 'dinnerCombos'
  ];
  
  const masterDataStr = allCategories.map(cat => {
    return mealOptions[cat].map(item => {
      const ings = item.ingredients.map(i => `${i.amount}${i.unit} ${i.name} (UnitCost: ${i.unitCost || 0} LKR)`).join(', ');
      return `- ${item.name}: [${ings || 'No ingredients defined'}]`;
    }).join('\n');
  }).join('\n');

  const prompt = `
    ACT AS A HOUSEHOLD LOGISTICS AND PROCUREMENT EXPERT. 
    Calculate a consolidated grocery list for a Sri Lankan household for the following meal plan.

    MASTER MEAL LIBRARY (Truth Source with Prices):
    ${masterDataStr}

    MEAL PLAN:
    ${plans.map(p => `
      - ${p.day}: 
        Breakfast: ${p.breakfast}
        Lunch: ${p.lunch.main}, ${p.lunch.veg1}, ${p.lunch.veg2}, ${p.lunch.meat}
        Dinner: ${p.dinner}
    `).join('\n')}

    RULES:
    1. Consolidate identical ingredients.
    2. Sum the quantities.
    3. Carry over the "unitCost" (LKR per unit) from the Master Library.
    4. Provide the final list as a JSON array of objects with 'name', 'quantity' (number), 'unit' (string), and 'unitCost' (number).
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            quantity: { type: Type.NUMBER },
            unit: { type: Type.STRING },
            unitCost: { type: Type.NUMBER }
          },
          required: ['name', 'quantity', 'unit', 'unitCost']
        }
      }
    }
  });

  try {
    const text = response.text || "[]";
    return JSON.parse(text);
  } catch (error) {
    console.error("Failed to parse grocery list:", error);
    return [];
  }
};
