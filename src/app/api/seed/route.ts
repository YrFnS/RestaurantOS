import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function POST() {
  try {
    // Clear existing data
    await db.$transaction([
      db.payment.deleteMany(),
      db.orderItem.deleteMany(),
      db.order.deleteMany(),
      db.cashDrawerEntry.deleteMany(),
      db.timeEntry.deleteMany(),
      db.wasteLog.deleteMany(),
      db.purchaseOrderItem.deleteMany(),
      db.purchaseOrder.deleteMany(),
      db.recipeIngredient.deleteMany(),
      db.dynamicPricingItem.deleteMany(),
      db.dynamicPricing.deleteMany(),
      db.comboItem.deleteMany(),
      db.comboMeal.deleteMany(),
      db.modifier.deleteMany(),
      db.menuItem.deleteMany(),
      db.menuCategory.deleteMany(),
      db.reservation.deleteMany(),
      db.customer.deleteMany(),
      db.restaurantTable.deleteMany(),
      db.notification.deleteMany(),
      db.ingredient.deleteMany(),
      db.schedule.deleteMany(),
      db.employee.deleteMany(),
    ]);

    const employees = await Promise.all([
      db.employee.create({ data: { name: 'Admin User', pin: '1234', role: 'owner', hourlyWage: 35, email: 'admin@restaurant.com' } }),
      db.employee.create({ data: { name: 'Sarah Manager', pin: '5678', role: 'manager', hourlyWage: 28, email: 'sarah@restaurant.com' } }),
      db.employee.create({ data: { name: 'Mike Server', pin: '9012', role: 'server', hourlyWage: 15, email: 'mike@restaurant.com' } }),
      db.employee.create({ data: { name: 'Lisa Server', pin: '3456', role: 'server', hourlyWage: 15, email: 'lisa@restaurant.com' } }),
      db.employee.create({ data: { name: 'Chef Tony', pin: '7890', role: 'chef', hourlyWage: 22, email: 'tony@restaurant.com', kdsStation: 'grill' } }),
      db.employee.create({ data: { name: 'Chef Maria', pin: '2345', role: 'chef', hourlyWage: 22, email: 'maria@restaurant.com', kdsStation: 'prep' } }),
      db.employee.create({ data: { name: 'Bartender Joe', pin: '6789', role: 'bartender', hourlyWage: 18, email: 'joe@restaurant.com', kdsStation: 'bar' } }),
      db.employee.create({ data: { name: 'Carol Cashier', pin: '1111', role: 'cashier', hourlyWage: 16, email: 'carol@restaurant.com' } }),
      db.employee.create({ data: { name: 'Tom Host', pin: '2222', role: 'host', hourlyWage: 14, email: 'tom@restaurant.com' } }),
      db.employee.create({ data: { name: 'Expo Rick', pin: '3333', role: 'expeditor', hourlyWage: 20, email: 'rick@restaurant.com', kdsStation: 'all' } }),
    ]);

    const categories = await Promise.all([
      db.menuCategory.create({ data: { name: 'Appetizers', icon: '🥗', sortOrder: 0 } }),
      db.menuCategory.create({ data: { name: 'Main Course', icon: '🥩', sortOrder: 1 } }),
      db.menuCategory.create({ data: { name: 'Burgers & Sandwiches', icon: '🍔', sortOrder: 2 } }),
      db.menuCategory.create({ data: { name: 'Pizza', icon: '🍕', sortOrder: 3 } }),
      db.menuCategory.create({ data: { name: 'Pasta', icon: '🍝', sortOrder: 4 } }),
      db.menuCategory.create({ data: { name: 'Salads', icon: '🥬', sortOrder: 5 } }),
      db.menuCategory.create({ data: { name: 'Desserts', icon: '🍰', sortOrder: 6 } }),
      db.menuCategory.create({ data: { name: 'Beverages', icon: '🥤', sortOrder: 7 } }),
      db.menuCategory.create({ data: { name: 'Coffee & Tea', icon: '☕', sortOrder: 8 } }),
      db.menuCategory.create({ data: { name: 'Sides', icon: '🍟', sortOrder: 9 } }),
    ]);

    const [appetizers, mainCourse, burgers, pizza, pasta, salads, desserts, beverages, coffee, sides] = categories;

    const ingredients = [];
    const ingData = [
      { name: 'Beef Patty', unit: 'pcs', quantity: 200, lowThreshold: 50, costPerUnit: 2.5, supplier: 'Meat Co', category: 'Proteins' },
      { name: 'Chicken Breast', unit: 'pcs', quantity: 150, lowThreshold: 30, costPerUnit: 3.0, supplier: 'Meat Co', category: 'Proteins' },
      { name: 'Pizza Dough', unit: 'g', quantity: 10000, lowThreshold: 2000, costPerUnit: 0.005, supplier: 'Bakery Supply', category: 'Dough' },
      { name: 'Mozzarella Cheese', unit: 'g', quantity: 5000, lowThreshold: 1000, costPerUnit: 0.02, supplier: 'Dairy Direct', category: 'Dairy' },
      { name: 'Tomato Sauce', unit: 'ml', quantity: 8000, lowThreshold: 2000, costPerUnit: 0.008, supplier: 'Italian Imports', category: 'Sauces' },
      { name: 'Lettuce', unit: 'pcs', quantity: 40, lowThreshold: 10, costPerUnit: 1.5, supplier: 'Green Farms', category: 'Vegetables' },
      { name: 'Tomatoes', unit: 'pcs', quantity: 60, lowThreshold: 15, costPerUnit: 0.8, supplier: 'Green Farms', category: 'Vegetables' },
      { name: 'Onions', unit: 'pcs', quantity: 50, lowThreshold: 10, costPerUnit: 0.5, supplier: 'Green Farms', category: 'Vegetables' },
      { name: 'Bacon', unit: 'g', quantity: 3000, lowThreshold: 500, costPerUnit: 0.03, supplier: 'Meat Co', category: 'Proteins' },
      { name: 'Pasta Spaghetti', unit: 'g', quantity: 8000, lowThreshold: 2000, costPerUnit: 0.004, supplier: 'Italian Imports', category: 'Dry Goods' },
      { name: 'Pasta Penne', unit: 'g', quantity: 8000, lowThreshold: 2000, costPerUnit: 0.004, supplier: 'Italian Imports', category: 'Dry Goods' },
      { name: 'Burger Bun', unit: 'pcs', quantity: 200, lowThreshold: 50, costPerUnit: 0.5, supplier: 'Bakery Supply', category: 'Bakery' },
      { name: 'French Fries Frozen', unit: 'g', quantity: 10000, lowThreshold: 2000, costPerUnit: 0.003, supplier: 'Frozen Foods Inc', category: 'Frozen' },
      { name: 'Salmon Fillet', unit: 'pcs', quantity: 40, lowThreshold: 10, costPerUnit: 8.0, supplier: 'Ocean Fresh', category: 'Seafood' },
      { name: 'Olive Oil', unit: 'ml', quantity: 5000, lowThreshold: 1000, costPerUnit: 0.015, supplier: 'Italian Imports', category: 'Oils' },
      { name: 'Coffee Beans', unit: 'g', quantity: 5000, lowThreshold: 1000, costPerUnit: 0.04, supplier: 'Coffee Roasters', category: 'Beverages' },
      { name: 'Milk', unit: 'ml', quantity: 10000, lowThreshold: 2000, costPerUnit: 0.003, supplier: 'Dairy Direct', category: 'Dairy' },
      { name: 'Chocolate', unit: 'g', quantity: 3000, lowThreshold: 500, costPerUnit: 0.025, supplier: 'Chocolate World', category: 'Confectionery' },
      { name: 'Eggs', unit: 'pcs', quantity: 120, lowThreshold: 30, costPerUnit: 0.4, supplier: 'Green Farms', category: 'Dairy' },
      { name: 'Flour', unit: 'g', quantity: 10000, lowThreshold: 2000, costPerUnit: 0.002, supplier: 'Bakery Supply', category: 'Dry Goods' },
    ];
    for (const ing of ingData) {
      ingredients.push(await db.ingredient.create({ data: ing }));
    }
    const ingredientMap: Record<string, string> = {};
    for (const ing of ingredients) { ingredientMap[ing.name] = ing.id; }

    const menuItemsData = [
      { name: 'Crispy Calamari', description: 'Lightly breaded and fried squid served with marinara sauce', price: 12.99, categoryId: appetizers.id, preparationTime: 12, allergens: 'shellfish,gluten' },
      { name: 'Spinach Artichoke Dip', description: 'Creamy dip with spinach, artichokes, and three cheeses', price: 11.99, categoryId: appetizers.id, preparationTime: 10, allergens: 'dairy,gluten' },
      { name: 'Chicken Wings', description: 'Crispy wings tossed in your choice of sauce', price: 13.99, categoryId: appetizers.id, preparationTime: 15, allergens: 'dairy' },
      { name: 'Bruschetta', description: 'Toasted bread topped with fresh tomatoes, basil, and garlic', price: 9.99, categoryId: appetizers.id, preparationTime: 8, allergens: 'gluten' },
      { name: 'Shrimp Cocktail', description: 'Chilled jumbo shrimp with cocktail sauce and lemon', price: 14.99, categoryId: appetizers.id, preparationTime: 5, allergens: 'shellfish' },
      { name: 'Grilled Ribeye Steak', description: '12oz ribeye cooked to your preference with herb butter', price: 32.99, categoryId: mainCourse.id, preparationTime: 25, allergens: 'dairy' },
      { name: 'Pan-Seared Salmon', description: 'Atlantic salmon with lemon dill sauce and seasonal vegetables', price: 28.99, categoryId: mainCourse.id, preparationTime: 20, allergens: 'fish' },
      { name: 'Grilled Chicken Breast', description: 'Herb-marinated chicken with roasted potatoes', price: 22.99, categoryId: mainCourse.id, preparationTime: 18, allergens: '' },
      { name: 'Lamb Chops', description: 'Grilled lamb chops with rosemary mint sauce', price: 36.99, categoryId: mainCourse.id, preparationTime: 22, allergens: '' },
      { name: 'Seafood Platter', description: 'Grilled fish, shrimp, and calamari with garlic butter', price: 38.99, categoryId: mainCourse.id, preparationTime: 25, allergens: 'shellfish,fish' },
      { name: 'Classic Cheeseburger', description: 'Beef patty with cheddar, lettuce, tomato, and pickles', price: 14.99, categoryId: burgers.id, preparationTime: 12, allergens: 'gluten,dairy' },
      { name: 'BBQ Bacon Burger', description: 'Beef patty with bacon, cheddar, onion rings, and BBQ sauce', price: 17.99, categoryId: burgers.id, preparationTime: 14, allergens: 'gluten,dairy' },
      { name: 'Chicken Club Sandwich', description: 'Grilled chicken, bacon, avocado, lettuce, and tomato', price: 15.99, categoryId: burgers.id, preparationTime: 12, allergens: 'gluten' },
      { name: 'Veggie Burger', description: 'Plant-based patty with avocado and sprouts', price: 13.99, categoryId: burgers.id, preparationTime: 12, allergens: 'gluten,soy' },
      { name: 'Philly Cheesesteak', description: 'Shaved steak with peppers, onions, and provolone', price: 16.99, categoryId: burgers.id, preparationTime: 14, allergens: 'gluten,dairy' },
      { name: 'Margherita Pizza', description: 'Fresh mozzarella, tomato sauce, and basil', price: 16.99, categoryId: pizza.id, preparationTime: 18, allergens: 'gluten,dairy' },
      { name: 'Pepperoni Pizza', description: 'Classic pepperoni with mozzarella and tomato sauce', price: 18.99, categoryId: pizza.id, preparationTime: 18, allergens: 'gluten,dairy' },
      { name: 'BBQ Chicken Pizza', description: 'Grilled chicken, red onion, cilantro, and BBQ sauce', price: 19.99, categoryId: pizza.id, preparationTime: 20, allergens: 'gluten,dairy' },
      { name: 'Veggie Supreme Pizza', description: 'Bell peppers, mushrooms, olives, onions, and tomatoes', price: 17.99, categoryId: pizza.id, preparationTime: 18, allergens: 'gluten,dairy' },
      { name: 'Spaghetti Bolognese', description: 'Classic meat sauce over spaghetti with parmesan', price: 18.99, categoryId: pasta.id, preparationTime: 15, allergens: 'gluten,dairy' },
      { name: 'Fettuccine Alfredo', description: 'Creamy parmesan sauce with fettuccine', price: 17.99, categoryId: pasta.id, preparationTime: 12, allergens: 'gluten,dairy' },
      { name: 'Penne Arrabbiata', description: 'Spicy tomato sauce with garlic and chili flakes', price: 16.99, categoryId: pasta.id, preparationTime: 12, allergens: 'gluten' },
      { name: 'Carbonara', description: 'Classic Roman pasta with eggs, pecorino, and guanciale', price: 19.99, categoryId: pasta.id, preparationTime: 14, allergens: 'gluten,dairy,eggs' },
      { name: 'Caesar Salad', description: 'Romaine lettuce, croutons, parmesan, and caesar dressing', price: 12.99, categoryId: salads.id, preparationTime: 5, allergens: 'gluten,dairy,fish' },
      { name: 'Greek Salad', description: 'Cucumbers, tomatoes, olives, feta, and red onion', price: 11.99, categoryId: salads.id, preparationTime: 5, allergens: 'dairy' },
      { name: 'Cobb Salad', description: 'Chicken, bacon, egg, avocado, and blue cheese', price: 14.99, categoryId: salads.id, preparationTime: 7, allergens: 'dairy,eggs' },
      { name: 'Chocolate Lava Cake', description: 'Warm chocolate cake with a molten center and vanilla ice cream', price: 10.99, categoryId: desserts.id, preparationTime: 15, allergens: 'gluten,dairy,eggs' },
      { name: 'Tiramisu', description: 'Classic Italian dessert with espresso-soaked ladyfingers', price: 9.99, categoryId: desserts.id, preparationTime: 5, allergens: 'gluten,dairy,eggs' },
      { name: 'Cheesecake', description: 'New York-style cheesecake with berry compote', price: 8.99, categoryId: desserts.id, preparationTime: 5, allergens: 'gluten,dairy,eggs' },
      { name: 'Crème Brûlée', description: 'Vanilla custard with caramelized sugar top', price: 9.99, categoryId: desserts.id, preparationTime: 5, allergens: 'dairy,eggs' },
      { name: 'Coca-Cola', description: 'Classic Coca-Cola', price: 3.99, categoryId: beverages.id, preparationTime: 1, allergens: '' },
      { name: 'Fresh Lemonade', description: 'House-made lemonade with fresh lemons', price: 4.99, categoryId: beverages.id, preparationTime: 3, allergens: '' },
      { name: 'Iced Tea', description: 'Freshly brewed iced tea with lemon', price: 3.99, categoryId: beverages.id, preparationTime: 2, allergens: '' },
      { name: 'Craft Beer', description: 'Rotating selection of local craft beers', price: 7.99, categoryId: beverages.id, preparationTime: 2, allergens: 'gluten' },
      { name: 'House Wine', description: 'Red or white house wine by the glass', price: 9.99, categoryId: beverages.id, preparationTime: 2, allergens: 'sulfites' },
      { name: 'Espresso', description: 'Double shot of espresso', price: 3.99, categoryId: coffee.id, preparationTime: 3, allergens: '' },
      { name: 'Cappuccino', description: 'Espresso with steamed milk and foam', price: 4.99, categoryId: coffee.id, preparationTime: 4, allergens: 'dairy' },
      { name: 'Latte', description: 'Espresso with steamed milk', price: 5.49, categoryId: coffee.id, preparationTime: 4, allergens: 'dairy' },
      { name: 'Green Tea', description: 'Japanese green tea', price: 3.49, categoryId: coffee.id, preparationTime: 3, allergens: '' },
      { name: 'French Fries', description: 'Crispy golden french fries', price: 5.99, categoryId: sides.id, preparationTime: 8, allergens: '' },
      { name: 'Onion Rings', description: 'Beer-battered onion rings', price: 6.99, categoryId: sides.id, preparationTime: 8, allergens: 'gluten' },
      { name: 'Garlic Bread', description: 'Toasted bread with garlic butter', price: 4.99, categoryId: sides.id, preparationTime: 5, allergens: 'gluten,dairy' },
      { name: 'Mashed Potatoes', description: 'Creamy mashed potatoes with gravy', price: 5.99, categoryId: sides.id, preparationTime: 8, allergens: 'dairy' },
    ];

    const menuItems: any[] = [];
    for (const item of menuItemsData) {
      menuItems.push(await db.menuItem.create({ data: item }));
    }

    const findItem = (name: string) => menuItems.find(i => i.name === name)!;

    const modifierData = [
      { name: 'Rare', type: 'variant', price: 0, menuItemId: findItem('Grilled Ribeye Steak').id },
      { name: 'Medium Rare', type: 'variant', price: 0, menuItemId: findItem('Grilled Ribeye Steak').id },
      { name: 'Medium', type: 'variant', price: 0, menuItemId: findItem('Grilled Ribeye Steak').id },
      { name: 'Medium Well', type: 'variant', price: 0, menuItemId: findItem('Grilled Ribeye Steak').id },
      { name: 'Well Done', type: 'variant', price: 0, menuItemId: findItem('Grilled Ribeye Steak').id },
      { name: 'Buffalo', type: 'variant', price: 0, menuItemId: findItem('Chicken Wings').id },
      { name: 'BBQ', type: 'variant', price: 0, menuItemId: findItem('Chicken Wings').id },
      { name: 'Honey Garlic', type: 'variant', price: 0, menuItemId: findItem('Chicken Wings').id },
      { name: 'Teriyaki', type: 'variant', price: 0, menuItemId: findItem('Chicken Wings').id },
      { name: 'Extra Bacon', type: 'addon', price: 2.00, menuItemId: findItem('Classic Cheeseburger').id },
      { name: 'Extra Cheese', type: 'addon', price: 1.50, menuItemId: findItem('Classic Cheeseburger').id },
      { name: 'No Onions', type: 'addon', price: 0, menuItemId: findItem('Classic Cheeseburger').id },
      { name: 'No Pickles', type: 'addon', price: 0, menuItemId: findItem('Classic Cheeseburger').id },
      { name: 'Add Avocado', type: 'addon', price: 2.00, menuItemId: findItem('Classic Cheeseburger').id },
      { name: 'Small 10in', type: 'variant', price: 0, menuItemId: findItem('Margherita Pizza').id },
      { name: 'Medium 12in', type: 'variant', price: 3.00, menuItemId: findItem('Margherita Pizza').id },
      { name: 'Large 14in', type: 'variant', price: 6.00, menuItemId: findItem('Margherita Pizza').id },
      { name: 'Add Grilled Chicken', type: 'addon', price: 5.00, menuItemId: findItem('Fettuccine Alfredo').id },
      { name: 'Add Shrimp', type: 'addon', price: 6.00, menuItemId: findItem('Fettuccine Alfredo').id },
      { name: 'Extra Parmesan', type: 'addon', price: 1.50, menuItemId: findItem('Fettuccine Alfredo').id },
      { name: 'Oat Milk', type: 'addon', price: 0.75, menuItemId: findItem('Latte').id },
      { name: 'Almond Milk', type: 'addon', price: 0.75, menuItemId: findItem('Latte').id },
      { name: 'Extra Shot', type: 'addon', price: 1.00, menuItemId: findItem('Latte').id },
      { name: 'Vanilla Syrup', type: 'addon', price: 0.50, menuItemId: findItem('Latte').id },
      { name: 'Caramel Syrup', type: 'addon', price: 0.50, menuItemId: findItem('Latte').id },
    ];
    for (const mod of modifierData) {
      await db.modifier.create({ data: mod });
    }

    const tablesData = [
      { number: 1, capacity: 2, shape: 'round', x: 50, y: 50, section: 'Main Floor' },
      { number: 2, capacity: 2, shape: 'round', x: 180, y: 50, section: 'Main Floor' },
      { number: 3, capacity: 4, shape: 'square', x: 50, y: 180, section: 'Main Floor' },
      { number: 4, capacity: 4, shape: 'square', x: 200, y: 180, section: 'Main Floor' },
      { number: 5, capacity: 6, shape: 'rectangle', x: 50, y: 310, width: 120, height: 80, section: 'Main Floor' },
      { number: 6, capacity: 6, shape: 'rectangle', x: 210, y: 310, width: 120, height: 80, section: 'Main Floor' },
      { number: 7, capacity: 8, shape: 'rectangle', x: 100, y: 440, width: 140, height: 80, section: 'Main Floor' },
      { number: 8, capacity: 4, shape: 'square', x: 50, y: 560, section: 'Main Floor' },
      { number: 9, capacity: 4, shape: 'square', x: 200, y: 560, section: 'Main Floor' },
      { number: 10, capacity: 2, shape: 'round', x: 50, y: 680, section: 'Main Floor' },
      { number: 11, capacity: 4, shape: 'square', x: 450, y: 50, section: 'Patio' },
      { number: 12, capacity: 4, shape: 'square', x: 600, y: 50, section: 'Patio' },
      { number: 13, capacity: 6, shape: 'rectangle', x: 450, y: 180, width: 120, height: 80, section: 'Patio' },
      { number: 14, capacity: 2, shape: 'round', x: 600, y: 200, section: 'Patio' },
      { number: 15, capacity: 4, shape: 'square', x: 450, y: 320, section: 'Patio' },
      { number: 16, capacity: 2, shape: 'round', x: 780, y: 50, section: 'Bar' },
      { number: 17, capacity: 2, shape: 'round', x: 880, y: 50, section: 'Bar' },
      { number: 18, capacity: 2, shape: 'round', x: 780, y: 150, section: 'Bar' },
      { number: 19, capacity: 2, shape: 'round', x: 880, y: 150, section: 'Bar' },
      { number: 20, capacity: 2, shape: 'round', x: 780, y: 250, section: 'Bar' },
    ];
    for (const table of tablesData) {
      await db.restaurantTable.create({ data: table });
    }

    const t3 = await db.restaurantTable.findFirst({ where: { number: 3 } });
    const t5 = await db.restaurantTable.findFirst({ where: { number: 5 } });
    const t11 = await db.restaurantTable.findFirst({ where: { number: 11 } });
    const t16 = await db.restaurantTable.findFirst({ where: { number: 16 } });
    const t8 = await db.restaurantTable.findFirst({ where: { number: 8 } });
    if (t3) await db.restaurantTable.update({ where: { id: t3.id }, data: { status: 'occupied' } });
    if (t5) await db.restaurantTable.update({ where: { id: t5.id }, data: { status: 'occupied' } });
    if (t11) await db.restaurantTable.update({ where: { id: t11.id }, data: { status: 'occupied' } });
    if (t16) await db.restaurantTable.update({ where: { id: t16.id }, data: { status: 'bill_printed' } });
    if (t8) await db.restaurantTable.update({ where: { id: t8.id }, data: { status: 'needs_cleaning' } });

    const customers = await Promise.all([
      db.customer.create({ data: { name: 'John Smith', phone: '555-0101', email: 'john@email.com', loyaltyPoints: 250, totalSpent: 450.50, visits: 12 } }),
      db.customer.create({ data: { name: 'Emily Johnson', phone: '555-0102', email: 'emily@email.com', loyaltyPoints: 120, totalSpent: 189.00, visits: 5 } }),
      db.customer.create({ data: { name: 'Michael Brown', phone: '555-0103', email: 'michael@email.com', loyaltyPoints: 500, totalSpent: 890.75, visits: 23 } }),
      db.customer.create({ data: { name: 'Sarah Davis', phone: '555-0104', email: 'sarah.d@email.com', loyaltyPoints: 75, totalSpent: 134.25, visits: 3 } }),
      db.customer.create({ data: { name: 'Robert Wilson', phone: '555-0105', email: 'robert@email.com', loyaltyPoints: 350, totalSpent: 620.00, visits: 15 } }),
    ]);

    const table3 = await db.restaurantTable.findFirst({ where: { number: 3 } });
    const table5 = await db.restaurantTable.findFirst({ where: { number: 5 } });
    const table11 = await db.restaurantTable.findFirst({ where: { number: 11 } });

    if (table3) {
      const order1 = await db.order.create({
        data: {
          orderNumber: 1001, type: 'dine_in', status: 'preparing', tableId: table3.id,
          employeeId: employees[2].id, customerId: customers[0].id,
          subtotal: 27.98, taxRate: 0.10, taxAmount: 2.80, tipAmount: 5.00, total: 35.78,
          firedAt: new Date(),
        }
      });
      await db.orderItem.createMany({ data: [
        { orderId: order1.id, menuItemId: findItem('Classic Cheeseburger').id, quantity: 1, unitPrice: 14.99, seatNumber: 1, status: 'preparing', station: 'grill', modifiers: JSON.stringify([{ name: 'Medium Well', type: 'variant' }, { name: 'Extra Bacon', type: 'addon', price: 2 }]) },
        { orderId: order1.id, menuItemId: findItem('Caesar Salad').id, quantity: 1, unitPrice: 12.99, seatNumber: 2, status: 'ready', station: 'prep' },
      ] });
    }

    if (table5) {
      const order2 = await db.order.create({
        data: {
          orderNumber: 1002, type: 'dine_in', status: 'fired', tableId: table5.id,
          employeeId: employees[3].id, customerId: customers[2].id,
          subtotal: 83.97, taxRate: 0.10, taxAmount: 8.40, total: 92.37,
        }
      });
      await db.orderItem.createMany({ data: [
        { orderId: order2.id, menuItemId: findItem('Grilled Ribeye Steak').id, quantity: 1, unitPrice: 32.99, seatNumber: 1, status: 'preparing', station: 'grill', modifiers: JSON.stringify([{ name: 'Medium Rare', type: 'variant' }]) },
        { orderId: order2.id, menuItemId: findItem('House Wine').id, quantity: 2, unitPrice: 9.99, seatNumber: 1, status: 'ready', station: 'bar' },
        { orderId: order2.id, menuItemId: findItem('Pan-Seared Salmon').id, quantity: 1, unitPrice: 28.99, seatNumber: 2, status: 'preparing', station: 'grill' },
        { orderId: order2.id, menuItemId: findItem('Spaghetti Bolognese').id, quantity: 1, unitPrice: 18.99, seatNumber: 3, status: 'pending', station: 'prep', hold: true },
      ] });
    }

    if (table11) {
      const order3 = await db.order.create({
        data: {
          orderNumber: 1003, type: 'dine_in', status: 'pending', tableId: table11.id,
          employeeId: employees[2].id, subtotal: 44.97, taxRate: 0.10, taxAmount: 4.50, total: 49.47,
        }
      });
      await db.orderItem.createMany({ data: [
        { orderId: order3.id, menuItemId: findItem('Margherita Pizza').id, quantity: 1, unitPrice: 16.99, status: 'pending', station: 'prep' },
        { orderId: order3.id, menuItemId: findItem('Chicken Wings').id, quantity: 1, unitPrice: 13.99, status: 'pending', station: 'grill', modifiers: JSON.stringify([{ name: 'Buffalo', type: 'variant' }]) },
        { orderId: order3.id, menuItemId: findItem('Coca-Cola').id, quantity: 3, unitPrice: 3.99, status: 'pending', station: 'bar' },
      ] });
    }

    const order4 = await db.order.create({
      data: {
        orderNumber: 1004, type: 'takeout', status: 'preparing',
        employeeId: employees[3].id, customerId: customers[1].id,
        subtotal: 35.98, taxRate: 0.10, taxAmount: 3.60, total: 39.58,
      }
    });
    await db.orderItem.createMany({ data: [
      { orderId: order4.id, menuItemId: findItem('Fettuccine Alfredo').id, quantity: 1, unitPrice: 17.99, status: 'preparing', station: 'prep' },
      { orderId: order4.id, menuItemId: findItem('Chocolate Lava Cake').id, quantity: 1, unitPrice: 10.99, status: 'pending', station: 'prep', hold: true },
    ] });

    const deliveryOrder = await db.order.create({
      data: {
        orderNumber: 1005, type: 'delivery', status: 'completed',
        employeeId: employees[2].id, customerId: customers[4].id,
        subtotal: 54.97, taxRate: 0.10, taxAmount: 5.50, tipAmount: 8.00, total: 68.47,
        paymentStatus: 'paid', paymentMethod: 'card', completedAt: new Date(Date.now() - 3600000),
      }
    });
    await db.orderItem.createMany({ data: [
      { orderId: deliveryOrder.id, menuItemId: findItem('Pepperoni Pizza').id, quantity: 1, unitPrice: 18.99, status: 'served', station: 'prep' },
      { orderId: deliveryOrder.id, menuItemId: findItem('Crispy Calamari').id, quantity: 1, unitPrice: 12.99, status: 'served', station: 'grill' },
      { orderId: deliveryOrder.id, menuItemId: findItem('Craft Beer').id, quantity: 2, unitPrice: 7.99, status: 'served', station: 'bar' },
    ] });

    const today = new Date();
    const tonight = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 19, 0);
    const tomorrowLunch = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1, 12, 30);

    await db.reservation.createMany({ data: [
      { customerName: 'James Anderson', customerPhone: '555-0201', partySize: 4, dateTime: tonight, status: 'confirmed', notes: 'Birthday celebration' },
      { customerName: 'Lisa Park', customerPhone: '555-0202', partySize: 2, dateTime: tonight, status: 'confirmed' },
      { customerName: 'David Kim', customerPhone: '555-0203', customerEmail: 'david.k@email.com', partySize: 6, dateTime: tomorrowLunch, status: 'confirmed', notes: 'Business lunch, need quiet table' },
    ] });

    const happyHour = await db.dynamicPricing.create({
      data: { name: 'Happy Hour', discountPercent: 20, startTime: '16:00', endTime: '18:00', isActive: true }
    });
    const beverageAndAppetizerItems = menuItems.filter(i => i.categoryId === beverages.id || i.categoryId === appetizers.id);
    for (const item of beverageAndAppetizerItems) {
      await db.dynamicPricingItem.create({ data: { dynamicPricingId: happyHour.id, menuItemId: item.id } });
    }

    const burgerCombo = await db.comboMeal.create({ data: { name: 'Burger Combo', description: 'Any burger with fries and a drink', price: 19.99 } });
    await db.comboItem.createMany({ data: [
      { comboId: burgerCombo.id, menuItemId: findItem('Classic Cheeseburger').id, quantity: 1 },
      { comboId: burgerCombo.id, menuItemId: findItem('French Fries').id, quantity: 1 },
      { comboId: burgerCombo.id, menuItemId: findItem('Coca-Cola').id, quantity: 1 },
    ] });

    const pizzaCombo = await db.comboMeal.create({ data: { name: 'Pizza Night Special', description: 'Large pizza, appetizer, and 2 drinks', price: 34.99 } });
    await db.comboItem.createMany({ data: [
      { comboId: pizzaCombo.id, menuItemId: findItem('Pepperoni Pizza').id, quantity: 1 },
      { comboId: pizzaCombo.id, menuItemId: findItem('Crispy Calamari').id, quantity: 1 },
      { comboId: pizzaCombo.id, menuItemId: findItem('Coca-Cola').id, quantity: 2 },
    ] });

    const recipeData = [
      { menuItemName: 'Classic Cheeseburger', ingredientName: 'Beef Patty', quantity: 1 },
      { menuItemName: 'Classic Cheeseburger', ingredientName: 'Burger Bun', quantity: 1 },
      { menuItemName: 'Classic Cheeseburger', ingredientName: 'Lettuce', quantity: 0.25 },
      { menuItemName: 'Classic Cheeseburger', ingredientName: 'Tomatoes', quantity: 0.5 },
      { menuItemName: 'Classic Cheeseburger', ingredientName: 'Mozzarella Cheese', quantity: 30 },
      { menuItemName: 'Margherita Pizza', ingredientName: 'Pizza Dough', quantity: 300 },
      { menuItemName: 'Margherita Pizza', ingredientName: 'Tomato Sauce', quantity: 100 },
      { menuItemName: 'Margherita Pizza', ingredientName: 'Mozzarella Cheese', quantity: 150 },
      { menuItemName: 'Spaghetti Bolognese', ingredientName: 'Pasta Spaghetti', quantity: 200 },
      { menuItemName: 'Spaghetti Bolognese', ingredientName: 'Tomato Sauce', quantity: 150 },
      { menuItemName: 'Fettuccine Alfredo', ingredientName: 'Pasta Penne', quantity: 200 },
      { menuItemName: 'Fettuccine Alfredo', ingredientName: 'Mozzarella Cheese', quantity: 50 },
      { menuItemName: 'Fettuccine Alfredo', ingredientName: 'Milk', quantity: 100 },
      { menuItemName: 'French Fries', ingredientName: 'French Fries Frozen', quantity: 200 },
      { menuItemName: 'Caesar Salad', ingredientName: 'Lettuce', quantity: 1 },
      { menuItemName: 'Cappuccino', ingredientName: 'Coffee Beans', quantity: 18 },
      { menuItemName: 'Cappuccino', ingredientName: 'Milk', quantity: 150 },
    ];
    for (const recipe of recipeData) {
      const menuItem = menuItems.find(i => i.name === recipe.menuItemName);
      const ingredientId = ingredientMap[recipe.ingredientName];
      if (menuItem && ingredientId) {
        await db.recipeIngredient.create({ data: { menuItemId: menuItem.id, ingredientId, quantity: recipe.quantity } });
      }
    }

    const now = new Date();
    const clockInTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 0);
    await db.timeEntry.createMany({ data: [
      { employeeId: employees[2].id, clockIn: clockInTime },
      { employeeId: employees[3].id, clockIn: clockInTime },
      { employeeId: employees[4].id, clockIn: clockInTime },
      { employeeId: employees[5].id, clockIn: clockInTime },
      { employeeId: employees[6].id, clockIn: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10, 0) },
    ] });

    await db.notification.createMany({ data: [
      { type: 'low_stock', title: 'Low Stock Alert', message: 'Mozzarella Cheese is running low', isRead: false },
      { type: 'reservation', title: 'Upcoming Reservation', message: 'Party of 4 at 7:00 PM - Birthday', isRead: false },
    ] });

    await db.wasteLog.createMany({ data: [
      { ingredientId: ingredientMap['Lettuce'], quantity: 2, reason: 'spoiled', date: new Date(Date.now() - 86400000) },
      { ingredientId: ingredientMap['Tomatoes'], quantity: 5, reason: 'dropped', date: new Date(Date.now() - 43200000) },
    ] });

    // Seed schedules
    await db.schedule.createMany({ data: [
      // Admin - Mon-Fri, Manager role
      { employeeId: employees[0].id, dayOfWeek: 1, startTime: '09:00', endTime: '17:00', role: 'Manager' },
      { employeeId: employees[0].id, dayOfWeek: 2, startTime: '09:00', endTime: '17:00', role: 'Manager' },
      { employeeId: employees[0].id, dayOfWeek: 3, startTime: '09:00', endTime: '17:00', role: 'Manager' },
      { employeeId: employees[0].id, dayOfWeek: 4, startTime: '09:00', endTime: '17:00', role: 'Manager' },
      { employeeId: employees[0].id, dayOfWeek: 5, startTime: '09:00', endTime: '17:00', role: 'Manager' },
      // Sarah Manager - Mon-Sat, Manager role
      { employeeId: employees[1].id, dayOfWeek: 1, startTime: '10:00', endTime: '18:00', role: 'Manager' },
      { employeeId: employees[1].id, dayOfWeek: 2, startTime: '10:00', endTime: '18:00', role: 'Manager' },
      { employeeId: employees[1].id, dayOfWeek: 3, startTime: '10:00', endTime: '18:00', role: 'Manager' },
      { employeeId: employees[1].id, dayOfWeek: 4, startTime: '10:00', endTime: '18:00', role: 'Manager' },
      { employeeId: employees[1].id, dayOfWeek: 5, startTime: '12:00', endTime: '22:00', role: 'Manager' },
      { employeeId: employees[1].id, dayOfWeek: 6, startTime: '12:00', endTime: '22:00', role: 'Manager' },
      // Mike Waiter - Server shifts
      { employeeId: employees[2].id, dayOfWeek: 1, startTime: '11:00', endTime: '19:00', role: 'Server' },
      { employeeId: employees[2].id, dayOfWeek: 3, startTime: '11:00', endTime: '19:00', role: 'Server' },
      { employeeId: employees[2].id, dayOfWeek: 5, startTime: '16:00', endTime: '23:00', role: 'Server' },
      { employeeId: employees[2].id, dayOfWeek: 6, startTime: '16:00', endTime: '23:00', role: 'Server' },
      { employeeId: employees[2].id, dayOfWeek: 0, startTime: '10:00', endTime: '18:00', role: 'Host' },
      // Lisa Waiter - Server shifts
      { employeeId: employees[3].id, dayOfWeek: 2, startTime: '11:00', endTime: '19:00', role: 'Server' },
      { employeeId: employees[3].id, dayOfWeek: 4, startTime: '11:00', endTime: '19:00', role: 'Server' },
      { employeeId: employees[3].id, dayOfWeek: 5, startTime: '16:00', endTime: '23:00', role: 'Server' },
      { employeeId: employees[3].id, dayOfWeek: 6, startTime: '11:00', endTime: '19:00', role: 'Server' },
      // Chef Tony - Cook shifts
      { employeeId: employees[4].id, dayOfWeek: 1, startTime: '08:00', endTime: '16:00', role: 'Cook' },
      { employeeId: employees[4].id, dayOfWeek: 2, startTime: '08:00', endTime: '16:00', role: 'Cook' },
      { employeeId: employees[4].id, dayOfWeek: 3, startTime: '08:00', endTime: '16:00', role: 'Cook' },
      { employeeId: employees[4].id, dayOfWeek: 4, startTime: '08:00', endTime: '16:00', role: 'Cook' },
      { employeeId: employees[4].id, dayOfWeek: 5, startTime: '14:00', endTime: '22:00', role: 'Cook' },
      // Chef Maria - Cook shifts
      { employeeId: employees[5].id, dayOfWeek: 1, startTime: '14:00', endTime: '22:00', role: 'Cook' },
      { employeeId: employees[5].id, dayOfWeek: 2, startTime: '14:00', endTime: '22:00', role: 'Cook' },
      { employeeId: employees[5].id, dayOfWeek: 4, startTime: '14:00', endTime: '22:00', role: 'Cook' },
      { employeeId: employees[5].id, dayOfWeek: 5, startTime: '08:00', endTime: '16:00', role: 'Cook' },
      { employeeId: employees[5].id, dayOfWeek: 6, startTime: '08:00', endTime: '16:00', role: 'Cook' },
      // Bartender Joe
      { employeeId: employees[6].id, dayOfWeek: 3, startTime: '16:00', endTime: '23:00', role: 'Bartender' },
      { employeeId: employees[6].id, dayOfWeek: 4, startTime: '16:00', endTime: '23:00', role: 'Bartender' },
      { employeeId: employees[6].id, dayOfWeek: 5, startTime: '16:00', endTime: '00:00', role: 'Bartender' },
      { employeeId: employees[6].id, dayOfWeek: 6, startTime: '16:00', endTime: '00:00', role: 'Bartender' },
    ] });

    return NextResponse.json({ success: true, message: 'Database seeded successfully' });
  } catch (error) {
    console.error('Seed error:', error);
    return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
  }
}
