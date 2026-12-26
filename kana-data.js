'use strict';

// Gojūon, Dakuten/Handakuten, and Yōon dataset (104 entries).
// Fields: id, group ('basic'|'voiced'|'combo'), row, col, h (hiragana), k (katakana),
//         r (Hepburn romaji), base (for voiced/combo stroke composition), mark ('d'|'h'),
//         ex (Japanese example word), exR (romaji), exEn (English gloss), exZh (zh-TW gloss).
const KANA_DATA = [
  // === BASIC 46 (Seion) ===
  { id:'a',   group:'basic', row:'a', col:0, h:'あ', k:'ア', r:'a',   ex:'あさ',     exR:'asa',     exEn:'morning',   exZh:'早上' },
  { id:'i',   group:'basic', row:'a', col:1, h:'い', k:'イ', r:'i',   ex:'いぬ',     exR:'inu',     exEn:'dog',       exZh:'狗' },
  { id:'u',   group:'basic', row:'a', col:2, h:'う', k:'ウ', r:'u',   ex:'うみ',     exR:'umi',     exEn:'sea',       exZh:'海' },
  { id:'e',   group:'basic', row:'a', col:3, h:'え', k:'エ', r:'e',   ex:'えき',     exR:'eki',     exEn:'station',   exZh:'車站' },
  { id:'o',   group:'basic', row:'a', col:4, h:'お', k:'オ', r:'o',   ex:'おちゃ',   exR:'ocha',    exEn:'tea',       exZh:'茶' },

  { id:'ka',  group:'basic', row:'k', col:0, h:'か', k:'カ', r:'ka',  ex:'かさ',     exR:'kasa',    exEn:'umbrella',  exZh:'雨傘' },
  { id:'ki',  group:'basic', row:'k', col:1, h:'き', k:'キ', r:'ki',  ex:'きく',     exR:'kiku',    exEn:'listen',    exZh:'聽' },
  { id:'ku',  group:'basic', row:'k', col:2, h:'く', k:'ク', r:'ku',  ex:'くも',     exR:'kumo',    exEn:'cloud',     exZh:'雲' },
  { id:'ke',  group:'basic', row:'k', col:3, h:'け', k:'ケ', r:'ke',  ex:'いけ',     exR:'ike',     exEn:'pond',      exZh:'池塘' },
  { id:'ko',  group:'basic', row:'k', col:4, h:'こ', k:'コ', r:'ko',  ex:'こえ',     exR:'koe',     exEn:'voice',     exZh:'聲音' },

  { id:'sa',  group:'basic', row:'s', col:0, h:'さ', k:'サ', r:'sa',  ex:'さくら',   exR:'sakura',  exEn:'cherry',    exZh:'櫻花' },
  { id:'shi', group:'basic', row:'s', col:1, h:'し', k:'シ', r:'shi', ex:'しお',     exR:'shio',    exEn:'salt',      exZh:'鹽' },
  { id:'su',  group:'basic', row:'s', col:2, h:'す', k:'ス', r:'su',  ex:'すし',     exR:'sushi',   exEn:'sushi',     exZh:'壽司' },
  { id:'se',  group:'basic', row:'s', col:3, h:'せ', k:'セ', r:'se',  ex:'せかい',   exR:'sekai',   exEn:'world',     exZh:'世界' },
  { id:'so',  group:'basic', row:'s', col:4, h:'そ', k:'ソ', r:'so',  ex:'そら',     exR:'sora',    exEn:'sky',       exZh:'天空' },

  { id:'ta',  group:'basic', row:'t', col:0, h:'た', k:'タ', r:'ta',  ex:'たべる',   exR:'taberu',  exEn:'eat',       exZh:'吃' },
  { id:'chi', group:'basic', row:'t', col:1, h:'ち', k:'チ', r:'chi', ex:'ちず',     exR:'chizu',   exEn:'map',       exZh:'地圖' },
  { id:'tsu', group:'basic', row:'t', col:2, h:'つ', k:'ツ', r:'tsu', ex:'つき',     exR:'tsuki',   exEn:'moon',      exZh:'月亮' },
  { id:'te',  group:'basic', row:'t', col:3, h:'て', k:'テ', r:'te',  ex:'てがみ',   exR:'tegami',  exEn:'letter',    exZh:'信' },
  { id:'to',  group:'basic', row:'t', col:4, h:'と', k:'ト', r:'to',  ex:'とり',     exR:'tori',    exEn:'bird',      exZh:'鳥' },

  { id:'na',  group:'basic', row:'n', col:0, h:'な', k:'ナ', r:'na',  ex:'なつ',     exR:'natsu',   exEn:'summer',    exZh:'夏天' },
  { id:'ni',  group:'basic', row:'n', col:1, h:'に', k:'ニ', r:'ni',  ex:'にわ',     exR:'niwa',    exEn:'garden',    exZh:'庭院' },
  { id:'nu',  group:'basic', row:'n', col:2, h:'ぬ', k:'ヌ', r:'nu',  ex:'ぬの',     exR:'nuno',    exEn:'cloth',     exZh:'布' },
  { id:'ne',  group:'basic', row:'n', col:3, h:'ね', k:'ネ', r:'ne',  ex:'ねこ',     exR:'neko',    exEn:'cat',       exZh:'貓' },
  { id:'no',  group:'basic', row:'n', col:4, h:'の', k:'ノ', r:'no',  ex:'のり',     exR:'nori',    exEn:'seaweed',   exZh:'海苔' },

  { id:'ha',  group:'basic', row:'h', col:0, h:'は', k:'ハ', r:'ha',  ex:'はな',     exR:'hana',    exEn:'flower',    exZh:'花' },
  { id:'hi',  group:'basic', row:'h', col:1, h:'ひ', k:'ヒ', r:'hi',  ex:'ひと',     exR:'hito',    exEn:'person',    exZh:'人' },
  { id:'fu',  group:'basic', row:'h', col:2, h:'ふ', k:'フ', r:'fu',  ex:'ふね',     exR:'fune',    exEn:'boat',      exZh:'船' },
  { id:'he',  group:'basic', row:'h', col:3, h:'へ', k:'ヘ', r:'he',  ex:'へや',     exR:'heya',    exEn:'room',      exZh:'房間' },
  { id:'ho',  group:'basic', row:'h', col:4, h:'ほ', k:'ホ', r:'ho',  ex:'ほし',     exR:'hoshi',   exEn:'star',      exZh:'星星' },

  { id:'ma',  group:'basic', row:'m', col:0, h:'ま', k:'マ', r:'ma',  ex:'まち',     exR:'machi',   exEn:'town',      exZh:'城鎮' },
  { id:'mi',  group:'basic', row:'m', col:1, h:'み', k:'ミ', r:'mi',  ex:'みず',     exR:'mizu',    exEn:'water',     exZh:'水' },
  { id:'mu',  group:'basic', row:'m', col:2, h:'む', k:'ム', r:'mu',  ex:'むし',     exR:'mushi',   exEn:'insect',    exZh:'昆蟲' },
  { id:'me',  group:'basic', row:'m', col:3, h:'め', k:'メ', r:'me',  ex:'めがね',   exR:'megane',  exEn:'glasses',   exZh:'眼鏡' },
  { id:'mo',  group:'basic', row:'m', col:4, h:'も', k:'モ', r:'mo',  ex:'もり',     exR:'mori',    exEn:'forest',    exZh:'森林' },

  { id:'ya',  group:'basic', row:'y', col:0, h:'や', k:'ヤ', r:'ya',  ex:'やま',     exR:'yama',    exEn:'mountain',  exZh:'山' },
  { id:'yu',  group:'basic', row:'y', col:2, h:'ゆ', k:'ユ', r:'yu',  ex:'ゆき',     exR:'yuki',    exEn:'snow',      exZh:'雪' },
  { id:'yo',  group:'basic', row:'y', col:4, h:'よ', k:'ヨ', r:'yo',  ex:'よる',     exR:'yoru',    exEn:'night',     exZh:'夜晚' },

  { id:'ra',  group:'basic', row:'r', col:0, h:'ら', k:'ラ', r:'ra',  ex:'らいおん', exR:'raion',   exEn:'lion',      exZh:'獅子' },
  { id:'ri',  group:'basic', row:'r', col:1, h:'り', k:'リ', r:'ri',  ex:'りんご',   exR:'ringo',   exEn:'apple',     exZh:'蘋果' },
  { id:'ru',  group:'basic', row:'r', col:2, h:'る', k:'ル', r:'ru',  ex:'るす',     exR:'rusu',    exEn:'away',      exZh:'不在家' },
  { id:'re',  group:'basic', row:'r', col:3, h:'れ', k:'レ', r:'re',  ex:'れもん',   exR:'remon',   exEn:'lemon',     exZh:'檸檬' },
  { id:'ro',  group:'basic', row:'r', col:4, h:'ろ', k:'ロ', r:'ro',  ex:'ろく',     exR:'roku',    exEn:'six',       exZh:'六' },

  { id:'wa',  group:'basic', row:'w', col:0, h:'わ', k:'ワ', r:'wa',  ex:'わに',     exR:'wani',    exEn:'crocodile', exZh:'鱷魚' },
  { id:'wo',  group:'basic', row:'w', col:4, h:'を', k:'ヲ', r:'wo',  ex:'ほんを',   exR:'hon wo',  exEn:'book (obj)',exZh:'書（受格）' },
  { id:'n',   group:'basic', row:'nn',col:0, h:'ん', k:'ン', r:'n',   ex:'ほん',     exR:'hon',     exEn:'book',      exZh:'書' },

  // === VOICED & SEMI-VOICED 25 (Dakuon & Handakuon) ===
  { id:'ga',  group:'voiced', row:'g', col:0, h:'が', k:'ガ', r:'ga',  base:'ka',  mark:'d', ex:'がっこう', exR:'gakkou', exEn:'school', exZh:'學校' },
  { id:'gi',  group:'voiced', row:'g', col:1, h:'ぎ', k:'ギ', r:'gi',  base:'ki',  mark:'d', ex:'ぎんこう', exR:'ginkou', exEn:'bank',   exZh:'銀行' },
  { id:'gu',  group:'voiced', row:'g', col:2, h:'ぐ', k:'グ', r:'gu',  base:'ku',  mark:'d', ex:'ぐみ',     exR:'gumi',   exEn:'gummy',  exZh:'軟糖' },
  { id:'ge',  group:'voiced', row:'g', col:3, h:'げ', k:'ゲ', r:'ge',  base:'ke',  mark:'d', ex:'げんき',   exR:'genki',  exEn:'healthy',exZh:'元氣' },
  { id:'go',  group:'voiced', row:'g', col:4, h:'ご', k:'ゴ', r:'go',  base:'ko',  mark:'d', ex:'ごはん',   exR:'gohan',  exEn:'rice',   exZh:'飯' },

  { id:'za',  group:'voiced', row:'z', col:0, h:'ざ', k:'ザ', r:'za',  base:'sa',  mark:'d', ex:'ざっし',   exR:'zasshi', exEn:'magazine',exZh:'雜誌' },
  { id:'ji',  group:'voiced', row:'z', col:1, h:'じ', k:'ジ', r:'ji',  base:'shi', mark:'d', ex:'じかん',   exR:'jikan',  exEn:'time',    exZh:'時間' },
  { id:'zu',  group:'voiced', row:'z', col:2, h:'ず', k:'ズ', r:'zu',  base:'su',  mark:'d', ex:'ずぼん',   exR:'zubon',  exEn:'pants',   exZh:'褲子' },
  { id:'ze',  group:'voiced', row:'z', col:3, h:'ぜ', k:'ゼ', r:'ze',  base:'se',  mark:'d', ex:'かぜ',     exR:'kaze',   exEn:'wind',    exZh:'風' },
  { id:'zo',  group:'voiced', row:'z', col:4, h:'ぞ', k:'ゾ', r:'zo',  base:'so',  mark:'d', ex:'ぞう',     exR:'zou',    exEn:'elephant',exZh:'大象' },

  { id:'da',  group:'voiced', row:'d', col:0, h:'だ', k:'ダ', r:'da',  base:'ta',  mark:'d', ex:'だいがく', exR:'daigaku',exEn:'college', exZh:'大學' },
  { id:'di',  group:'voiced', row:'d', col:1, h:'ぢ', k:'ヂ', r:'ji (di)', base:'chi', mark:'d', ex:'はなぢ', exR:'hanaji', exEn:'nosebleed', exZh:'鼻血' },
  { id:'du',  group:'voiced', row:'d', col:2, h:'づ', k:'ヅ', r:'zu (du)', base:'tsu', mark:'d', ex:'つづく', exR:'tsuzuku',exEn:'continue', exZh:'繼續' },
  { id:'de',  group:'voiced', row:'d', col:3, h:'で', k:'デ', r:'de',  base:'te',  mark:'d', ex:'でんわ',   exR:'denwa',  exEn:'phone',   exZh:'電話' },
  { id:'do',  group:'voiced', row:'d', col:4, h:'ど', k:'ド', r:'do',  base:'to',  mark:'d', ex:'ドア',     exR:'doa',    exEn:'door',    exZh:'門' },

  { id:'ba',  group:'voiced', row:'b', col:0, h:'ば', k:'バ', r:'ba',  base:'ha',  mark:'d', ex:'ばなな',   exR:'banana', exEn:'banana',  exZh:'香蕉' },
  { id:'bi',  group:'voiced', row:'b', col:1, h:'び', k:'ビ', r:'bi',  base:'hi',  mark:'d', ex:'えび',     exR:'ebi',    exEn:'shrimp',  exZh:'蝦' },
  { id:'bu',  group:'voiced', row:'b', col:2, h:'ぶ', k:'ブ', r:'bu',  base:'fu',  mark:'d', ex:'ぶどう',   exR:'budou',  exEn:'grape',   exZh:'葡萄' },
  { id:'be',  group:'voiced', row:'b', col:3, h:'べ', k:'ベ', r:'be',  base:'he',  mark:'d', ex:'べんきょう',exR:'benkyou',exEn:'study',  exZh:'學習' },
  { id:'bo',  group:'voiced', row:'b', col:4, h:'ぼ', k:'ボ', r:'bo',  base:'ho',  mark:'d', ex:'ぼうし',   exR:'boushi', exEn:'hat',     exZh:'帽子' },

  { id:'pa',  group:'voiced', row:'p', col:0, h:'ぱ', k:'パ', r:'pa',  base:'ha',  mark:'h', ex:'ぱん',     exR:'pan',    exEn:'bread',   exZh:'麵包' },
  { id:'pi',  group:'voiced', row:'p', col:1, h:'ぴ', k:'ピ', r:'pi',  base:'hi',  mark:'h', ex:'えんぴつ', exR:'enpitsu',exEn:'pencil',  exZh:'鉛筆' },
  { id:'pu',  group:'voiced', row:'p', col:2, h:'ぷ', k:'プ', r:'pu',  base:'fu',  mark:'h', ex:'てんぷら', exR:'tenpura',exEn:'tempura', exZh:'天婦羅' },
  { id:'pe',  group:'voiced', row:'p', col:3, h:'ぺ', k:'ペ', r:'pe',  base:'he',  mark:'h', ex:'ぺん',     exR:'pen',    exEn:'pen',     exZh:'筆' },
  { id:'po',  group:'voiced', row:'p', col:4, h:'ぽ', k:'ポ', r:'po',  base:'ho',  mark:'h', ex:'さんぽ',   exR:'sanpo',  exEn:'walk',    exZh:'散步' },

  // === COMBO 33 (Yōon) ===
  { id:'kya', group:'combo', row:'ky', col:0, h:'きゃ', k:'キャ', r:'kya', parts:['ki','ya'], ex:'きゃく',   exR:'kyaku',  exEn:'guest',    exZh:'客人' },
  { id:'kyu', group:'combo', row:'ky', col:1, h:'きゅ', k:'キュ', r:'kyu', parts:['ki','yu'], ex:'きゅう',   exR:'kyuu',   exEn:'nine',     exZh:'九' },
  { id:'kyo', group:'combo', row:'ky', col:2, h:'きょ', k:'キョ', r:'kyo', parts:['ki','yo'], ex:'きょう',   exR:'kyou',   exEn:'today',    exZh:'今天' },

  { id:'sha', group:'combo', row:'sh', col:0, h:'しゃ', k:'シャ', r:'sha', parts:['shi','ya'], ex:'しゃしん', exR:'shashin',exEn:'photo',    exZh:'照片' },
  { id:'shu', group:'combo', row:'sh', col:1, h:'しゅ', k:'シュ', r:'shu', parts:['shi','yu'], ex:'しゅみ',   exR:'shumi',  exEn:'hobby',    exZh:'興趣' },
  { id:'sho', group:'combo', row:'sh', col:2, h:'しょ', k:'ショ', r:'sho', parts:['shi','yo'], ex:'しょくどう',exR:'shokudou',exEn:'diner',  exZh:'食堂' },

  { id:'cha', group:'combo', row:'ch', col:0, h:'ちゃ', k:'チャ', r:'cha', parts:['chi','ya'], ex:'おちゃ',   exR:'ocha',   exEn:'tea',      exZh:'茶' },
  { id:'chu', group:'combo', row:'ch', col:1, h:'ちゅ', k:'チュ', r:'chu', parts:['chi','yu'], ex:'ちゅうい', exR:'chuui',  exEn:'caution',  exZh:'注意' },
  { id:'cho', group:'combo', row:'ch', col:2, h:'ちょ', k:'チョ', r:'cho', parts:['chi','yo'], ex:'ちょこ',   exR:'choko',  exEn:'chocolate',exZh:'巧克力' },

  { id:'nya', group:'combo', row:'ny', col:0, h:'にゃ', k:'ニャ', r:'nya', parts:['ni','ya'], ex:'にゃんこ', exR:'nyanko', exEn:'kitty',    exZh:'貓咪' },
  { id:'nyu', group:'combo', row:'ny', col:1, h:'にゅ', k:'ニュ', r:'nyu', parts:['ni','yu'], ex:'ぎゅうにゅう',exR:'gyuunyuu',exEn:'milk', exZh:'牛奶' },
  { id:'nyo', group:'combo', row:'ny', col:2, h:'にょ', k:'ニョ', r:'nyo', parts:['ni','yo'], ex:'にょうぼう',exR:'nyoubou',exEn:'spouse',  exZh:'配偶' },

  { id:'hya', group:'combo', row:'hy', col:0, h:'ひゃ', k:'ヒャ', r:'hya', parts:['hi','ya'], ex:'ひゃく',   exR:'hyaku',  exEn:'hundred',  exZh:'一百' },
  { id:'hyu', group:'combo', row:'hy', col:1, h:'ひゅ', k:'ヒュ', r:'hyu', parts:['hi','yu'], ex:'ひゅうが', exR:'hyuuga', exEn:'sunny',    exZh:'向陽' },
  { id:'hyo', group:'combo', row:'hy', col:2, h:'ひょ', k:'ヒョ', r:'hyo', parts:['hi','yo'], ex:'ひょう',   exR:'hyou',   exEn:'chart',    exZh:'表格' },

  { id:'mya', group:'combo', row:'my', col:0, h:'みゃ', k:'ミャ', r:'mya', parts:['mi','ya'], ex:'みゃく',   exR:'myaku',  exEn:'pulse',    exZh:'脈搏' },
  { id:'myu', group:'combo', row:'my', col:1, h:'みゅ', k:'ミュ', r:'myu', parts:['mi','yu'], ex:'みゅーじっく',exR:'myuujikku',exEn:'music',exZh:'音樂' },
  { id:'myo', group:'combo', row:'my', col:2, h:'みょ', k:'ミョ', r:'myo', parts:['mi','yo'], ex:'みょうじ', exR:'myouji', exEn:'surname',  exZh:'姓氏' },

  { id:'rya', group:'combo', row:'ry', col:0, h:'りゃ', k:'リャ', r:'rya', parts:['ri','ya'], ex:'りゃくご', exR:'ryakugo',exEn:'short form',exZh:'簡稱' },
  { id:'ryu', group:'combo', row:'ry', col:1, h:'りゅ', k:'リュ', r:'ryu', parts:['ri','yu'], ex:'りゅう',   exR:'ryuu',   exEn:'dragon',   exZh:'龍' },
  { id:'ryo', group:'combo', row:'ry', col:2, h:'りょ', k:'リョ', r:'ryo', parts:['ri','yo'], ex:'りょこう', exR:'ryokou', exEn:'travel',   exZh:'旅行' },

  { id:'gya', group:'combo', row:'gy', col:0, h:'ぎゃ', k:'ギャ', r:'gya', parts:['gi','ya'], ex:'ぎゃく',   exR:'gyaku',  exEn:'reverse',  exZh:'相反' },
  { id:'gyu', group:'combo', row:'gy', col:1, h:'ぎゅ', k:'ギュ', r:'gyu', parts:['gi','yu'], ex:'ぎゅうにく',exR:'gyuuniku',exEn:'beef',   exZh:'牛肉' },
  { id:'gyo', group:'combo', row:'gy', col:2, h:'ぎょ', k:'ギョ', r:'gyo', parts:['gi','yo'], ex:'ぎょうざ', exR:'gyouza', exEn:'dumpling', exZh:'餃子' },

  { id:'ja',  group:'combo', row:'j',  col:0, h:'じゃ', k:'ジャ', r:'ja',  parts:['ji','ya'], ex:'じゃあね', exR:'jaane',  exEn:'see you',  exZh:'再見' },
  { id:'ju',  group:'combo', row:'j',  col:1, h:'じゅ', k:'ジュ', r:'ju',  parts:['ji','yu'], ex:'じゅう',   exR:'juu',    exEn:'ten',      exZh:'十' },
  { id:'jo',  group:'combo', row:'j',  col:2, h:'じょ', k:'ジョ', r:'jo',  parts:['ji','yo'], ex:'じょうず', exR:'jouzu',  exEn:'skilled',  exZh:'擅長' },

  { id:'bya', group:'combo', row:'by', col:0, h:'びゃ', k:'ビャ', r:'bya', parts:['bi','ya'], ex:'さんびゃく',exR:'sanbyaku',exEn:'300',    exZh:'三百' },
  { id:'byu', group:'combo', row:'by', col:1, h:'びゅ', k:'ビュ', r:'byu', parts:['bi','yu'], ex:'びゅーてぃー',exR:'byuutii',exEn:'beauty', exZh:'美麗' },
  { id:'byo', group:'combo', row:'by', col:2, h:'びょ', k:'ビョ', r:'byo', parts:['bi','yo'], ex:'びょういん',exR:'byouin', exEn:'hospital', exZh:'醫院' },

  { id:'pya', group:'combo', row:'py', col:0, h:'ぴゃ', k:'ピャ', r:'pya', parts:['pi','ya'], ex:'ろっぴゃく',exR:'roppyaku',exEn:'600',    exZh:'六百' },
  { id:'pyu', group:'combo', row:'py', col:1, h:'ぴゅ', k:'ピュ', r:'pyu', parts:['pi','yu'], ex:'こんぴゅーた',exR:'konpyuuta',exEn:'computer',exZh:'電腦' },
  { id:'pyo', group:'combo', row:'py', col:2, h:'ぴょ', k:'ピョ', r:'pyo', parts:['pi','yo'], ex:'はっぴょう',exR:'happyou',exEn:'present',  exZh:'發表' }
];

const KANA_BY_ID = Object.create(null);
for (const item of KANA_DATA) KANA_BY_ID[item.id] = item;

const KANA_ROWS = {
  basic:  ['a','k','s','t','n','h','m','y','r','w','nn'],
  voiced: ['g','z','d','b','p'],
  combo:  ['ky','sh','ch','ny','hy','my','ry','gy','j','by','py']
};

if (typeof module !== 'undefined') module.exports = { KANA_DATA, KANA_BY_ID, KANA_ROWS };
