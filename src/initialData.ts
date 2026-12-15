import { TripPlan } from './types';

export const initialTripData: TripPlan = {
  id: 'trip-aomori-2027',
  title: '日本青森行',
  subtitle: '雪と余白・2027 冬季旅行',
  eyebrow: 'AOMORI · TOHOKU · WINTER JOURNAL',
  poem: '雪的盡頭，是更寬廣的風景。',
  dateRange: '2027.01.02 — 01.09',
  startDate: '2027-01-02',
  departureTime: '2027-01-02T16:45:00+09:00',
  arrivalTime: '2027-01-09T21:10:00+08:00',
  description: '神社、城跡、樹冰、溪流與湖泊。\n在白色的季節，遇見最靜謐的日本。',
  sealText: '青森 · 雪國',
  winterNote: '冬季提醒｜白神山地、八甲田纜車與山區道路可能因積雪、風勢或管制而調整，出發前請再次確認官方公告與交通狀況。',
  flights: [
    {
      id: 'f-1',
      type: 'outbound',
      label: '去程 · 1/2 SAT',
      route: '桃園TPE 12:15 → 花卷HNA 16:45',
      flightNumber: 'IT258',
      notes: '預計 16:45 抵達花卷機場，出關後至租車櫃台'
    },
    {
      id: 'f-2',
      type: 'inbound',
      label: '回程 · 1/9 SAT',
      route: '花卷HNA 17:50 → 桃園TPE 21:10',
      flightNumber: 'IT259',
      notes: '15:05 於盛岡 8 號站牌搭機場巴士，15:50 抵達 HNA'
    }
  ],
  stays: [
    {
      id: 'stay-1',
      name: '里士滿酒店青森',
      dates: '1/2 — 1/6（4 晚）',
      notes: '1/6 早上退房',
      symbol: '宿'
    },
    {
      id: 'stay-2',
      name: '奧入瀨溪流飯店',
      dates: '1/6 — 1/7（1 晚）',
      notes: '享受雪景露天風呂與法式早晚餐',
      symbol: '渓'
    },
    {
      id: 'stay-3',
      name: '里士滿酒店盛岡',
      dates: '1/7 — 1/9（2 晚）',
      notes: '1/7 還車後入住，1/9 退房後搭機場巴士',
      symbol: '森'
    }
  ],
  checklist: [
    { id: 'c-1', text: '護照、機票、訂房確認', checked: false },
    { id: 'c-2', text: '保暖衣物、防滑雪靴、發熱衣', checked: false },
    { id: 'c-3', text: '海外旅遊平安保險（含不便險）', checked: false },
    { id: 'c-4', text: '相機、手機、行動電源、充電線', checked: false },
    { id: 'c-5', text: '交通票券／租車預約單資料', checked: false },
    { id: 'c-6', text: '常備個人藥品、保濕乳液、護唇膏', checked: false },
    { id: 'c-7', text: '日幣現金、雙幣信用卡', checked: false },
    { id: 'c-8', text: 'ETC卡預約、全險與雪胎裝備確認', checked: false },
    { id: 'c-9', text: '駕照正本＋日文譯本（效期內）', checked: false },
    { id: 'c-10', text: '登錄 Visit Japan Web 入境審查 QR', checked: false },
    { id: 'c-11', text: '查閱青森縣「冬期閉鎖」道路即時公告', checked: false }
  ],
  mapNodes: {
    tsug: { x: 54, y: 40, label: '津輕' },
    aomo: { x: 162, y: 35, label: '青森' },
    hiro: { x: 78, y: 94, label: '弘前' },
    hak: { x: 195, y: 78, label: '八甲田' },
    oir: { x: 225, y: 115, label: '奧入瀨・十和田' },
    mori: { x: 285, y: 338, label: '盛岡' },
    hana: { x: 279, y: 410, label: '花卷' }
  },
  days: [
    {
      id: 'day-1',
      date: '1/2',
      week: 'SAT',
      title: '抵達花卷，前往青森',
      desc: '旅程從抵達北國開始。取車後依路況安排移動，冬季夜間駕駛請保留充裕時間。',
      stamp: '青森冬旅 · DAY 1',
      mapRegions: ['hana', 'aomo'],
      stops: [
        {
          id: 'stop-1-1',
          time: '08:00',
          location: '栗林車站集合',
          notes: '8:00AM 準時集合，車上禁食',
          category: 'transport'
        },
        {
          id: 'stop-1-2',
          time: '16:45',
          location: '抵達花卷機場',
          notes: 'Visit Japan Web（快速通關 QR code）',
          category: 'transport'
        },
        {
          id: 'stop-1-3',
          time: '18:00',
          location: '花卷機場1F / Times 租車',
          notes: '確認雪胎、保險與 ETC',
          category: 'transport',
          mapQuery: 'タイムズカー 花巻空港'
        },
        {
          id: 'stop-1-4',
          time: '晚上',
          location: '岩手山服務區（上行）',
          notes: '車程約 1hr，小憩小食',
          category: 'transport',
          mapQuery: '岩手山SA 下り 東北自動車道'
        },
        {
          id: 'stop-1-5',
          time: '晚上',
          location: '津輕服務區',
          notes: '車程約 1.5hr，小憩小食',
          category: 'transport',
          mapQuery: '津軽SA 下り 東北自動車道'
        },
        {
          id: 'stop-1-6',
          time: '晚上',
          location: '青森里士滿 Hotel',
          notes: '車程約 1hr；Parking Fee: JPY 1000\nAgoda / Trip.',
          category: 'hotel',
          mapQuery: 'リッチモンドホテル青森'
        }
      ]
    },
    {
      id: 'day-2',
      date: '1/3',
      week: 'SUN',
      title: '神社、在地美食與藝術文化',
      desc: '從莊嚴的神社開始，再以繩文遺跡與美術館認識這座城市。前一晚抵達較晚，今天留在青森市區放慢步調。',
      stamp: '青森冬旅 · DAY 2',
      mapRegions: ['aomo'],
      stops: [
        {
          id: 'stop-2-1',
          time: '09:30',
          location: '青森早餐',
          notes: '珈琲舎 / Gruppe / Coffee Marron\n年初營業日請先確認（古川市場 1/1–1/4 休業，改排 1/5）',
          category: 'food',
          mapQuery: '青森駅 喫茶店 モーニング'
        },
        {
          id: 'stop-2-2',
          time: '10:30',
          location: '廣田神社',
          notes: '靜謐的神社，感受冬日的莊嚴氛圍。',
          category: 'spot',
          mapQuery: '廣田神社 青森市'
        },
        {
          id: 'stop-2-3',
          time: '11:00',
          location: '金生稻荷神社',
          notes: '紅色鳥居與雪景；出發前再確認名稱與位置。',
          category: 'spot'
        },
        {
          id: 'stop-2-4',
          time: '12:00',
          location: '拉麵（中餐）',
          notes: '味之札幌大西（週二、週三公休；週日是否營業請先致電 017-723-1036）or 麵屋落合（11-14）',
          category: 'food',
          mapQuery: '味の札幌 大西 青森'
        },
        {
          id: 'stop-2-5',
          time: '13:30',
          location: '三內丸山遺跡',
          notes: '認識日本重要的繩文文化遺跡；17:00 閉館，最後入場 16:30。',
          category: 'spot',
          mapQuery: '三内丸山遺跡'
        },
        {
          id: 'stop-2-6',
          time: '15:00',
          location: '青森縣立美術館',
          notes: '與三內丸山相鄰，欣賞奈良美智「青森犬」等現代藝術作品；17:00 閉館，最後入館 16:30。',
          category: 'spot',
          mapQuery: '青森県立美術館'
        },
        {
          id: 'stop-2-7',
          time: '16:45',
          location: 'A-Factory（蘋果派）',
          notes: '18:00 休息 / 伴手禮',
          category: 'shopping',
          isMustVisit: true,
          mapQuery: 'A-FACTORY 青森'
        },
        {
          id: 'stop-2-8',
          time: '19:00',
          location: '晚餐',
          notes: '',
          category: 'food',
          mapQuery: '青森駅 居酒屋'
        }
      ]
    },
    {
      id: 'day-3',
      date: '1/4',
      week: 'MON',
      title: '鳥居與雪原之間',
      desc: '離開市區，走訪遼闊的神社景觀與津輕地區的橋梁風景，保留彈性以應對冬季路況。',
      stamp: '青森冬旅 · DAY 3',
      mapRegions: ['aomo', 'tsug'],
      stops: [
        {
          id: 'stop-3-1',
          time: '10:30',
          location: '青森早餐',
          notes: '珈琲舎 / Gruppe / Coffee Marron',
          category: 'food',
          mapQuery: '青森駅 喫茶店 モーニング'
        },
        {
          id: 'stop-3-2',
          time: '上午',
          location: '高山稻荷神社',
          notes: '以千本鳥居聞名，冬季紅白雪景壯觀，請留意積雪與步道防滑。',
          category: 'spot',
          isMustVisit: true,
          mapQuery: '高山稲荷神社 つがる市'
        },
        {
          id: 'stop-3-3',
          time: '12:00',
          location: '五所川原午餐',
          notes: '',
          category: 'food',
          mapQuery: '五所川原 ランチ'
        },
        {
          id: 'stop-3-4',
          time: '下午',
          location: '鶴之舞橋',
          notes: '全日本最長木造三連太鼓橋，湖面與岩木山雪景。2026 年 4 月改修完工，冬季也可通行。',
          category: 'spot',
          isMustVisit: true,
          mapQuery: '鶴の舞橋'
        },
        {
          id: 'stop-3-5',
          time: '傍晚',
          location: '青森晚餐',
          notes: '',
          category: 'food',
          mapQuery: '青森駅 居酒屋'
        }
      ]
    },
    {
      id: 'day-4',
      date: '1/5',
      week: 'TUE',
      title: '弘前歷史散策與蘋果派巡禮',
      desc: '早上先吃古川市場海鮮丼，再到弘前看城跡與洋館、吃蘋果派。留意各店打烊時間。',
      stamp: '青森冬旅 · DAY 4',
      mapRegions: ['aomo', 'hiro'],
      stops: [
        {
          id: 'stop-4-1',
          time: '07:30',
          location: '古川市場（早餐）',
          notes: 'のっけ丼 1/5 恢復營業，7:00 開始。自選海鮮丼，約 08:30 出發前往弘前。',
          category: 'food',
          mapQuery: '青森魚菜センター のっけ丼'
        },
        {
          id: 'stop-4-2',
          time: '上午',
          location: '弘前城',
          notes: '停車：藤田記念庭園無料駐車場',
          category: 'spot',
          isMustVisit: true,
          mapQuery: '弘前城'
        },
        {
          id: 'stop-4-3',
          time: '12:00',
          location: '弘前中餐',
          notes: '',
          category: 'food',
          mapQuery: '弘前 ランチ'
        },
        {
          id: 'stop-4-4',
          time: '下午',
          location: '大正浪漫喫茶室',
          notes: '9:30–16:30（最後點餐 16:00）\n冬季營業日請先致電 0172-37-5690 確認',
          category: 'food',
          mapQuery: '大正浪漫喫茶室 弘前'
        },
        {
          id: 'stop-4-5',
          time: '下午',
          location: 'Hanamaru（備案）',
          notes: '咖啡廳（10:30–18:00）',
          category: 'food',
          mapQuery: 'Hanamaru カフェ 弘前'
        },
        {
          id: 'stop-4-6',
          time: '下午',
          location: '五重塔／青森銀行紀念館（外觀）',
          notes: '青森銀行紀念館週二休館，只看外觀。',
          category: 'spot',
          mapQuery: '最勝院 五重塔 弘前'
        },
        {
          id: 'stop-4-7',
          time: '傍晚',
          location: 'Boulangerie Four（必去）',
          notes: '蘋果派巡禮（7:30–18:00）',
          category: 'food',
          isMustVisit: true,
          mapQuery: 'ブーランジェリー・フー 弘前'
        },
        {
          id: 'stop-4-8',
          time: '傍晚',
          location: 'PÂTISSERIE LE CHOCOLAT（必去）',
          notes: '蘋果派巡禮（9:00–18:30）\n蘋果派請先預約 0172-37-6761；週三公休',
          category: 'food',
          isMustVisit: true,
          mapQuery: 'パティスリー ル・ショコラ 弘前'
        },
        {
          id: 'stop-4-9',
          time: '晚上',
          location: '弘前晚餐',
          notes: '黒毛和牛と銀シャリ 肉の匠 / 創作郷土料理の店 菊富士 本店 / 三忠食堂 本店',
          category: 'food',
          mapQuery: '菊富士 本店 弘前'
        },
        {
          id: 'stop-4-10',
          time: '晚上',
          location: '麵包 ポポロ（可省略）',
          notes: '蘋果派巡禮（10:00–18:30）',
          category: 'food',
          mapQuery: 'ポポロ パン 弘前'
        },
        {
          id: 'stop-4-11',
          time: '晚上',
          location: 'Patisserie Yamazaki（可省略）',
          notes: '蘋果派巡禮（10:00–20:00）',
          category: 'food',
          mapQuery: 'パティスリー ヤマザキ 弘前'
        }
      ]
    },
    {
      id: 'day-5',
      date: '1/6',
      week: 'WED',
      title: '樹冰、雪橋與溫泉旅宿',
      desc: '早點退房前往八甲田，保留白天下山的時間。國道 103 號（酸ヶ湯～谷地）冬季封閉，需改走縣道 40 號；該路冬季 18:00–7:30 夜間封閉，也可能因風雪臨時管制。出發前請查路況與纜車營運。',
      stamp: '青森冬旅 · DAY 5',
      mapRegions: ['aomo', 'hak', 'oir'],
      stops: [
        {
          id: 'stop-5-1',
          time: '07:30',
          location: '青森早餐（吃飽一點）',
          notes: '',
          category: 'food',
          mapQuery: '青森駅 モーニング'
        },
        {
          id: 'stop-5-2',
          time: '08:15',
          location: '退房：里士滿酒店青森',
          notes: '最晚 11:00 退房',
          category: 'hotel',
          mapQuery: 'リッチモンドホテル青森'
        },
        {
          id: 'stop-5-3',
          time: '09:30',
          location: '八甲田樹冰（視道路情況）',
          notes: '車程約 1hr；約 12:30 前下山\n冬季纜車 9:00–15:40，強風可能停駛',
          category: 'spot',
          isMustVisit: true,
          mapQuery: '八甲田ロープウェー 山麓駅'
        },
        {
          id: 'stop-5-4',
          time: '15:00',
          location: '入住：奧入瀨溪流飯店',
          notes: '走縣道 40 號繞行，白天通過；遇管制請改道並預留時間',
          category: 'hotel',
          mapQuery: '奥入瀬渓流ホテル'
        },
        {
          id: 'stop-5-5',
          time: '晚上',
          location: '奧入瀨蘋果廚房 Buffet',
          notes: '',
          category: 'food',
          mapQuery: '奥入瀬渓流ホテル'
        }
      ]
    },
    {
      id: 'day-6',
      date: '1/7',
      week: 'THU',
      title: '奧入瀨溪流，前往盛岡',
      desc: '用半天感受溪流與十和田湖的冬季風景，再開車到盛岡還車、入住。步道積雪時請以安全為優先。',
      stamp: '青森冬旅 · DAY 6',
      mapRegions: ['oir', 'mori'],
      stops: [
        {
          id: 'stop-6-1',
          time: '09:00',
          location: '飯店早餐',
          notes: '',
          category: 'food',
          mapQuery: '奥入瀬渓流ホテル'
        },
        {
          id: 'stop-6-2',
          time: '10:00',
          location: '退房：奧入瀨溪流飯店',
          notes: '最晚 12:00 退房',
          category: 'hotel',
          mapQuery: '奥入瀬渓流ホテル'
        },
        {
          id: 'stop-6-3',
          time: '上午',
          location: '奧入瀨溪流',
          notes: '挑選可安全抵達的銚子大瀑布等路段散步、欣賞冰瀑水柱拍照。',
          category: 'spot',
          isMustVisit: true,
          mapQuery: '銚子大滝 奥入瀬'
        },
        {
          id: 'stop-6-4',
          time: '中午',
          location: '十和田神社',
          notes: '車程約 40min / 13:30 離開',
          category: 'spot',
          mapQuery: '十和田神社 休屋'
        },
        {
          id: 'stop-6-5',
          time: '14:30',
          location: '休息站 Hanawa Service Area（Southbound）',
          notes: '車程約 1hr / 14:30 抵達 / 15:00 出發',
          category: 'transport',
          mapQuery: '花輪SA 上り 東北自動車道'
        },
        {
          id: 'stop-6-6',
          time: '16:30',
          location: '加油站 ENEOS Dr. Drive Serufunashinokiten',
          notes: '車程約 1.5hr',
          category: 'transport'
        },
        {
          id: 'stop-6-7',
          time: '17:00',
          location: '盛岡還車',
          notes: '',
          category: 'transport',
          mapQuery: 'タイムズカー 盛岡駅'
        },
        {
          id: 'stop-6-8',
          time: '傍晚',
          location: '入住：里士滿酒店盛岡',
          notes: '還車地點到飯店步行 2 分鐘',
          category: 'hotel',
          mapQuery: 'リッチモンドホテル盛岡駅前'
        },
        {
          id: 'stop-6-9',
          time: '晚上',
          location: '永旺夢樂城盛岡南',
          notes: '購物 / 覓食；不在車站旁，需另外搭車，也可改在車站附近吃。',
          category: 'shopping',
          mapQuery: 'イオンモール盛岡南'
        }
      ]
    },
    {
      id: 'day-7',
      date: '1/8',
      week: 'FRI',
      title: '盛岡慢旅與地方美食',
      desc: '保留一整天慢慢認識盛岡，不必把行程排滿；可依天氣在市區散步、吃麵與逛咖啡店。',
      stamp: '青森冬旅 · DAY 7',
      mapRegions: ['mori'],
      stops: [
        {
          id: 'stop-7-1',
          time: '09:00',
          location: '詩季（早餐）',
          notes: '',
          category: 'food',
          mapQuery: 'カプチーノ詩季 盛岡'
        },
        {
          id: 'stop-7-2',
          time: '上午',
          location: '盛岡城跡公園',
          notes: '在城跡與美麗石垣積雪間靜心散步。',
          category: 'spot',
          mapQuery: '盛岡城跡公園'
        },
        {
          id: 'stop-7-3',
          time: '中午',
          location: '中餐（盛岡三大麵）',
          notes: '白龍 本店（09:00–20:45）/ 東家 本店（11:00–15:00；17:00–19:00）/ Yamaya（11:00–19:30）',
          category: 'food',
          mapQuery: '白龍 本店 盛岡'
        },
        {
          id: 'stop-7-4',
          time: '下午',
          location: '岩手銀行紅磚館',
          notes: '辰野金吾設計之歷史洋風建築，欣賞文藝復興式外觀與周邊街區。',
          category: 'spot',
          mapQuery: '岩手銀行赤レンガ館'
        },
        {
          id: 'stop-7-5',
          time: '下午',
          location: '盛岡八幡宮 or 自由活動',
          notes: '',
          category: 'spot',
          mapQuery: '盛岡八幡宮'
        },
        {
          id: 'stop-7-6',
          time: '晚上',
          location: '晚餐',
          notes: '',
          category: 'food',
          mapQuery: '盛岡駅 居酒屋'
        }
      ]
    },
    {
      id: 'day-8',
      date: '1/9',
      week: 'SAT',
      title: '整理旅程，返回台灣',
      desc: '退房後在盛岡站周邊走走，搭 15:05 機場巴士前往花卷機場。',
      stamp: '青森冬旅 · DAY 8',
      mapRegions: ['mori', 'hana'],
      stops: [
        {
          id: 'stop-8-1',
          time: '09:00',
          location: '早餐',
          notes: '',
          category: 'food',
          mapQuery: '盛岡駅 モーニング'
        },
        {
          id: 'stop-8-2',
          time: '11:00',
          location: '退房：里士滿酒店盛岡',
          notes: '',
          category: 'hotel',
          mapQuery: 'リッチモンドホテル盛岡駅前'
        },
        {
          id: 'stop-8-3',
          time: '15:05',
          location: '機場巴士：盛岡站前 8 號 → 花卷機場',
          notes: '15:05 發車，15:50 抵達機場（週三、週六接駁台北航班）。\n較早班次：12:30 發車，13:15 抵達。搭車前買存糧。',
          category: 'transport',
          mapQuery: '盛岡駅前 バス乗り場 8番'
        },
        {
          id: 'stop-8-4',
          time: '17:50',
          location: '預計航班起飛',
          notes: '抵達台灣時間預計 21:10\n前一天確認包車資訊',
          category: 'transport',
          mapQuery: 'いわて花巻空港'
        }
      ]
    }
  ]
};

export const CATEGORY_LABELS: Record<string, { label: string; bg: string; text: string }> = {
  spot: { label: '景點', bg: '#f1f5f3', text: '#3c5a4f' },
  food: { label: '美食', bg: '#fbf3e8', text: '#945b2b' },
  transport: { label: '交通', bg: '#eff3f7', text: '#406375' },
  hotel: { label: '住宿', bg: '#f6eff3', text: '#784661' },
  shopping: { label: '購物', bg: '#fbf0f0', text: '#944747' },
  experience: { label: '體驗', bg: '#f3f1f7', text: '#5f4879' },
  note: { label: '備忘', bg: '#f4f3f0', text: '#5c5e57' }
};

export const mapsUrl = (name: string, customQuery?: string) => {
  const query = customQuery || (name.replace(/（.*?）/g, '') + ' 日本');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
};
