import { db } from '@/lib/db'
import { NextRequest, NextResponse } from 'next/server'

// Restaurant Settings API - Persistence for admin configuration

// Default settings used when creating the initial record
const DEFAULT_SETTINGS = {
  id: 1,
  restaurantName: 'La Maison',
  tagline: 'Fine Dining Experience',
  phone: '(555) 123-4567',
  email: 'info@lamaison.com',
  address: '123 Gourmet Avenue, Food City, FC 10001',
  taxRate: 8.5,
  tipPresets: '15,18,20,25',
  serviceChargeEnabled: false,
  serviceChargePercent: 15,
  autoGratuityEnabled: false,
  autoGratuityThreshold: 8,
  roundingMode: 'none',
  acceptCash: true,
  acceptCredit: true,
  acceptDebit: true,
  acceptMobile: false,
  autoPrintReceipt: true,
  signatureThreshold: 25,
  splitPaymentEnabled: true,
  defaultOrderType: 'dine_in',
  orderNumberFormat: 'sequential',
  deliveryRadius: 5,
  deliveryMinimum: 15,
  prepTimePerItem: 10,
  autoFireSeconds: 0,
  kdsAutoBumpMinutes: 0,
  kdsSoundEnabled: true,
  kdsStations: 'Grill,Prep,Bar',
  kdsDarkTheme: true,
  lowStockThreshold: 20,
  newOrderNotification: true,
  reservationReminder: 30,
  dailyZReportEnabled: false,
  dailyZReportTime: '23:00',
  operatingHours: '{}',
}

// GET /api/settings - Return the single settings record (create default if not exists)
export async function GET() {
  try {
    let settings = await db.restaurantSettings.findUnique({ where: { id: 1 } })

    if (!settings) {
      settings = await db.restaurantSettings.create({ data: DEFAULT_SETTINGS })
    }

    return NextResponse.json(settings)
  } catch (error) {
    console.error('Error fetching restaurant settings:', error)
    return NextResponse.json({ error: 'Failed to fetch restaurant settings' }, { status: 500 })
  }
}

// PUT /api/settings - Update the settings record
export async function PUT(request: NextRequest) {
  try {
    let settings = await db.restaurantSettings.findUnique({ where: { id: 1 } })

    if (!settings) {
      settings = await db.restaurantSettings.create({ data: DEFAULT_SETTINGS })
    }

    const body = await request.json()

    // Build update data from the request body, only including known fields
    const updateData: Record<string, unknown> = {}

    const allowedFields = [
      'restaurantName', 'tagline', 'phone', 'email', 'address',
      'taxRate', 'tipPresets',
      'serviceChargeEnabled', 'serviceChargePercent',
      'autoGratuityEnabled', 'autoGratuityThreshold',
      'roundingMode',
      'acceptCash', 'acceptCredit', 'acceptDebit', 'acceptMobile',
      'autoPrintReceipt', 'signatureThreshold', 'splitPaymentEnabled',
      'defaultOrderType', 'orderNumberFormat',
      'deliveryRadius', 'deliveryMinimum',
      'prepTimePerItem', 'autoFireSeconds',
      'kdsAutoBumpMinutes', 'kdsSoundEnabled', 'kdsStations', 'kdsDarkTheme',
      'lowStockThreshold', 'newOrderNotification', 'reservationReminder',
      'dailyZReportEnabled', 'dailyZReportTime',
      'operatingHours',
    ]

    for (const field of allowedFields) {
      if (field in body) {
        updateData[field] = body[field]
      }
    }

    const updated = await db.restaurantSettings.update({
      where: { id: 1 },
      data: updateData,
    })

    return NextResponse.json(updated)
  } catch (error) {
    console.error('Error updating restaurant settings:', error)
    return NextResponse.json({ error: 'Failed to update restaurant settings' }, { status: 500 })
  }
}
