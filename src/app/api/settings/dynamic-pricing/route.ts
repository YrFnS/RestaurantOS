import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/settings/dynamic-pricing - List pricing rules
export async function GET() {
  try {
    const rules = await db.dynamicPricing.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        items: {
          include: { menuItem: true },
        },
      },
    })
    return NextResponse.json(rules)
  } catch (error) {
    console.error('Error fetching dynamic pricing rules:', error)
    return NextResponse.json({ error: 'Failed to fetch dynamic pricing rules' }, { status: 500 })
  }
}

// POST /api/settings/dynamic-pricing - Create pricing rule
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const rule = await db.dynamicPricing.create({
      data: {
        name: body.name,
        discountPercent: body.discountPercent,
        dayOfWeek: body.dayOfWeek ?? null,
        startTime: body.startTime || null,
        endTime: body.endTime || null,
        isActive: body.isActive ?? true,
        items: {
          create: (body.menuItemIds as string[])?.map((menuItemId: string) => ({
            menuItemId,
          })) ?? [],
        },
      },
      include: {
        items: { include: { menuItem: true } },
      },
    })
    return NextResponse.json(rule, { status: 201 })
  } catch (error) {
    console.error('Error creating dynamic pricing rule:', error)
    return NextResponse.json({ error: 'Failed to create dynamic pricing rule' }, { status: 500 })
  }
}
