// Compatibility re-export for local JSON RSVP storage.
// Separated storage adapters now live under server/storage/.
export {
  createLocalJsonRsvpStore as createRsvpStore,
  createLocalJsonRsvpStore,
  resolveRsvpStorePath,
} from './storage/localJsonStore.js';
