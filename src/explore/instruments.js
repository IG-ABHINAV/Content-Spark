import { stops } from './layout.js'

// Local anchors on the hand-built objects in workshops.js. Inspecting a prop
// only chooses the next tool's initial view. It never generates or saves work.
const benches = [
  [
    [-.69, 1.98, -.245, 'Trend card', 'Browse sample ideas for timely posts.', { ideaMode: 'trending' }],
    [-.24, 1.52, -.245, 'Format card', 'Find a structure for your next post.', { ideaMode: 'competitor' }],
    [.66, 1.98, -.245, 'Tag card', 'Explore hashtag ideas by platform.', { ideaMode: 'hashtags' }],
  ],
  [
    [-.57, 1.34, -.18, 'Carriage return', 'Start a short, casual Instagram brief.', { exampleBrief: { platform: 'instagram', tone: 'casual', contentLength: 'short' } }],
    [0, 1.23, .12, 'Typewriter keys', 'Start a long, informative YouTube brief.', { exampleBrief: { platform: 'youtube', tone: 'informative', contentLength: 'long' } }],
    [.86, 1.21, -.1, 'Reference books', 'Start a professional LinkedIn brief.', { exampleBrief: { platform: 'linkedin', tone: 'professional' } }],
  ],
  [
    [-.19, 1.72, -.25, 'Calendar leaf', 'Review this month’s posting schedule.', {}],
    [1.12, 1.83, -.36, 'Station clock', 'Plan a post for tomorrow at 09:00 local time.', { tomorrow: true }],
  ],
  [
    [-.72, 1.37, .27, 'Text parcel', 'Preview the packed script as plain text before export.', { railwayExport: { format: 'txt' } }],
    [-.08, 1.5, .31, 'Data parcel', 'Check your exact JSON payload at the Packing Bench.', { railwayExport: { format: 'json' } }],
    [.61, 1.305, .24, 'Sheet parcel', 'Proof your CSV rows before downloading.', { railwayExport: { format: 'csv' } }],
  ],
  [
    [-.81, 1.74, -.29, 'Launch poster', 'Start with product announcements.', { board: 'business' }],
    [0, 1.74, -.29, 'Studio poster', 'See behind-the-scenes templates.', { board: 'lifestyle' }],
    [.81, 1.74, -.29, 'Tutorial poster', 'Browse technology and how-to templates.', { board: 'tech' }],
  ],
  [
    [-.47, 1.63, .421, 'Draft drawer', 'Revisit drafts saved in this browser.', { drawer: 'drafts' }],
    [.47, 1.63, .17, 'History drawer', 'Look through generated posts on this device.', { drawer: 'history' }],
  ],
  [
    [-.801, 1.32, .14, 'Red lever', 'See activity and move a scheduled departure.', { signal: 'Activity' }],
    [0, 1.32, .14, 'Amber lever', 'Compare topics in posts and drafts.', { signal: 'Topics' }],
    [.801, 1.32, .14, 'Green lever', 'Compare your saved work by platform.', { signal: 'Platforms' }],
  ],
]

export const instruments = benches.map((bench, i) => {
  const { x, z } = stops[i]
  const dir = z > 0 ? -1 : 1
  return bench.map(([dx, y, dz, name, hint, preset], slot) => ({
    i, slot, dir, name, hint, preset,
    x: x + (i < 4 ? 1.265 : 0) + dir * dx,
    y, z: z + dir * (dz - (i < 4 ? 1.129 : 2.316)),
  }))
})

export function toolState(item, now = new Date()) {
  if (!item?.preset.tomorrow) return { ...item?.preset, fromWalk: true }
  const day = new Date(now)
  day.setDate(day.getDate() + 1)
  const two = n => String(n).padStart(2, '0')
  const date = [day.getFullYear(), two(day.getMonth() + 1), two(day.getDate())].join('-')
  return { fromWalk: true, railwaySchedule: { date, time: '09:00' } }
}

// At most three stored points, only from the current room. No geometry
// traversal / allocations per frame. The ring follows the exact projected prop.
export function closestInstrument(index, pose, camera, scratch) {
  const choices = instruments[index]
  if (!choices) return null
  let best = null, score = 4.85
  for (const prop of choices) {
    const dist = Math.hypot(prop.x - pose.x, prop.z - pose.z)
    if (dist > score || (pose.z - prop.z) * prop.dir < .12) continue
    scratch.set(prop.x, prop.y, prop.z).project(camera)
    if (Math.abs(scratch.x) > .83 || Math.abs(scratch.y) > .61 || Math.abs(scratch.z) > 1) continue
    const cost = dist + Math.hypot(scratch.x, scratch.y) * 1.3
    if (cost < score) { best = prop; score = cost }
  }
  return best
}
