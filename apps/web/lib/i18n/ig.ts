import type { Dict } from './en';

/** Igbo. Needs a read-through by a native speaker (words and dot-below marks) before release. */
export const ig: Dict = {
  'common.save': 'Chekwaa', 'common.cancel': 'Kagbuo', 'common.back': 'Laghachi',

  'home.tagline': 'Zụta obodo ahụ, otu okporo ụzọ n’otu oge.',
  'home.splash': 'Zụta obodo. Nweta ụgwọ ụlọ.',
  'home.loading': 'Bọọdụ na-abata…',
  'home.continue': 'Gaa n’ihu n’egwuregwu', 'home.continueNote': 'Gburugburu {round}, ndị egwuregwu {players}',
  'home.pass': 'Gwuo na otu ekwentị', 'home.passNote': 'Otu ekwentị, mmadụ 2 ruo 6',
  'home.joinQr': 'Sonye site na koodu QR', 'home.joinQrNote': 'Nyochaa ihuenyo enyi gị ma ọ bụ pịnye koodu',
  'home.online': 'Gwuo n’ịntanetị na ndị enyi', 'home.onlineNote': 'Ọ chọrọ data',
  'home.wifi': 'Kwado na Wi-Fi ma ọ bụ hotspot', 'home.wifiNote': 'Ọ chọghị ịntanetị',
  'home.howto': 'Otu esi egwu', 'home.profile': 'Profaịlụ m', 'home.settings': 'Ntọala',

  'resume.title': 'Gaa n’ihu n’egwuregwu gị?', 'resume.game': 'Egwuregwu', 'resume.gameValue': 'Gburugburu {round} · ndị egwuregwu {players}',
  'resume.cash': 'Ego gị', 'resume.resume': 'Gaa n’ihu', 'resume.new': 'Malite egwuregwu ọhụrụ',
  'saved.phone': 'Echekwara na ekwentị a', 'saved.now': 'Echekwara ugbu a',
  'saved.minute': 'Echekwara otu nkeji gara aga', 'saved.minutes': 'Echekwara nkeji {n} gara aga',
  'saved.hour': 'Echekwara otu awa gara aga', 'saved.hours': 'Echekwara awa {n} gara aga',
  'saved.day': 'Echekwara otu ụbọchị gara aga', 'saved.days': 'Echekwara ụbọchị {n} gara aga',

  'settings.title': 'Ntọala', 'settings.intro': 'Echekwara na ekwentị a. Ha ga-arụ ọrụ mgbe ọzọ ihuenyo ga-emepe.',
  'settings.sound': 'Olu', 'settings.soundNote': 'Olu dice, ụgwọ ụlọ na kaadị', 'settings.vibration': 'Ịma jijiji',
  'settings.language': 'Asụsụ', 'settings.access': 'Nnweta', 'settings.rules': 'Iwu ụlọ',
  'lang.title': 'Asụsụ', 'lang.intro': 'Họrọ asụsụ maka ihuenyo ndị a sụgharịrị. Ndị a na-asụgharịbeghị ga-anọgide n’Bekee.',
  'lang.default': 'Nke mbụ', 'lang.naija': 'Ụdị Naịja',
  'access.title': 'Nnweta',
  'access.largeText': 'Ederede buru ibu',
  'access.colourBlind': 'Otu agba maka ndị na-adịghị ahụ agba', 'access.colourBlindNote': 'Ọ na-agbakwunye ụkpụrụ n’otu agba ọ bụla n’elu bọọdụ',
  'access.reduceMotion': 'Belata mmegharị', 'access.reduceMotionNote': 'Dice na token ga-awụli elu kama ịga',
  'access.reader': 'Ndụmọdụ maka ihe na-agụ ihuenyo',
  'access.haptics': 'Ịma jijiji aka', 'access.hapticsNote': 'Obere jijiji mgbe dice daa',
  'access.dataSaver': 'Ichekwa data', 'access.dataSaverNote': 'Igwu n’ịntanetị: mmelite pere mpe na ndepụta ụlọ nwayọọ. Ọ ga-arụ ọrụ mgbe ọzọ ị sonyere n’ụlọ',

  'profile.aria': 'Profaịlụ', 'profile.player': 'Onye egwuregwu', 'profile.since': 'Na-egwu kemgbe {date}', 'profile.new': 'Onye egwuregwu ọhụrụ',
  'profile.record': 'Ndekọ gị', 'profile.games': 'Egwuregwu', 'profile.wins': 'Mmeri', 'profile.rate': 'Pasent mmeri',
  'profile.token': 'Token', 'profile.tokenAria': 'Agba token', 'profile.tokenNote': 'A ga-eji ya maka gị n’egwuregwu ọhụrụ, na ekwentị a na n’ịntanetị.',
  'profile.savedHere': 'Echekwara ndekọ gị na ekwentị a.',
  'profile.signedInAs': 'Ị banyela dị ka', 'profile.keptOnline': 'A na-edebe ndekọ gị maka gị n’ịntanetị.', 'profile.signOut': 'Pụọ',
  'profile.saveProgress': 'Chekwaa ọganihu gị', 'profile.editName': 'Gbanwee aha', 'profile.yourName': 'Aha gị',
  'color.#0B6B3A': 'Akwụkwọ ndụ', 'color.#D4468B': 'Pink', 'color.#F28C28': 'Oroma', 'color.#7EC8E3': 'Ndụ-ojii ikuku', 'color.#2D4F9E': 'Ndụ-ojii', 'color.#D9342B': 'Uhie',

  'signin.title': 'Chekwaa ọganihu gị', 'signin.sub': 'Debe ọnụ ọgụgụ na egwuregwu gị na ngwaọrụ niile.', 'signin.sentTo': 'Anyị zigara koodu na {email}.',
  'signin.email': 'Ịmeel', 'signin.code': 'Koodu', 'signin.continue': 'Gaa n’ihu', 'signin.sending': 'Na-eziga…',
  'signin.signIn': 'Banye', 'signin.checking': 'Na-enyocha…', 'signin.otherEmail': 'Jiri ịmeel ọzọ', 'signin.guest': 'Gwuo dị ka onye ọbịa',
  'signin.off': 'Anyị emeghị ịbanye n’ụdị a ka. Echekwara ndekọ gị na ekwentị a.',

  'controls.endTurn': 'Kwụsị oge gị', 'controls.roll': 'Tụba dice', 'controls.wait': 'Chere n’ụzọ ndị mmadụ juru',
  'controls.properties': 'Ihe m nwere', 'controls.trade': 'Gbanwere',

  'pause.title': 'Akwụsịla', 'pause.sub': 'Gburugburu {round} · oge {name}',
  'pause.rules': 'Iwu', 'pause.settings': 'Ntọala', 'pause.log': 'Ndekọ egwuregwu', 'pause.deck': 'Kaadị', 'pause.properties': 'Ihe m nwere',
  'pause.resume': 'Gaa n’ihu', 'pause.confirm': 'Hapụ ya kpamkpam? Ego gị ga-furu, ihe ị nwere ga-alaghachikwa n’ụlọ akụ.',
  'pause.yesResign': 'Ee, hapụ', 'pause.stay': 'Nọgide n’egwuregwu', 'pause.resign': 'Hapụ ma pụọ',
  'pause.leave': 'Pụọ n’egwuregwu', 'pause.saved': 'Egwuregwu gị ka na-echekwa na ekwentị a.',
};
