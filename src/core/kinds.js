import { readSpec } from './spec.js';

// What common websites usually need, so one line like "a website for my salon" is enough to start.
// This is general knowledge we wrote down, not something the client said, so every piece it adds is marked `usual`.
// needs: [piece, what to call it, why]. items: [picture, name, detail, price, group].
export const KINDS = {
  salon: { words: 'salons?|spas?|barbers?|barbershop|hairdressers?|hair ?cut|nails?|beauty|parlou?rs?|make-?up', name: 'Salon websites', brand: 'Your Salon', colour: '#a03a64', line: 'Look good. Feel like yourself.', about: 'Hair, skin and nails by people who listen first.', section: 'Our services', action: 'Book now', pic: '💇',
    needs: [['list', 'Services', 'People first check what you offer.'], ['price', 'Prices', 'People compare prices before they book.'], ['calendar', 'Booking date', 'Most visits start with picking a day.'], ['button', 'Book button', 'Booking should be one obvious tap.'], ['image', 'Photos', 'People choose a salon by its work.'], ['map', 'Location', 'New customers need to find you.']],
    items: [['✂️', 'Haircut', '45 minutes', 25, 'Hair'], ['🎨', 'Hair colour', '2 hours', 70, 'Hair'], ['💨', 'Blow dry', '30 minutes', 20, 'Hair'], ['💅', 'Manicure', '40 minutes', 22, 'Nails'], ['🦶', 'Pedicure', '50 minutes', 28, 'Nails'], ['🧖', 'Facial', '1 hour', 45, 'Skin'], ['💆', 'Head massage', '30 minutes', 30, 'Skin']] },
  food: { words: 'restaurants?|caf[eé]s?|coffee|baker(?:y|ies)|pizz\\w+|food|hot ?dogs?|burgers?|tacos?|ice ?creams?|diners?|bistro|cakes?|catering', name: 'Restaurant websites', brand: 'Your Kitchen', colour: '#a63d14', line: 'Good food, made today.', about: 'Fresh from our kitchen to your table.', section: 'The menu', action: 'Reserve a table', pic: '🍽️',
    needs: [['list', 'Menu', 'The menu is what most people came for.'], ['price', 'Prices', 'People check prices before they visit.'], ['image', 'Food photos', 'Photos make people hungry.'], ['calendar', 'Table booking', 'Guests want to reserve a day.'], ['map', 'Location', 'Guests need to find you.'], ['button', 'Reserve button', 'Reserving should be one tap.']],
    items: [['🍅', 'Tomato soup', 'With warm bread', 7, 'Starters'], ['🥗', 'Garden salad', 'Leaves, seeds, lemon', 8, 'Starters'], ['🍝', 'Fresh pasta', 'Basil and garlic', 14, 'Mains'], ['🍕', 'Margherita', 'Stone baked', 13, 'Mains'], ['🍛', 'House curry', 'With rice', 15, 'Mains'], ['🍰', 'Lemon cake', 'Baked this morning', 6, 'Desserts'], ['☕', 'Coffee', 'Any way you like it', 4, 'Drinks']] },
  health: { words: 'clinics?|doctors?|dentists?|dental|hospitals?|physio\\w*|therap(?:y|ists?)|vets?|pharmac(?:y|ies)', name: 'Clinic websites', brand: 'Your Clinic', colour: '#0b6b74', line: 'Care that starts with listening.', about: 'See the right person, on a day that suits you.', section: 'How we can help', action: 'Book a visit', pic: '🩺',
    needs: [['list', 'Services', 'Patients check you treat their problem.'], ['calendar', 'Appointment date', 'Patients want to pick a day.'], ['input', 'Contact form', 'Some people need to ask first.'], ['map', 'Location', 'Patients need to find you.'], ['button', 'Book button', 'Booking should be one obvious tap.'], ['notify', 'Reminders', 'Reminders cut missed visits.']],
    items: [['🩺', 'General check-up', '20 minutes', 40, 'General'], ['🦷', 'Dental cleaning', '30 minutes', 55, 'Dental'], ['👁️', 'Eye test', '25 minutes', 35, 'General'], ['💉', 'Vaccination', '10 minutes', 20, 'General'], ['🦵', 'Physiotherapy', '45 minutes', 60, 'Therapy'], ['🧠', 'Counselling', '50 minutes', 65, 'Therapy']] },
  gym: { words: 'gyms?|fitness|yoga|pilates|crossfit|personal trainers?|dance (?:studio|class(?:es)?)', name: 'Gym websites', brand: 'Your Gym', colour: '#3f4a12', line: 'Start where you are.', about: 'Classes for every level, every day of the week.', section: 'Classes', action: 'Join a class', pic: '🏋️',
    needs: [['list', 'Classes', 'People look for a class that suits them.'], ['calendar', 'Class day', 'People plan around their week.'], ['price', 'Prices', 'Price decides who joins.'], ['image', 'Photos', 'People want to see the place first.'], ['button', 'Join button', 'Joining should be one obvious tap.'], ['login', 'Member login', 'Members check their own bookings.']],
    items: [['🧘', 'Morning yoga', '7:00, 1 hour', 12, 'Calm'], ['🏋️', 'Strength', '8:30, 45 minutes', 15, 'Strong'], ['🚴', 'Spin', '12:00, 45 minutes', 14, 'Cardio'], ['🥊', 'Boxing', '17:30, 1 hour', 16, 'Cardio'], ['🤸', 'Pilates', '18:30, 50 minutes', 13, 'Calm'], ['💃', 'Dance', '19:30, 1 hour', 12, 'Cardio']] },
  stay: { words: 'hotels?|hostels?|resorts?|bnb|guest ?houses?|homestays?|travel|tours?|trips?|holidays?|vacations?', name: 'Travel websites', brand: 'Your Stay', colour: '#1b5a7d', line: 'Stay somewhere worth remembering.', about: 'Pick your dates. We will take care of the rest.', section: 'Places to stay', action: 'Check dates', pic: '🏝️',
    needs: [['image', 'Photos', 'Photos sell the trip.'], ['calendar', 'Dates', 'Every booking starts with dates.'], ['price', 'Prices', 'People compare prices first.'], ['list', 'Places', 'People want to see their options.'], ['search', 'Search', 'People know where or what they want.'], ['map', 'Location', 'Where it is decides a lot.']],
    items: [['🌊', 'Sea view room', 'Sleeps 2', 120, 'Rooms'], ['🌿', 'Garden room', 'Sleeps 2', 95, 'Rooms'], ['👨‍👩‍👧', 'Family suite', 'Sleeps 5', 180, 'Suites'], ['🏡', 'Private cottage', 'Sleeps 4', 210, 'Suites'], ['🛶', 'River day trip', '6 hours', 45, 'Trips'], ['🥾', 'Guided hike', '4 hours', 30, 'Trips']] },
  learn: { words: 'schools?|colleges?|courses?|tuitions?|tutors?|tutoring|coaching|academy|e-?learning|students?', name: 'Course websites', brand: 'Your Academy', colour: '#4b3f9e', line: 'Learn something you will use.', about: 'Small groups, real teachers, no rush.', section: 'Courses', action: 'Enrol', pic: '📚',
    needs: [['list', 'Courses', 'Students look for the right course.'], ['search', 'Search', 'Students often know the subject.'], ['price', 'Fees', 'Families check fees early.'], ['calendar', 'Start date', 'Students plan around start dates.'], ['login', 'Student login', 'Students come back to their work.'], ['input', 'Question form', 'Parents often want to ask first.']],
    items: [['📐', 'Maths basics', '8 weeks', 90, 'School'], ['🧪', 'Science lab', '10 weeks', 110, 'School'], ['💻', 'First website', '6 weeks', 120, 'Skills'], ['🎨', 'Drawing', '5 weeks', 70, 'Skills'], ['🗣️', 'Spoken English', '8 weeks', 85, 'Languages'], ['🇪🇸', 'Spanish', '8 weeks', 85, 'Languages']] },
  homes: { words: 'real ?estate|propert(?:y|ies)|houses?|apartments?|flats?|rentals?', name: 'Property websites', brand: 'Your Homes', colour: '#2f5d3a', line: 'Find the one with your light in it.', about: 'Homes we have walked through ourselves.', section: 'Homes', action: 'Book a viewing', pic: '🏡',
    needs: [['image', 'Photos', 'Nobody visits a home without photos.'], ['price', 'Prices', 'Price is the first thing people check.'], ['search', 'Search', 'People search by area.'], ['filter', 'Filters', 'People narrow by size or type.'], ['map', 'Map', 'Location matters most.'], ['input', 'Enquiry form', 'Buyers want to ask for a viewing.']],
    items: [['🏢', 'City flat', '2 bedrooms', 1200, 'Rent'], ['🏠', 'Garden house', '3 bedrooms', 1800, 'Rent'], ['🌇', 'Top-floor studio', '1 bedroom', 900, 'Rent'], ['🏡', 'Family home', '4 bedrooms', 320000, 'Buy'], ['🏘️', 'Town house', '3 bedrooms', 280000, 'Buy']] },
  shop: { words: 'shops?(?!-\\d)|stores?(?! (?:the|data|a|all|user))|e-?commerce|boutiques?|bookstores?|sell(?:s|ing)?|products?|jewell?ery|clothes|clothing', name: 'Online shops', brand: 'Your Shop', colour: '#1a5fb4', line: 'Things worth keeping.', about: 'Picked by hand and packed with care.', section: 'Shop everything', action: 'Start shopping', pic: '🛍️',
    needs: [['list', 'Products', 'People come to browse.'], ['price', 'Prices', 'Nobody buys without a price.'], ['image', 'Product photos', 'People buy what they can see.'], ['cart', 'Cart', 'People buy more than one thing.'], ['search', 'Search', 'Some people know what they want.'], ['heart', 'Wishlist', 'Many people save now and buy later.']],
    items: [['🕯️', 'Candle', 'Cedar and orange', 18, 'Home'], ['☕', 'Clay mug', 'Made by hand', 22, 'Home'], ['👜', 'Tote bag', 'Heavy cotton', 30, 'Wear'], ['🧣', 'Wool scarf', 'Soft grey', 45, 'Wear'], ['📓', 'Notebook', '160 pages', 12, 'Desk'], ['🖊️', 'Pen set', 'Three colours', 15, 'Desk'], ['🪴', 'Plant pot', 'Small', 20, 'Home']] },
  events: { words: 'events?|weddings?|concerts?|festivals?|part(?:y|ies)|tickets? (?:sales?|booking)|conferences?', name: 'Event websites', brand: 'Your Event', colour: '#7a2c86', line: 'Save the date.', about: 'One day, good people, plenty to remember.', section: 'What’s on', action: 'Save my place', pic: '🎉',
    needs: [['calendar', 'Date', 'The date is the first question.'], ['map', 'Venue', 'Guests need to get there.'], ['list', 'Programme', 'Guests want to know what happens when.'], ['button', 'Join button', 'Saying yes should be one tap.'], ['image', 'Photos', 'Photos set the mood.'], ['share', 'Share', 'Guests invite other guests.']],
    items: [['🥂', 'Welcome drinks', '17:00', 0, 'Evening'], ['🎤', 'Opening talk', '18:00', 0, 'Evening'], ['🎸', 'Live music', '19:00', 15, 'Evening'], ['🍲', 'Dinner', '20:00', 35, 'Evening'], ['🧺', 'Morning picnic', '10:00', 10, 'Day'], ['🎨', 'Workshop', '11:30', 20, 'Day']] },
  portfolio: { words: 'portfolios?|photograph(?:y|ers?)|freelancers?|artists?|resume|personal (?:web ?)?site', name: 'Portfolio websites', brand: 'Your Name', colour: '#29324a', line: 'Work I’m proud of.', about: 'A few projects, and the thinking behind them.', section: 'Selected work', action: 'Get in touch', pic: '✨',
    needs: [['image', 'Photos of work', 'The work should speak first.'], ['list', 'Projects', 'Visitors look through a few projects.'], ['text', 'About you', 'People hire people.'], ['input', 'Contact form', 'Every good visit ends with a message.'], ['button', 'Contact button', 'Getting in touch should be one tap.']],
    items: [['📷', 'City at night', 'Photography', 0, 'Photo'], ['🖼️', 'Gallery poster', 'Print design', 0, 'Design'], ['📱', 'Travel app', 'App design', 0, 'Design'], ['🎬', 'Short film', 'Direction', 0, 'Film'], ['🌄', 'Mountain series', 'Photography', 0, 'Photo']] },
  blog: { words: 'blogs?|magazines?|newsletters?|news|recipes?', name: 'Blogs', brand: 'Your Blog', colour: '#7a4a08', line: 'Worth ten quiet minutes.', about: 'New writing every week.', section: 'Latest', action: 'Start reading', pic: '📰',
    needs: [['list', 'Posts', 'Readers look for the newest posts.'], ['image', 'Photos', 'A picture gets the click.'], ['search', 'Search', 'Readers look for old posts.'], ['share', 'Share', 'Sharing is how blogs grow.'], ['chat', 'Comments', 'Readers like to reply.']],
    items: [['🌱', 'Starting small', '4 minute read', 0, 'Ideas'], ['🍞', 'Bread without fear', '6 minute read', 0, 'Food'], ['🚲', 'A week by bike', '8 minute read', 0, 'Travel'], ['📖', 'Books I reread', '5 minute read', 0, 'Ideas'], ['🏔️', 'Two days up high', '9 minute read', 0, 'Travel']] },
  dashboard: { words: 'dashboards?|admin panels?|back ?office|trackers?', name: 'Dashboards',
    needs: [['list', 'Records', 'People come to see what is there.'], ['search', 'Search', 'People look for one thing at a time.'], ['filter', 'Filters', 'People narrow a long list.'], ['chart', 'Chart', 'People want the trend at a glance.']] },
  business: { words: 'web ?sites?|landing pages?|home ?pages?', name: 'Most websites', brand: 'Your Business', colour: '#1f5673', line: 'Good work, done properly.', about: 'Tell us what you need. We will take it from there.', section: 'What we do', action: 'Get in touch', pic: '👋', unsure: true,
    needs: [['list', 'What you offer', 'Visitors first ask what you do.'], ['image', 'Photos', 'Photos show you are real.'], ['button', 'Main button', 'Visitors need one obvious next step.'], ['input', 'Contact form', 'Visitors want to ask something.'], ['map', 'Location', 'Local customers need to find you.']],
    items: [['🧰', 'First service', 'What it includes', 40, 'Popular'], ['⭐', 'Second service', 'What it includes', 60, 'Popular'], ['📦', 'Third service', 'What it includes', 80, 'More'], ['🤝', 'Fourth service', 'What it includes', 100, 'More']] },
};

const at = (key, text) => text.search(new RegExp(`(?<![\\p{L}\\p{N}])(?:${KINDS[key].words})(?![\\p{L}\\p{N}])`, 'iu'));

// The kind named first wins: "a website for my salon, near the school" is a salon.
export function kindOf(text) {
  const t = String(text || '');
  const first = t.split('\n').find((l) => l.trim()) || '';
  // A bug report that mentions a salon is not a request for a salon website.
  if (/^\W*(?:fix|bug|error|crash|update|upgrade|refactor|remove|investigate)\b/i.test(first)) return null;
  if (!/\b(?:web ?sites?|sites?|(?:web|home|landing) ?pages?|pages?|apps?|stores?|shops?|dashboards?|panels?|trackers?|portals?|blogs?|portfolios?|screens?)\b/i.test(t)) return null;
  if (at('dashboard', first) >= 0) return 'dashboard';
  const found = Object.keys(KINDS).filter((k) => k !== 'business').map((k) => [k, at(k, t)]).filter(([, i]) => i >= 0).sort((a, b) => a[1] - b[1]);
  return found[0]?.[0] || (at('business', t) >= 0 ? 'business' : null);
}

// What people wrote comes first and always wins. The agent's plan, or our own list, only fills the gaps.
export function inferSpec(sources, plan = null) {
  const spec = readSpec(sources);
  const kind = kindOf(sources[0]?.text);
  const k = plan || KINDS[kind];
  for (const [type, , why] of k?.needs || []) {
    const name = k.name.replace(/^./, (c) => c.toLowerCase());
    spec[type] ||= { says: 'yes', usual: true, evidence: [{ quote: why, title: k.ai ? `AI suggestion for ${name}` : `Usual for ${name}`, url: null, usual: true }] };
  }
  return { spec, kind };
}
