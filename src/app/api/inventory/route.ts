import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/inventory - List ingredients
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category')
    const lowStock = searchParams.get('lowStock')

    const where: Record<string, unknown> = {}
    if (category) where.category = category
    if (lowStock === 'true') {
      where.quantity = { lte: 0 } // Will use raw or adjusted below
    }

    const ingredients = await db.ingredient.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        recipes: { include: { menuItem: true } },
        _count: { select: { purchaseItems: true, wasteLogs: true } },
      },
    })

    // Filter low stock if requested
    let result = ingredients
    if (lowStock === 'true') {
      result = ingredients.filter((i) => i.quantity <= i.lowThreshold)
    }

    return NextResponse.json(result)
  } catch (error) {
    console.error('Error fetching ingredients:', error)
    return NextResponse.json({ error: 'Failed to fetch ingredients' }, { status: 500 })
  }
}

// POST /api/inventory - Create ingredient
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const ingredient = await db.ingredient.create({
      data: {
        name: body.name,
        unit: body.unit,
        quantity: body.quantity ?? 0,
        lowThreshold: body.lowThreshold ?? 10,
        costPerUnit: body.costPerUnit ?? 0,
        supplier: body.supplier || null,
        category: body.category || null,
      },
    })
    return NextResponse.json(ingredient, { status: 201 })
  } catch (error) {
    console.error('Error creating ingredient:', error)
    return NextResponse.json({ error: 'Failed to create ingredient' }, { status: 500 })
  }
}
