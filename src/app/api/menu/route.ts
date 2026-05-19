import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/menu - List all categories with items
export async function GET() {
  try {
    const categories = await db.menuCategory.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        items: {
          orderBy: { sortOrder: 'asc' },
          include: {
            modifiers: true,
            recipeIngredients: {
              include: { ingredient: true },
            },
          },
        },
      },
    })
    return NextResponse.json(categories)
  } catch (error) {
    console.error('Error fetching menu:', error)
    return NextResponse.json({ error: 'Failed to fetch menu' }, { status: 500 })
  }
}

// POST /api/menu - Create category or item
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Create a category
    if (body.type === 'category') {
      const category = await db.menuCategory.create({
        data: {
          name: body.name,
          icon: body.icon || null,
          sortOrder: body.sortOrder ?? 0,
          isAvailable: body.isAvailable ?? true,
        },
      })
      return NextResponse.json(category, { status: 201 })
    }

    // Create a menu item
    if (body.type === 'item' || body.categoryId) {
      const item = await db.menuItem.create({
        data: {
          name: body.name,
          description: body.description || null,
          price: body.price,
          image: body.image || null,
          isAvailable: body.isAvailable ?? true,
          preparationTime: body.preparationTime ?? 15,
          allergens: body.allergens || null,
          sortOrder: body.sortOrder ?? 0,
          categoryId: body.categoryId,
        },
        include: {
          modifiers: true,
          category: true,
        },
      })
      return NextResponse.json(item, { status: 201 })
    }

    return NextResponse.json({ error: 'Invalid request: specify type as "category" or "item"' }, { status: 400 })
  } catch (error) {
    console.error('Error creating menu entry:', error)
    return NextResponse.json({ error: 'Failed to create menu entry' }, { status: 500 })
  }
}
