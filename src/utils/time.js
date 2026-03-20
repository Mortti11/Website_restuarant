import { BUSINESS_TIMEZONE } from '../config/site'

const WEEKDAY_TO_INDEX = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 0,
}

const businessTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: BUSINESS_TIMEZONE,
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

export function getBusinessTimeParts(date = new Date()) {
  const parts = {}

  businessTimeFormatter.formatToParts(date).forEach(({ type, value }) => {
    if (type !== 'literal') {
      parts[type] = value
    }
  })

  return {
    weekday: WEEKDAY_TO_INDEX[parts.weekday],
    hour: Number(parts.hour),
    minute: Number(parts.minute),
  }
}

export function getMinutesSinceMidnight({ hour, minute }) {
  return hour * 60 + minute
}

export function formatBusinessTime(minutes, language) {
  const hour = Math.floor(minutes / 60)
  const minute = minutes % 60

  if (language === 'fi') {
    return minute === 0 ? `${hour}` : `${hour}.${String(minute).padStart(2, '0')}`
  }

  const hour12 = ((hour + 11) % 12) + 1
  const suffix = hour < 12 ? 'am' : 'pm'

  return minute === 0
    ? `${hour12} ${suffix}`
    : `${hour12}:${String(minute).padStart(2, '0')} ${suffix}`
}
