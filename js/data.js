// The seven colors and every sentence the voice says. tools/lines.mjs reads this file to list the recordings.
export const COLORS = [
  { id: 'red', en: 'Red', ko: '빨강', zh: '红色', hex: '#e8322b', facts: ['I am at the top of the rainbow.', 'Strawberries and apples look like me.', 'Fire trucks look like me, too.'], hint: 'Maybe an apple?' },
  { id: 'orange', en: 'Orange', ko: '주황', zh: '橙色', hex: '#ff8a14', facts: ['Carrots and pumpkins look like me.', 'The sky looks like me when the sun goes down.', 'Mix two paints, and you can make me!'], hint: 'Maybe a carrot?' },
  { id: 'yellow', en: 'Yellow', ko: '노랑', zh: '黄色', hex: '#ffd21a', facts: ['Bananas and lemons look like me.', 'Baby ducks look like me.', 'I look bright, like sunshine.'], hint: 'Maybe a banana?' },
  { id: 'green', en: 'Green', ko: '초록', zh: '绿色', hex: '#2fae4a', facts: ['I am right in the middle of the rainbow.', 'Leaves and frogs look like me.', 'Mix two paints, and you can make me!'], hint: 'Maybe a leaf?' },
  { id: 'blue', en: 'Blue', ko: '파랑', zh: '蓝色', hex: '#1e8cf0', facts: ['The sky looks like me on a sunny day.', 'The sea looks like me, too.', 'Some little birds look like me.'], hint: 'Maybe a cup?' },
  { id: 'indigo', en: 'Indigo', ko: '남색', zh: '靛色', hex: '#2b2f94', facts: ['I look like the sky at night.', 'Jeans often look like me.', 'I am very dark, so look closely to find me.'], hint: 'Maybe your jeans?' },
  { id: 'purple', en: 'Purple', ko: '보라', zh: '紫色', hex: '#9a3fd1', facts: ['I am at the bottom of the rainbow.', 'Grapes and eggplants look like me.', 'Mix two paints, and you can make me!'], hint: 'Maybe a crayon?' },
];
export const BY = Object.fromEntries(COLORS.map((c, i) => [c.id, { ...c, i }])), IDS = COLORS.map(c => c.id);
export const GAMES = ['blocks', 'mix', 'train', 'stack', 'song', 'pop'];
/** Monday is red ... Sunday is purple: the color to look for at home. */
export const colorOf = date => IDS[(date.getDay() + 6) % 7];
export const pick = l => l[Math.random() * l.length | 0];
export const shuffle = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
export const NUM = 'zero one two three four five six seven eight nine ten'.split(' ');
const cap = s => s[0].toUpperCase() + s.slice(1);

/** What the cars of the train carry. */
export const THINGS = { red: ['strawberry', 'apple'], orange: ['carrot', 'pumpkin'], yellow: ['banana', 'duck'], green: ['frog', 'leaf'], blue: ['whale', 'cup'], indigo: ['umbrella', 'boots'], purple: ['grapes', 'eggplant'] };
/** The places and the patterns of the daily rainbows. 7 places x 9 patterns: 63 days until one comes back. */
export const PLACES = [['meadow', 'A rainbow over the flowers!'], ['sea', 'A rainbow over the sea!'], ['snow', 'A rainbow over the snow!'], ['autumn', 'A rainbow over the autumn trees!'], ['desert', 'A rainbow over the desert!'], ['sunset', 'A rainbow in the evening sky!'], ['town', 'A rainbow over a little town!']];
export const PATTERNS = [['plain', 'It is smooth and shiny.'], ['stars', 'It is full of stars.'], ['dots', 'It has lots of dots.'], ['hearts', 'It is full of hearts.'], ['candy', 'It has stripes, like candy.'], ['waves', 'It has little waves.'], ['flowers', 'It is full of flowers.'], ['glitter', 'It sparkles!'], ['checks', 'It has little squares.']];
/** Something small to do away from the screen, one per day. */
export const OFFSCREEN = ['Paint a rainbow on paper. Any color you like!', 'Look for a rainbow in a soap bubble.', 'Put your crayons in rainbow order.', 'Count the colors on your shirt.', 'Draw a raindrop with a big smile.', 'Build a tall tower with your blocks.', 'Tonight, look out the window. What can you see?'];

export const TX = {
  turn: 'Your turn!', yes: 'Yes!', hooray: 'Hooray!',
  home: { hi: 'Welcome to Rainbow Land!', gray: 'Oh no! The rainbow lost its colors.', look: 'Drag your finger to look around.', tap: 'Tap a raindrop to say hello.', call: 'Listen! Someone is calling you.', help: 'Tap the big round button to help!', play: 'Tap a picture to play a game!', sunny: 'Look! The sun is shining today, because you helped us!' },
  prism: { here: 'Here is the sun, and here is a prism.', turn: 'Turn the prism with your finger, and make a rainbow!', why: 'Sunlight goes into the prism, and a rainbow comes out!', far: 'Pull it far away, and the rainbow gets big.', near: 'Come close, and it gets small.', big: 'Wow, what a big rainbow!', small: 'Look, a tiny little rainbow!', up: 'It goes up, up, up to the sky!', down: 'It shines down on the grass!', none: 'Where are the colors? Turn it a little more!' },
  fly: { guide: ['Let\'s fly to the rainbow!', 'Drag the plane with your finger.', 'Catch the raindrops!'], idle: 'Drag the plane to a raindrop.', end: 'We are here!' },
  visit: { hello: 'Hello!', gray: 'It is so gray here.', help: 'Can you help us to find our colors?', start: 'Tap the picture to start!', choose: 'What do you want to do next? You choose!' },
  mix: { guide: ['Let\'s mix some paint!', 'First, make a guess.', 'Then drag the paint into the pond, and stir, stir, stir!'], ask: 'What color will they make? Make a guess!', put: 'Now drag the paint into the pond.', more: 'And one more!', stir: 'Stir it with your finger!', stirs: 'Round and round!', right: 'You guessed right!', other: 'What a surprise!', end: 'You are a great painter!' },
  stack: { guide: ['Let\'s build a rainbow!', 'Start with the biggest one.', 'Drag it to the right place.'], next: 'What comes next?', big: 'Find the biggest one.', small: 'That one is too small.', done: 'You built a rainbow!', gone: 'Oh no! One color flew away.', which: 'Which one is missing?', no: 'Not that one. Look again.' },
  song: { guide: ['Listen to the rain!', 'The raindrops play a little song.', 'Then you play the same song.'], listen: 'Listen.', again: 'Almost! Listen again.', good: ['Perfect!', 'Great!', 'Exactly!'], more: 'Here is another song.', all: 'Now let\'s play together! Follow the light.', end: 'What beautiful music!' },
  train: { guide: ['The rainbow train is here!', 'Look at the colors, one by one.', 'When the train is in the tunnel, remember the colors.', 'Then tap the color that comes out first.'], look: 'Remember the colors!', first: 'Which color comes out first?', next: 'What comes next?', back: 'Look! The train is going backwards.', now: 'Which color comes out first now?', gone: 'Look! One car is still in the tunnel.', which: 'Which one is missing?', peek: 'Let\'s peek inside!', end: 'What a good memory!', go: 'Here we go! Choo choo!' },
  blocks: { guide: ['Let\'s play with color blocks!', 'Look closely, and think about it.', 'Then choose your answer.'], next: 'Look at the pattern. Which block comes next?', gap: 'Look at the pattern. Which block is missing?', drag: 'Drag the block into the empty place.', again: 'Almost! Look at the colors again.', found: 'You found the pattern!', colors: 'How many colors can you see?', many: 'How many are there?', most: 'Which color has the most blocks?', together: 'Let\'s count together.', watch: 'Watch me build!', hide: 'Some blocks are hiding behind. How many are hiding?', why: 'Blocks cannot float in the air. Something is holding them up.', peek: 'Let\'s peek inside!', here: 'Here they are!', so: 'So, how many are hiding?', end: 'You are a super thinker!' },
  pop: { guide: ['Look at all the bubbles!', 'Listen to the color, and pop only that color.', 'Let the other bubbles fly away.'], no: 'Not this one. Let it fly away.', good: 'Great!', giant: 'Wow! A giant rainbow bubble!', now: 'Pop the big bubble!', end: 'Pop, pop, pop!' },
  find: { one: 'One more color!', look: 'Look around your home. Can you find something in this color?', tap: 'When you find it, tap the big button.', idle: 'Look in your room. Look in the kitchen.', yes: 'You found it!' },
  raise: { all: 'All the colors are back!', need: 'A rainbow needs rain and sunshine.', cloud: 'Drag the cloud to make some rain.', sun: 'Now drag the sun up, up, up!', wow: 'Look! A rainbow!', why: 'Sunlight and raindrops make a rainbow.', touch: 'You can touch it! Slide your finger over the colors.', touched: 'You touched the rainbow!', today: 'This is your rainbow for today.', bye: 'The rainbow is going away now. Bye-bye, rainbow!' },
  bed: { night: 'The raindrops are sleepy now. Good night!', hush: 'Hush. The raindrops are sleeping. See you tomorrow!', bye: 'See you tomorrow!', soon: 'The raindrops are getting sleepy. You can play one more game!' },
  // sentences with a color inside: the voice reads the color in English, Korean and Chinese
  name: id => `{${id}}!`, am: id => `I am {${id}}.`, is: id => `It is {${id}}!`, this: id => `This is {${id}}.`, back: id => `Welcome back, {${id}}!`, call: id => `Pop {${id}}!`, look: id => `Look for {${id}}.`, count: n => cap(NUM[n]) + '!',
};
