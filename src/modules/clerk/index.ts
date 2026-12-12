// Public entry point of the clerk module: the device authorization flow.

export { getClerkUserId, pollDeviceToken, startDeviceAuthorization } from './clerk.service.js'
export { SLOW_DOWN_INCREMENT_SECONDS } from './clerk.constants.js'
export type { DeviceAuthorization, DevicePollResult } from './clerk.types.js'
