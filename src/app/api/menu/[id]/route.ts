import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/menu/[id] - Get single menu item
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const item = await db.menuItem.findUnique({
      where: { id },
      include: {
        category: true,
        modifiers: true,
        recipeIngredients: {
          include: { ingredient: true },
        },
      },
    })
    if (!item) {
      return NextResponse.json({ error: 'Menu item not found' }, { status: 404 })
    }
    return NextResponse.json(item)
  } catch (error) {
    console.error('Error fetching menu item:', error)
    return NextResponse.json({ error: 'Failed to fetch menu item' }, { status: 500 })
  }
}

// PUT /api/menu/[id] - Update menu item
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const item = await db.menuItem.update({
      where: { id },
      data: {
        name: body.name,
        description: body.description,
        price: body.price,
        image: body.image,
        isAvailable: body.isAvailable,
        preparationTime: body.preparationTime,
        allergens: body.allergens,
        sortOrder: body.sortOrder,
        categoryId: body.categoryId,
      },
      include: {
        category: true,
        modifiers: true,
      },
    })
    return NextResponse.json(item)
  } catch (error) {
    console.error('Error updating menu item:', error)
    return NextResponse.json({ error: 'Failed to update menu item' }, { status: 500 })
  }
}

// DELETE /api/menu/[id] - Delete menu item
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    // Delete related modifiers and recipe ingredients first
    await db.modifier.deleteMany({ where: { menuItemId: id } })
    await db.recipeIngredient.deleteMany({ where: { menuItemId: id } })
    await db.dynamicPricingItem.deleteMany({ where: { menuItemId: id } })
    await db.comboItem.deleteMany({ where: { menuItemId: id } })
    await db.menuItem.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting menu item:', error)
    return NextResponse.json({ error: 'Failed to delete menu item' }, { status: 500 })
  }
}
