// /api/staff/checklist-photos: staff only. The "clean cafe" photos on the Daily Checklist.
// GET  ?branch=kwamashu&date=2026-12-04  → that day's photos (with short-lived private links).
// POST (form: branch, section, photo)    → adds a photo to today's checklist for that branch.

import { NextRequest, NextResponse } from 'next/server'
import { cafeLocationsById } from '@/lib/cafe-locations'
import {
  MAX_PHOTO_BYTES,
  countSectionPhotos,
  detectImageType,
  listChecklistPhotos,
  saveChecklistPhoto,
  todayInSouthAfrica,
} from '@/lib/checklist-photos'
import { MAX_PHOTOS_PER_SECTION, isPhotoSection } from '@/lib/daily-checklist'
import { isWithinRateLimit } from '@/lib/rate-limit'
import { getStaffSession } from '@/lib/staff-auth'

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export async function GET(request: NextRequest) {
  if (!(await getStaffSession())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const branchId = request.nextUrl.searchParams.get('branch') ?? ''
  const date = request.nextUrl.searchParams.get('date') ?? ''
  if (!cafeLocationsById[branchId]) return NextResponse.json({ error: 'Unknown branch.' }, { status: 400 })
  if (!DATE_PATTERN.test(date)) return NextResponse.json({ error: 'Invalid date.' }, { status: 400 })

  try {
    return NextResponse.json({ photos: await listChecklistPhotos(branchId, date) })
  } catch (error) {
    console.error('Failed to load checklist photos', error)
    return NextResponse.json({ error: 'Could not load photos.' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const session = await getStaffSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // At most 30 uploads per person every 10 minutes.
  if (!(await isWithinRateLimit(`checklist-photo:${session.accountId}`, 30, 10 * 60))) {
    return NextResponse.json({ error: 'Too many photos at once. Please wait a few minutes.' }, { status: 429 })
  }

  const form = await request.formData().catch(() => null)
  const branchId = form?.get('branch')
  const section = form?.get('section')
  const photo = form?.get('photo')

  if (typeof branchId !== 'string' || !cafeLocationsById[branchId]) {
    return NextResponse.json({ error: 'Unknown branch.' }, { status: 400 })
  }
  if (!isPhotoSection(section)) return NextResponse.json({ error: 'Unknown checklist section.' }, { status: 400 })
  if (!(photo instanceof File) || photo.size === 0) {
    return NextResponse.json({ error: 'Please choose a photo.' }, { status: 400 })
  }
  if (photo.size > MAX_PHOTO_BYTES) return NextResponse.json({ error: 'That photo is too large.' }, { status: 413 })

  const bytes = new Uint8Array(await photo.arrayBuffer())
  const image = detectImageType(bytes)
  if (!image) return NextResponse.json({ error: 'Only JPEG, PNG or WebP photos can be added.' }, { status: 400 })

  // Photos always go on today's checklist (South African time): the server decides the date, not the browser.
  const date = todayInSouthAfrica()

  try {
    if ((await countSectionPhotos(branchId, date, section)) >= MAX_PHOTOS_PER_SECTION) {
      return NextResponse.json(
        { error: `This section already has ${MAX_PHOTOS_PER_SECTION} photos. Delete one to add another.` },
        { status: 409 }
      )
    }
    await saveChecklistPhoto({ branchId, date, section, bytes, image, session })
    return NextResponse.json({ photos: await listChecklistPhotos(branchId, date) })
  } catch (error) {
    console.error('Failed to save checklist photo', error)
    return NextResponse.json({ error: 'Could not save the photo.' }, { status: 500 })
  }
}
