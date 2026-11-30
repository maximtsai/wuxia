import type { Session } from './types';

const LOG_LIMIT = 40;

/** Appends a message to the bounded session log. */
export function log(s: Session, message: string) {
  s.log.push(message);
  if (s.log.length > LOG_LIMIT) s.log.splice(0, s.log.length - LOG_LIMIT);
}
