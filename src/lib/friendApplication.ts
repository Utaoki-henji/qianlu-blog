/** 与后端 friendApplicationInputSchema 保持一致的校验口径 */
export const HTTP_URL_PATTERN = /^https?:\/\/\S+$/i
export const AVATAR_PATTERN = /^(?:https?:\/\/\S+|\/(?!\/)[^\s]*)$/i

export type FriendApplicationValidationCode = 'invalid' | 'urlInvalid' | 'avatarInvalid'

export interface FriendApplicationFields {
  name: string
  url: string
  description: string
  avatar: string
}

export function validateFriendApplication(fields: FriendApplicationFields): FriendApplicationValidationCode | null {
  const name = fields.name.trim()
  const url = fields.url.trim()
  const avatar = fields.avatar.trim()
  if (!name || !url) return 'invalid'
  if (!HTTP_URL_PATTERN.test(url)) return 'urlInvalid'
  if (avatar && !AVATAR_PATTERN.test(avatar)) return 'avatarInvalid'
  return null
}
