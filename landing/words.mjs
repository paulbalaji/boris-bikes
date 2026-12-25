// The words of the landing page that are also given to search engines and AI assistants, so that all three always say the same. Used by tools/landing.mjs.
/** One London day: the films behind the first screen. fine: there is an AV1 copy too; light and rain: what the ride starts with; at: where it starts (metres, as in the game) and which way it faces (degrees from north). */
export const DAY = [
  { id: 'westminster', fine: 1, hour: '8:10', place: 'Westminster Bridge', when: 'in the morning', light: 'morning', at: [480, 782, 270] },
  { id: 'mall', fine: 1, hour: '13:00', place: 'The Mall', when: 'after lunch', light: 'noon', at: [-600, 510, 236] },
  { id: 'stpauls', fine: 1, hour: '18:40', place: 'St Paul’s', when: 'in the golden hour', light: 'golden', at: [1840, -652, 80] },
  { id: 'tower', fine: 1, hour: '19:50', place: 'Tower Bridge', when: 'at sunset', light: 'golden', at: [3660, 262] },
  { id: 'albert', fine: 1, hour: '20:30', place: 'Albert Bridge', when: 'at dusk', light: 'golden', at: [-2660, 2910] },
  { id: 'soho', fine: 1, hour: '22:15', place: 'Shaftesbury Avenue', when: 'at night, in the rain', light: 'night', rain: 1, at: [-370, -355] },
];
/** Where the ride across the map stops. at: its share of the way is in route.json. */
export const STOPS = [
  { id: 'albert', name: 'Albert Bridge', says: 'It is known as the Trembling Lady. Signs still ask marching troops to break step.' },
  { id: 'mall', name: 'Buckingham Palace', says: 'A palace of 775 rooms at the end of The Mall.' },
  { id: 'westminster', name: 'Westminster', says: 'Big Ben is the bell, not the tower. It first rang in 1859.' },
  { id: 'soho', name: 'Piccadilly Circus', says: 'The winged archer is Anteros, though everyone says Eros.' },
  { id: 'stpauls', name: 'St Paul’s Cathedral', says: 'Ride up Ludgate Hill and the dome fills the end of the street.' },
  { id: 'tower', name: 'Tower Bridge', says: 'Opened in 1894. The bascules still lift for tall ships.' },
];
export const SHOTS = [
  { id: 'sights', title: 'See the sights from the saddle', says: 'There are 56 to ride past, from the Natural History Museum to Tower Bridge. Stop for a photograph and it goes in your album.', alt: 'Pigeons take off in Trafalgar Square, then Big Ben in the evening sun and the London Eye lit up at dusk' },
  { id: 'jobs', title: 'Deliver something odd', says: 'Fifteen jobs send you across town against the clock: tea for a guard, cream tea for a judge, one lost corgi. Rain is optional.', alt: 'Riding down Cheapside past a red bus, then through Soho at night in the rain' },
  { id: 'wander', title: 'Or go nowhere in particular', says: 'Find the 30 golden bells hidden in mews and alleys, or follow the tour of 21 startup offices. With a smart trainer or a power meter you pedal for real.', alt: 'A wheelie in Covent Garden while people cheer, then a ride past Battersea Power Station in the evening' },
];
export const FAQ = [
  ['What is Boris Bikes?', 'Boris Bikes is a free 3D cycling game set in central London. You take a hire bike from one of 303 real docking stations and ride real streets in your web browser, past 56 landmarks, with deliveries to make and golden bells to find.'],
  ['Is Boris Bikes free?', 'Yes. It is a free browser game with no account, no download and no purchases. The code is open source under the MIT licence.'],
  ['What do I need to play it?', 'A laptop or desktop computer with an up-to-date browser. The first visit loads about 50 MB, so give it a moment on a slow connection.'],
  ['Does it work on a phone?', 'It is made for a computer for now. It has touch controls and you can try it, but the city needs more memory than many phones have.'],
  ['Which part of London can I ride in?', 'About 8 by 5 kilometres of central London: from Chelsea and South Kensington in the west, through Westminster, Soho and the City, to Tower Bridge in the east.'],
  ['Are the streets real?', 'Yes. Streets, buildings and trees come from OpenStreetMap and Overture Maps, and the docks from Transport for London’s open data.'],
  ['What is there to do?', 'Ride where you like, or take on 15 timed deliveries, photograph 56 sights for your album, find 30 golden bells and follow a tour of 21 real startup offices. You can ride in the morning, at noon, in the golden hour or at night, dry or in the rain.'],
  ['How do I steer?', 'W pedals, A and D steer, S brakes and Shift sprints. M opens the map. The arrow keys work too.'],
  ['Can I choose who rides?', 'Not yet. You ride as Rosie, a Londoner in a mustard jacket. The other riders on this page were filmed in the game and are people you pass in its streets.'],
  ['Can I use a smart trainer?', 'Yes. Smart trainers, smart bikes, power meters and heart rate straps connect over Bluetooth in Chrome and Edge. Your watts move the bike, and you can keep the ride as a .fit file.'],
  ['What is a Boris bike?', 'It is the nickname of London’s public hire bikes, launched in 2010 when Boris Johnson was mayor. Today the scheme is called Santander Cycles. This game is independent and is not connected with it.'],
  ['Who hosts Boris Bikes?', 'Boris Bikes is hosted by Terminum AI, a cloud platform that deploys and maintains applications. It is made by Terminum Labs.'],
];
