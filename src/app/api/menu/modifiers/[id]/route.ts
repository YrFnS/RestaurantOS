import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// POST /api/menu/modifiers/[id] - Add modifier to menu item (id = menuItemId)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const menuItem = await db.menuItem.findUnique({ where: { id } })
    if (!menuItem) {
      return NextResponse.json({ error: 'Menu item not found' }, { status: 404 })
    }

    const modifier = await db.modifier.create({
      data: {
        name: body.name,
        type: body.type || 'addon',
        price: body.price ?? 0,
        menuItemId: id,
      },
    })
    return NextResponse.json(modifier, { status: 201 })
  } catch (error) {
    console.error('Error adding modifier:', error)
    return NextResponse.json({ error: 'Failed to add modifier' }, { status: 500 })
  }
}

// DELETE /api/menu/modifiers/[id] - Remove modifier (id = modifierId)
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await db.modifier.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting modifier:', error)
    return NextResponse.json({ error: 'Failed to delete modifier' }, { status: 500 })
  }
}
