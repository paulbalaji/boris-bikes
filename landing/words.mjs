// The words of the landing page that are also given to search engines and AI assistants, so that all three always say the same. Used by tools/landing.mjs.
/** One London day: the films behind the first screen. fine: there is an AV1 copy too; at: where it starts (metres, as in the game) and which way it faces (degrees from north). */
export const DAY = [
  { id: 'westminster', fine: 1, hour: '8:10', place: 'Westminster Bridge', at: [480, 782, 270] },
  { id: 'mall', fine: 1, hour: '13:00', place: 'The Mall', at: [-600, 510, 236] },
  { id: 'stpauls', fine: 1, hour: '18:40', place: 'St Paul’s', at: [1840, -652, 80] },
  { id: 'tower', fine: 1, hour: '19:50', place: 'Tower Bridge', at: [3660, 262] },
  { id: 'albert', fine: 1, hour: '20:30', place: 'Albert Bridge', at: [-2660, 2910] },
  { id: 'soho', fine: 1, hour: '22:15', place: 'Shaftesbury Avenue', at: [-370, -355] },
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
  { id: 'sights', title: 'See the sights from the saddle', says: 'There are 66 to ride past, from the Natural History Museum to Canary Wharf. Stop for a photograph and it goes in your album.', alt: 'Pigeons take off in Trafalgar Square, then Big Ben in the evening sun and the London Eye lit up at dusk' },
  { id: 'jobs', title: 'Deliver something odd', says: 'Fifteen jobs send you across town against the clock: tea for a guard, cream tea for a judge, one lost corgi. If it’s raining in London, you get wet.', alt: 'Riding down Cheapside past a red bus, then through Soho at night in the rain' },
  { id: 'wander', title: 'Or go nowhere in particular', says: 'Find the 30 golden bells hidden in mews and alleys, or follow the tour of 21 startup offices. With a smart trainer or a power meter you pedal for real.', alt: 'A wheelie in Covent Garden while people cheer, then a ride past Battersea Power Station in the evening' },
];
export const FAQ = [
  ['What is Boris Bikes?', 'Boris Bikes is a free 3D cycling game set in central London. You take a hire bike from one of 407 real docking stations and ride real streets in your web browser, past 66 landmarks, with deliveries to make and golden bells to find.'],
  ['Is Boris Bikes free?', 'Yes. It is a free browser game with no account, no download and no purchases. The code is open source under the MIT licence.'],
  ['What do I need to play it?', 'A laptop or desktop computer with an up-to-date browser. The first visit loads about 50 MB, so give it a moment on a slow connection.'],
  ['Does it work on a phone?', 'It is made for a computer for now. It has touch controls and you can try it, but the city needs more memory than many phones have.'],
  ['Which part of London can I ride in?', 'About 50 square kilometres: from Chelsea and South Kensington in the west, through Westminster, Soho and the City, to Shoreditch, Limehouse and Canary Wharf in the east. East London loads as you ride towards it.'],
  ['Are the streets real?', 'Yes. Streets, buildings and trees come from OpenStreetMap and Overture Maps, and the docks from Transport for London’s open data.'],
  ['What is there to do?', 'Ride where you like, or take on 15 timed deliveries, photograph 66 sights for your album, find 30 golden bells and follow a tour of 21 real startup offices. The game opens at London’s real time and in its real weather, and you can change both in the menu for that visit.'],
  ['Is it the real time and weather in London?', 'Yes. Each ride opens at the hour it is in London, with the sun where it really stands and the weather from the latest airport report. You can choose another time or weather in the menu for that visit.'],
  ['How do I steer?', 'W pedals, A and D steer, S brakes and Shift sprints. M opens the map. The arrow keys work too.'],
  ['Can I choose who rides?', 'Not yet. You ride as Rosie, a Londoner in a mustard jacket. The other riders on this page were filmed in the game and are people you pass in its streets.'],
  ['Can I use a smart trainer?', 'Yes. Smart trainers, smart bikes, power meters and heart rate straps connect over Bluetooth in Chrome and Edge. Your watts move the bike, and you can keep the ride as a .fit file.'],
  ['What is a Boris bike?', 'It is the nickname of London’s public hire bikes, launched in 2010 when Boris Johnson was mayor. Today the scheme is called Santander Cycles. This game is independent and is not connected with it.'],
  ['Who hosts Boris Bikes?', 'Boris Bikes is hosted by Terminum AI, a cloud platform that deploys and maintains applications. It is made by Terminum Labs.'],
];
