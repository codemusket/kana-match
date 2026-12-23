// The kana chart: vowels across (a i u e o), consonants down. `_` is an empty cell.
// A line is [row, label, romaji, hiragana, katakana]. Lines with the same row are practised together.
// Readings are Hepburn and can repeat, so a repeated one gets its own id: `reading=id`.
export const CHART = [
  {
    title: 'Basic',
    lines: [
      ['a', '', 'a i u e o', 'あ い う え お', 'ア イ ウ エ オ'],
      ['ka', 'k', 'ka ki ku ke ko', 'か き く け こ', 'カ キ ク ケ コ'],
      ['sa', 's', 'sa shi su se so', 'さ し す せ そ', 'サ シ ス セ ソ'],
      ['ta', 't', 'ta chi tsu te to', 'た ち つ て と', 'タ チ ツ テ ト'],
      ['na', 'n', 'na ni nu ne no', 'な に ぬ ね の', 'ナ ニ ヌ ネ ノ'],
      ['ha', 'h', 'ha hi fu he ho', 'は ひ ふ へ ほ', 'ハ ヒ フ ヘ ホ'],
      ['ma', 'm', 'ma mi mu me mo', 'ま み む め も', 'マ ミ ム メ モ'],
      ['ya', 'y', 'ya _ yu _ yo', 'や _ ゆ _ よ', 'ヤ _ ユ _ ヨ'],
      ['ra', 'r', 'ra ri ru re ro', 'ら り る れ ろ', 'ラ リ ル レ ロ'],
      ['wa', 'w', 'wa _ _ _ o=wo', 'わ _ _ _ を', 'ワ _ _ _ ヲ'],
      ['wa', '', 'n _ _ _ _', 'ん _ _ _ _', 'ン _ _ _ _'],
    ],
  },
  {
    title: 'Dakuten and handakuten',
    lines: [
      ['ga', 'g', 'ga gi gu ge go', 'が ぎ ぐ げ ご', 'ガ ギ グ ゲ ゴ'],
      ['za', 'z', 'za ji zu ze zo', 'ざ じ ず ぜ ぞ', 'ザ ジ ズ ゼ ゾ'],
      ['da', 'd', 'da ji=di zu=du de do', 'だ ぢ づ で ど', 'ダ ヂ ヅ デ ド'],
      ['ba', 'b', 'ba bi bu be bo', 'ば び ぶ べ ぼ', 'バ ビ ブ ベ ボ'],
      ['pa', 'p', 'pa pi pu pe po', 'ぱ ぴ ぷ ぺ ぽ', 'パ ピ プ ペ ポ'],
    ],
  },
  {
    title: 'Combinations',
    lines: [
      ['kya', 'ky', 'kya _ kyu _ kyo', 'きゃ _ きゅ _ きょ', 'キャ _ キュ _ キョ'],
      ['sha', 'sh', 'sha _ shu she sho', 'しゃ _ しゅ _ しょ', 'シャ _ シュ シェ ショ'],
      ['cha', 'ch', 'cha _ chu che cho', 'ちゃ _ ちゅ _ ちょ', 'チャ _ チュ チェ チョ'],
      ['nya', 'ny', 'nya _ nyu _ nyo', 'にゃ _ にゅ _ にょ', 'ニャ _ ニュ _ ニョ'],
      ['hya', 'hy', 'hya _ hyu _ hyo', 'ひゃ _ ひゅ _ ひょ', 'ヒャ _ ヒュ _ ヒョ'],
      ['mya', 'my', 'mya _ myu _ myo', 'みゃ _ みゅ _ みょ', 'ミャ _ ミュ _ ミョ'],
      ['rya', 'ry', 'rya _ ryu _ ryo', 'りゃ _ りゅ _ りょ', 'リャ _ リュ _ リョ'],
      ['gya', 'gy', 'gya _ gyu _ gyo', 'ぎゃ _ ぎゅ _ ぎょ', 'ギャ _ ギュ _ ギョ'],
      ['ja', 'j', 'ja _ ju je jo', 'じゃ _ じゅ _ じょ', 'ジャ _ ジュ ジェ ジョ'],
      ['bya', 'by', 'bya _ byu _ byo', 'びゃ _ びゅ _ びょ', 'ビャ _ ビュ _ ビョ'],
      ['pya', 'py', 'pya _ pyu _ pyo', 'ぴゃ _ ぴゅ _ ぴょ', 'ピャ _ ピュ _ ピョ'],
    ],
  },
  {
    title: 'Extra katakana',
    lines: [
      ['wi', 'w', '_ wi _ we wo=who', '_ _ _ _ _', '_ ウィ _ ウェ ウォ'],
      ['kwa', 'kw', 'kwa kwi _ kwe kwo', '_ _ _ _ _', 'クァ クィ _ クェ クォ'],
      ['tsa', 'ts', 'tsa tsi _ tse tso', '_ _ _ _ _', 'ツァ ツィ _ ツェ ツォ'],
      ['ti', 't', '_ ti tyu _ _', '_ _ _ _ _', '_ ティ テュ _ _'],
      ['fa', 'f', 'fa fi fyu fe fo', '_ _ _ _ _', 'ファ フィ フュ フェ フォ'],
      ['di', 'd', '_ di=dhi dyu _ _', '_ _ _ _ _', '_ ディ デュ _ _'],
      ['va', 'v', 'va vi vu ve vo', '_ _ _ _ _', 'ヴァ ヴィ ヴ ヴェ ヴォ'],
    ],
  },
];
