// Server-only: saves, lists and deletes the "clean cafe" checklist photos in Supabase
// (files in the private "checklist-photos" bucket, details in the checklist_photos table).
// Set up by supabase/migrations/006_checklist_photos.sql. Never import this from a 'use client' file.

import { randomUUID } from 'node:crypto'
import { getSupabaseAdmin } from '@/lib/supabase'
import type { ChecklistPhoto, PhotoSection } from '@/lib/daily-checklist'
import type { StaffSession } from '@/lib/staff-auth'

const BUCKET = 'checklist-photos'
/** How long a photo link works before the page has to ask for a new one. */
const LINK_SECONDS = 60 * 60
/** Largest photo accepted (the browser shrinks photos well below this before sending). */
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024

interface PhotoRow {
  id: string
  section: PhotoSection
  storage_path: string
  taken_by_name: string
  created_at: string
}

/** Today's date in South African time as YYYY-MM-DD ('en-CA' writes dates in that order). */
export function todayInSouthAfrica() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Johannesburg' })
}

/**
 * Works out what kind of picture the file really is from its first bytes (not from its name),
 * so only real JPEG, PNG or WebP pictures are stored. Returns null for anything else.
 */
export function detectImageType(bytes: Uint8Array): { mime: string; extension: string } | null {
  const starts = (...values: number[]) => values.every((value, index) => bytes[index] === value)
  if (starts(0xff, 0xd8, 0xff)) return { mime: 'image/jpeg', extension: 'jpg' }
  if (starts(0x89, 0x50, 0x4e, 0x47)) return { mime: 'image/png', extension: 'png' }
  // WebP: "RIFF" .... "WEBP"
  if (starts(0x52, 0x49, 0x46, 0x46) && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) {
    return { mime: 'image/webp', extension: 'webp' }
  }
  return null
}

/** The photos for one branch on one day (both sections), oldest first, with private links. */
export async function listChecklistPhotos(branchId: string, date: string): Promise<ChecklistPhoto[]> {
  const supabase = getSupabaseAdmin()
  const { data, error } = await supabase
    .from('checklist_photos')
    .select('id, section, storage_path, taken_by_name, created_at')
    .eq('branch_id', branchId)
    .eq('checklist_date', date)
    .order('created_at', { ascending: true })
  if (error) throw error

  const rows = (data ?? []) as PhotoRow[]
  if (rows.length === 0) return []

  const { data: links, error: linkError } = await supabase.storage
    .from(BUCKET)
    .createSignedUrls(
      rows.map((row) => row.storage_path),
      LINK_SECONDS
    )
  if (linkError) throw linkError

  const urlByPath = new Map((links ?? []).map((link) => [link.path, link.signedUrl]))
  return rows
    .filter((row) => urlByPath.get(row.storage_path))
    .map((row) => ({
      id: row.id,
      section: row.section,
      url: urlByPath.get(row.storage_path)!,
      takenByName: row.taken_by_name,
      createdAt: row.created_at,
    }))
}

/** How many photos a section already has today (to enforce the per-section limit). */
export async function countSectionPhotos(branchId: string, date: string, section: PhotoSection) {
  const { count, error } = await getSupabaseAdmin()
    .from('checklist_photos')
    .select('id', { count: 'exact', head: true })
    .eq('branch_id', branchId)
    .eq('checklist_date', date)
    .eq('section', section)
  if (error) throw error
  return count ?? 0
}

/** Stores one photo file and its details. */
export async function saveChecklistPhoto(options: {
  branchId: string
  date: string
  section: PhotoSection
  bytes: Uint8Array
  image: { mime: string; extension: string }
  session: StaffSession
}) {
  const { branchId, date, section, bytes, image, session } = options
  const supabase = getSupabaseAdmin()
  const storagePath = `${branchId}/${date}/${section}/${randomUUID()}.${image.extension}`

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, bytes, { contentType: image.mime, upsert: false })
  if (uploadError) throw uploadError

  const { error: insertError } = await supabase.from('checklist_photos').insert({
    branch_id: branchId,
    checklist_date: date,
    section,
    storage_path: storagePath,
    taken_by_name: session.name,
    taken_by_account_id: session.accountId,
  })
  if (insertError) {
    // Don't leave a file behind that nothing points to.
    await supabase.storage.from(BUCKET).remove([storagePath])
    throw insertError
  }
}

/** Loads one photo's details (for the delete permission check). */
export async function getChecklistPhoto(id: string) {
  const { data, error } = await getSupabaseAdmin()
    .from('checklist_photos')
    .select('id, storage_path, checklist_date')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return data as { id: string; storage_path: string; checklist_date: string } | null
}

/** Deletes a photo's file and its details. */
export async function deleteChecklistPhoto(photo: { id: string; storage_path: string }) {
  const supabase = getSupabaseAdmin()
  const { error: removeError } = await supabase.storage.from(BUCKET).remove([photo.storage_path])
  if (removeError) throw removeError
  const { error } = await supabase.from('checklist_photos').delete().eq('id', photo.id)
  if (error) throw error
}
