import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// PUT /api/inventory/[id] - Update ingredient
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const updateData: Record<string, unknown> = {}
    if (body.name !== undefined) updateData.name = body.name
    if (body.unit !== undefined) updateData.unit = body.unit
    if (body.quantity !== undefined) updateData.quantity = body.quantity
    if (body.lowThreshold !== undefined) updateData.lowThreshold = body.lowThreshold
    if (body.costPerUnit !== undefined) updateData.costPerUnit = body.costPerUnit
    if (body.supplier !== undefined) updateData.supplier = body.supplier
    if (body.category !== undefined) updateData.category = body.category

    const ingredient = await db.ingredient.update({
      where: { id },
      data: updateData,
    })
    return NextResponse.json(ingredient)
  } catch (error) {
    console.error('Error updating ingredient:', error)
    return NextResponse.json({ error: 'Failed to update ingredient' }, { status: 500 })
  }
}
