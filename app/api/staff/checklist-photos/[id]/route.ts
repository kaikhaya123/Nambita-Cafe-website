// DELETE /api/staff/checklist-photos/<id>: removes a "clean cafe" checklist photo.
// Staff can delete today's photos (e.g. a blurry one); managers can delete any photo.

import { NextRequest, NextResponse } from 'next/server'
import { deleteChecklistPhoto, getChecklistPhoto, todayInSouthAfrica } from '@/lib/checklist-photos'
import { getStaffSession } from '@/lib/staff-auth'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getStaffSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  if (!UUID_PATTERN.test(id)) return NextResponse.json({ error: 'Photo not found.' }, { status: 404 })

  try {
    const photo = await getChecklistPhoto(id)
    if (!photo) return NextResponse.json({ error: 'Photo not found.' }, { status: 404 })
    if (session.role !== 'manager' && photo.checklist_date !== todayInSouthAfrica()) {
      return NextResponse.json({ error: 'Only a manager can delete photos from earlier days.' }, { status: 403 })
    }
    await deleteChecklistPhoto(photo)
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Failed to delete checklist photo', error)
    return NextResponse.json({ error: 'Could not delete the photo.' }, { status: 500 })
  }
}
