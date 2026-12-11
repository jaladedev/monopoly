import type { Dict } from './en';

/** Hausa. Needs a read-through by a native speaker (words and hooked letters) before release. */
export const ha: Dict = {
  'common.save': 'Ajiye', 'common.cancel': 'Soke', 'common.back': 'Koma',

  'home.tagline': 'Sayi birnin, titi ɗaya a lokaci guda.',
  'home.splash': 'Sayi birnin. Karɓi hayar.',
  'home.loading': 'Ana ɗora allo…',
  'home.continue': 'Ci gaba da wasa', 'home.continueNote': 'Zagaye {round}, ƴan wasa {players}',
  'home.pass': 'Wasa a waya ɗaya', 'home.passNote': 'Waya ɗaya, mutum 2 zuwa 6',
  'home.joinQr': 'Shiga da lambar QR', 'home.joinQrNote': 'Duba allon abokinka ko ka rubuta lamba',
  'home.online': 'Yi wasa ta intanet da abokai', 'home.onlineNote': 'Yana buƙatar data',
  'home.wifi': 'Karɓi baƙi ta Wi-Fi ko hotspot', 'home.wifiNote': 'Ba sai da intanet ba',
  'home.howto': 'Yadda ake wasa', 'home.profile': 'Bayanina', 'home.settings': 'Saituna',

  'resume.title': 'Ci gaba da wasanka?', 'resume.game': 'Wasa', 'resume.gameValue': 'Zagaye {round} · ƴan wasa {players}',
  'resume.cash': 'Kuɗinka', 'resume.resume': 'Ci gaba', 'resume.new': 'Fara sabon wasa',
  'saved.phone': 'An ajiye a wannan wayar', 'saved.now': 'An ajiye yanzu',
  'saved.minute': 'An ajiye minti ɗaya da ya wuce', 'saved.minutes': 'An ajiye mintuna {n} da suka wuce',
  'saved.hour': 'An ajiye awa ɗaya da ta wuce', 'saved.hours': 'An ajiye awanni {n} da suka wuce',
  'saved.day': 'An ajiye kwana ɗaya da ya wuce', 'saved.days': 'An ajiye kwanaki {n} da suka wuce',

  'settings.title': 'Saituna', 'settings.intro': 'An ajiye a wannan wayar. Za su fara aiki idan wani allo ya buɗe gaba.',
  'settings.sound': 'Sauti', 'settings.soundNote': 'Sautin dice, haya da katuna', 'settings.vibration': 'Girgiza',
  'settings.language': 'Harshe', 'settings.access': 'Taimakon amfani', 'settings.rules': 'Dokokin gida',
  'lang.title': 'Harshe', 'lang.intro': 'Zaɓi harshe don allunan da aka fassara. Waɗanda ba a fassara ba za su ci gaba da zama da Turanci.',
  'lang.default': 'Na asali', 'lang.naija': 'Salon Najeriya',
  'access.title': 'Taimakon amfani',
  'access.largeText': 'Manyan rubutu',
  'access.colourBlind': 'Rukunin launi masu dacewa da makafin launi', 'access.colourBlindNote': 'Yana ƙara zane a kowane rukunin launi a kan allo',
  'access.reduceMotion': 'Rage motsi', 'access.reduceMotionNote': 'Dice da alamu za su yi tsalle maimakon tafiya',
  'access.reader': 'Shawarwari ga mai karanta allo',
  'access.haptics': 'Girgizar taɓawa', 'access.hapticsNote': 'Ƙaramar girgiza idan dice ya sauka',
  'access.dataSaver': 'Tanadin data', 'access.dataSaverNote': 'Wasa ta intanet: ƙananan sabuntawa da jerin ɗakuna a hankali. Yana aiki idan ka sake shiga ɗaki',

  'profile.aria': 'Bayani', 'profile.player': 'Ɗan wasa', 'profile.since': 'Yana wasa tun {date}', 'profile.new': 'Sabon ɗan wasa',
  'profile.record': 'Bayanan wasanka', 'profile.games': 'Wasanni', 'profile.wins': 'Nasara', 'profile.rate': 'Kashi na nasara',
  'profile.token': 'Alama', 'profile.tokenAria': 'Launin alama', 'profile.tokenNote': 'Za a yi amfani da shi a wasanni sababbi, a wannan wayar da kuma ta intanet.',
  'profile.savedHere': 'An ajiye bayanan wasanka a wannan wayar.',
  'profile.signedInAs': 'Ka shiga a matsayin', 'profile.keptOnline': 'Ana adana maka bayanan wasanka ta intanet.', 'profile.signOut': 'Fita',
  'profile.saveProgress': 'Ajiye ci gabanka', 'profile.editName': 'Canja suna', 'profile.yourName': 'Sunanka',
  'color.#0B6B3A': 'Kore', 'color.#D4468B': 'Ruwan hoda', 'color.#F28C28': 'Lemu', 'color.#7EC8E3': 'Shuɗin sama', 'color.#2D4F9E': 'Shuɗi', 'color.#D9342B': 'Ja',

  'signin.title': 'Ajiye ci gabanka', 'signin.sub': 'Ka adana ƙididdiga da wasanninka a duk na’urori.', 'signin.sentTo': 'Mun aika lamba zuwa {email}.',
  'signin.email': 'Imel', 'signin.code': 'Lamba', 'signin.continue': 'Ci gaba', 'signin.sending': 'Ana aikawa…',
  'signin.signIn': 'Shiga', 'signin.checking': 'Ana dubawa…', 'signin.otherEmail': 'Yi amfani da wani imel', 'signin.guest': 'Yi wasa a matsayin baƙo',
  'signin.off': 'Ba a kunna shiga a wannan fasalin ba tukuna. An ajiye bayanan wasanka a wannan wayar.',

  'controls.endTurn': 'Kammala juyawarka', 'controls.roll': 'Jefa dice', 'controls.wait': 'Jira a cikin cunkoso',
  'controls.properties': 'Kadarorina', 'controls.trade': 'Musaya',

  'pause.title': 'An dakata', 'pause.sub': 'Zagaye {round} · juyawar {name}',
  'pause.rules': 'Dokoki', 'pause.settings': 'Saituna', 'pause.log': 'Tarihin wasa', 'pause.deck': 'Katuna', 'pause.properties': 'Kadarorina',
  'pause.resume': 'Ci gaba', 'pause.confirm': 'Ka bar wasan gaba ɗaya? Kuɗinka zai ɓace, kadarorinka kuma za su koma banki.',
  'pause.yesResign': 'Eh, na bari', 'pause.stay': 'Ci gaba da zama a wasan', 'pause.resign': 'Bari ka fita',
  'pause.leave': 'Bar wasan', 'pause.saved': 'Wasanka yana nan a ajiye a wannan wayar.',
};
