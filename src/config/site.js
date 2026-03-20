export const RESTAURANT_NAME = 'Ravintola Tarantupa'

export const BUSINESS_TIMEZONE = 'Europe/Helsinki'

export const CONTACT = {
  phoneDisplay: '09 273 3357',
  phoneHref: '092733357',
  address: 'Isonkivenkuja 4, 04300 Tuusula',
  mapsSearchUrl:
    'https://www.google.com/maps/search/?api=1&query=Isonkivenkuja+4+04300+Tuusula',
  mapEmbedUrl:
    'https://maps.google.com/maps?q=Ravintola+Tarantupa,+Isonkivenkuja+4,+04300+Tuusula,+Finland&t=&z=15&ie=UTF8&iwloc=&output=embed',
}

export const HOURS = {
  open: {
    weekdays: [1, 2, 3, 4, 5],
    startMinutes: 7 * 60,
    endMinutes: 15 * 60,
  },
  lunch: {
    weekdays: [1, 2, 3, 4, 5],
    startMinutes: 10 * 60,
    endMinutes: 14 * 60 + 30,
  },
}

export const PRICES = [
  { key: 'lounas', price: '13\u00a0\u20ac', tag: 'popular' },
  { key: 'keittolounas', price: '10\u00a0\u20ac', tag: null },
  { key: 'elakelainen', price: '11\u00a0\u20ac', tag: null },
  { key: 'takeaway', price: '12\u00a0\u20ac', tag: null },
  { key: 'kortit', price: '110\u00a0\u20ac', tag: 'bestValue' },
]

export const AFTER_LUNCH_PRICE = '11\u00a0\u20ac'
