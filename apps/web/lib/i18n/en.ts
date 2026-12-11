/** English: the source. Every other language is checked against these keys and {placeholders} (test/i18n.test.ts). */
export const en = {
  'common.save': 'Save', 'common.cancel': 'Cancel', 'common.back': 'Back',

  'home.tagline': 'Buy the city, one street at a time.',
  'home.splash': 'Buy the city. Collect the rent.',
  'home.loading': 'Loading board…',
  'home.continue': 'Continue game', 'home.continueNote': 'Round {round}, {players} players',
  'home.pass': 'Pass and play', 'home.passNote': 'One phone, 2 to 6 players',
  'home.joinQr': 'Join with QR code', 'home.joinQrNote': 'Scan a friend’s screen or type a code',
  'home.online': 'Play online with friends', 'home.onlineNote': 'Needs data',
  'home.wifi': 'Host on Wi-Fi or hotspot', 'home.wifiNote': 'No internet needed',
  'home.howto': 'How to play', 'home.profile': 'Profile', 'home.settings': 'Settings',

  'resume.title': 'Resume your game?', 'resume.game': 'Game', 'resume.gameValue': 'Round {round} · {players} players',
  'resume.cash': 'Your cash', 'resume.resume': 'Resume', 'resume.new': 'Start new game',
  'saved.phone': 'Saved on this phone', 'saved.now': 'Saved just now',
  'saved.minute': 'Saved 1 minute ago', 'saved.minutes': 'Saved {n} minutes ago',
  'saved.hour': 'Saved 1 hour ago', 'saved.hours': 'Saved {n} hours ago',
  'saved.day': 'Saved 1 day ago', 'saved.days': 'Saved {n} days ago',

  'settings.title': 'Settings', 'settings.intro': 'Saved on this phone. They apply the next time a screen opens.',
  'settings.sound': 'Sound', 'settings.soundNote': 'Dice, rent and card sounds', 'settings.vibration': 'Vibration',
  'settings.language': 'Language', 'settings.access': 'Accessibility', 'settings.rules': 'House rules',
  'lang.title': 'Language', 'lang.intro': 'Pick the language for the screens translated so far. Anything not yet translated stays in English.',
  'lang.default': 'Default', 'lang.naija': 'Naija style',
  'access.title': 'Accessibility',
  'access.largeText': 'Larger text',
  'access.colourBlind': 'Colour-blind-safe groups', 'access.colourBlindNote': 'Adds a pattern to each colour group on the board',
  'access.reduceMotion': 'Reduce motion', 'access.reduceMotionNote': 'Dice and tokens jump instead of moving',
  'access.reader': 'Screen reader hints',
  'access.haptics': 'Haptics', 'access.hapticsNote': 'Short buzz when dice land',
  'access.dataSaver': 'Data saver', 'access.dataSaverNote': 'Online play: smaller game updates and a slower room list. Applies the next time you join a room',

  'profile.aria': 'Profile', 'profile.player': 'Player', 'profile.since': 'Plays since {date}', 'profile.new': 'New player',
  'profile.record': 'Your record', 'profile.games': 'Games', 'profile.wins': 'Wins', 'profile.rate': 'Win rate',
  'profile.token': 'Token', 'profile.tokenAria': 'Token colour', 'profile.tokenNote': 'Used for you in new games, on this phone and online.',
  'profile.savedHere': 'Your record is saved on this phone.',
  'profile.signedInAs': 'Signed in as', 'profile.keptOnline': 'Your record is kept for you online.', 'profile.signOut': 'Sign out',
  'profile.saveProgress': 'Save your progress', 'profile.editName': 'Edit name', 'profile.yourName': 'Your name',
  'color.#0B6B3A': 'Green', 'color.#D4468B': 'Pink', 'color.#F28C28': 'Orange', 'color.#7EC8E3': 'Sky blue', 'color.#2D4F9E': 'Blue', 'color.#D9342B': 'Red',

  'signin.title': 'Save your progress', 'signin.sub': 'Keep stats and games across devices.', 'signin.sentTo': 'We emailed a code to {email}.',
  'signin.email': 'Email', 'signin.code': 'Code', 'signin.continue': 'Continue', 'signin.sending': 'Sending…',
  'signin.signIn': 'Sign in', 'signin.checking': 'Checking…', 'signin.otherEmail': 'Use a different email', 'signin.guest': 'Play as guest',
  'signin.off': 'Signing in is not switched on in this version yet. Your record is saved on this phone.',

  'controls.endTurn': 'End turn', 'controls.roll': 'Roll dice', 'controls.wait': 'Wait in traffic',
  'controls.properties': 'My properties', 'controls.trade': 'Trade',

  'pause.title': 'Paused', 'pause.sub': 'Round {round} · {name}’s turn',
  'pause.rules': 'Rules', 'pause.settings': 'Settings', 'pause.log': 'Game log', 'pause.deck': 'Card deck', 'pause.properties': 'My properties',
  'pause.resume': 'Resume', 'pause.confirm': 'Leave for good? Your cash is lost and your properties go back to the bank.',
  'pause.yesResign': 'Yes, resign', 'pause.stay': 'Stay in the game', 'pause.resign': 'Resign and leave',
  'pause.leave': 'Leave game', 'pause.saved': 'Your game stays saved on this phone.',
} as const;

export type Key = keyof typeof en;
export type Dict = Partial<Record<Key, string>>;
