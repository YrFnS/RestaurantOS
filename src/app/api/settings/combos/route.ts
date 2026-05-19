import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/settings/combos - List combos
export async function GET() {
  try {
    const combos = await db.comboMeal.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        items: {
          include: { menuItem: true },
        },
      },
    })
    return NextResponse.json(combos)
  } catch (error) {
    console.error('Error fetching combos:', error)
    return NextResponse.json({ error: 'Failed to fetch combos' }, { status: 500 })
  }
}

// POST /api/settings/combos - Create combo
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const combo = await db.comboMeal.create({
      data: {
        name: body.name,
        description: body.description || null,
        price: body.price,
        image: body.image || null,
        isAvailable: body.isAvailable ?? true,
        items: {
          create: (body.items as Array<{ menuItemId: string; quantity?: number }>)?.map(
            (item) => ({
              menuItemId: item.menuItemId,
              quantity: item.quantity ?? 1,
            })
          ) ?? [],
        },
      },
      include: {
        items: { include: { menuItem: true } },
      },
    })
    return NextResponse.json(combo, { status: 201 })
  } catch (error) {
    console.error('Error creating combo:', error)
    return NextResponse.json({ error: 'Failed to create combo' }, { status: 500 })
  }
}
