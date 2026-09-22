import type { WriteDb } from 'src/write/writeDb'

// Deletes all rows of the write model. The order follows the foreign keys.
export async function resetWriteModel(db: WriteDb): Promise<void> {
  await db.message.deleteMany()
  await db.channelMember.deleteMany()
  await db.channel.deleteMany()
  await db.user.deleteMany()
}
