import { Game, GamePartner, Product } from '../types/db';

export const EXTRA_PARTNERS: GamePartner[] = [
  {
    id_partner: 7,
    partner_name: 'PPOB Nusantara Sim',
    contact_api: 'https://sim-partner.unipin.test/api/v1/ppob-nusantara',
    partner_status: 'active',
    created_at: '2026-07-02 09:30:00',
  },
  {
    id_partner: 8,
    partner_name: 'Digital Voucher Hub Sim',
    contact_api: 'https://sim-partner.unipin.test/api/v1/digital-voucher',
    partner_status: 'active',
    created_at: '2026-07-02 09:35:00',
  },
  {
    id_partner: 9,
    partner_name: 'Global PC & Esports Sim',
    contact_api: 'https://sim-partner.unipin.test/api/v1/global-pc-esports',
    partner_status: 'active',
    created_at: '2026-07-02 09:40:00',
  },
];

export const EXTRA_GAMES: Game[] = [
  // Existing PPOB & Vouchers (13–18)
  {
    id_game: 13,
    id_partner: 7,
    game_name: 'Token Listrik PLN',
    category: 'Listrik',
    game_status: 'active',
    created_at: '2026-07-03 10:00:00',
  },
  {
    id_game: 14,
    id_partner: 7,
    game_name: 'Pulsa Telkomsel',
    category: 'Pulsa',
    game_status: 'active',
    created_at: '2026-07-03 10:05:00',
  },
  {
    id_game: 15,
    id_partner: 7,
    game_name: 'Pulsa Indosat IM3',
    category: 'Pulsa',
    game_status: 'active',
    created_at: '2026-07-03 10:10:00',
  },
  {
    id_game: 16,
    id_partner: 7,
    game_name: 'Pulsa XL / Axis',
    category: 'Pulsa',
    game_status: 'active',
    created_at: '2026-07-03 10:15:00',
  },
  {
    id_game: 17,
    id_partner: 8,
    game_name: 'Google Play Voucher',
    category: 'Voucher',
    game_status: 'active',
    created_at: '2026-07-03 10:20:00',
  },
  {
    id_game: 18,
    id_partner: 8,
    game_name: 'Spotify & Netflix Gift',
    category: 'Voucher',
    game_status: 'active',
    created_at: '2026-07-03 10:25:00',
  },

  // Expanded Mobile Games (19–23)
  {
    id_game: 19,
    id_partner: 6,
    game_name: 'Honor of Kings',
    category: 'MOBA',
    game_status: 'active',
    created_at: '2026-07-04 09:00:00',
  },
  {
    id_game: 20,
    id_partner: 5,
    game_name: 'Clash Royale',
    category: 'Strategy',
    game_status: 'active',
    created_at: '2026-07-04 09:05:00',
  },
  {
    id_game: 21,
    id_partner: 5,
    game_name: 'Brawl Stars',
    category: 'Action',
    game_status: 'active',
    created_at: '2026-07-04 09:10:00',
  },
  {
    id_game: 22,
    id_partner: 8,
    game_name: 'eFootball 2026',
    category: 'Sports',
    game_status: 'active',
    created_at: '2026-07-04 09:15:00',
  },
  {
    id_game: 23,
    id_partner: 6,
    game_name: 'Blood Strike',
    category: 'Battle Royale',
    game_status: 'active',
    created_at: '2026-07-04 09:20:00',
  },

  // Expanded PC Games (24–26)
  {
    id_game: 24,
    id_partner: 9,
    game_name: 'Point Blank',
    category: 'FPS',
    game_status: 'active',
    created_at: '2026-07-04 09:25:00',
  },
  {
    id_game: 25,
    id_partner: 4,
    game_name: 'League of Legends',
    category: 'MOBA',
    game_status: 'active',
    created_at: '2026-07-04 09:30:00',
  },
  {
    id_game: 26,
    id_partner: 3,
    game_name: 'Zenless Zone Zero',
    category: 'RPG',
    game_status: 'active',
    created_at: '2026-07-04 09:35:00',
  },

  // Expanded Vouchers (27–28)
  {
    id_game: 27,
    id_partner: 8,
    game_name: 'PlayStation Store Gift',
    category: 'Voucher',
    game_status: 'active',
    created_at: '2026-07-04 09:40:00',
  },
  {
    id_game: 28,
    id_partner: 8,
    game_name: 'Discord Nitro & Vidio',
    category: 'Voucher',
    game_status: 'active',
    created_at: '2026-07-04 09:45:00',
  },

  // Kuota & Paket Data (29–34)
  {
    id_game: 29,
    id_partner: 7,
    game_name: 'Kuota Telkomsel',
    category: 'Kuota',
    game_status: 'active',
    created_at: '2026-07-04 10:00:00',
  },
  {
    id_game: 30,
    id_partner: 7,
    game_name: 'Kuota Indosat IM3',
    category: 'Kuota',
    game_status: 'active',
    created_at: '2026-07-04 10:05:00',
  },
  {
    id_game: 31,
    id_partner: 7,
    game_name: 'Kuota XL & Axis',
    category: 'Kuota',
    game_status: 'active',
    created_at: '2026-07-04 10:10:00',
  },
  {
    id_game: 32,
    id_partner: 7,
    game_name: 'Kuota Tri (3)',
    category: 'Kuota',
    game_status: 'active',
    created_at: '2026-07-04 10:15:00',
  },
  {
    id_game: 33,
    id_partner: 7,
    game_name: 'Kuota Smartfren',
    category: 'Kuota',
    game_status: 'active',
    created_at: '2026-07-04 10:20:00',
  },
  {
    id_game: 34,
    id_partner: 7,
    game_name: 'Kuota by.U',
    category: 'Kuota',
    game_status: 'active',
    created_at: '2026-07-04 10:25:00',
  },

  // E-Wallet & Tagihan (35–36)
  {
    id_game: 35,
    id_partner: 7,
    game_name: 'Top-Up E-Wallet',
    category: 'E-Wallet',
    game_status: 'active',
    created_at: '2026-07-04 10:30:00',
  },
  {
    id_game: 36,
    id_partner: 7,
    game_name: 'Tagihan BPJS & PDAM',
    category: 'Tagihan',
    game_status: 'active',
    created_at: '2026-07-04 10:35:00',
  },
];

export const EXTRA_PRODUCTS: Product[] = [
  // Token Listrik PLN (id_game: 13)
  { id_product: 37, id_game: 13, product_name: 'PLN Token 20K', nominal_amount: 20000, nominal_unit: 'Token', price: 22500, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 38, id_game: 13, product_name: 'PLN Token 50K', nominal_amount: 50000, nominal_unit: 'Token', price: 52500, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 39, id_game: 13, product_name: 'PLN Token 100K', nominal_amount: 100000, nominal_unit: 'Token', price: 102500, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 40, id_game: 13, product_name: 'PLN Token 200K', nominal_amount: 200000, nominal_unit: 'Token', price: 202500, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },

  // Pulsa Telkomsel (id_game: 14)
  { id_product: 41, id_game: 14, product_name: 'Telkomsel 25K', nominal_amount: 25000, nominal_unit: 'Pulsa', price: 26500, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 42, id_game: 14, product_name: 'Telkomsel 50K', nominal_amount: 50000, nominal_unit: 'Pulsa', price: 51500, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 43, id_game: 14, product_name: 'Telkomsel 100K', nominal_amount: 100000, nominal_unit: 'Pulsa', price: 101000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },

  // Pulsa Indosat IM3 (id_game: 15)
  { id_product: 44, id_game: 15, product_name: 'IM3 25K', nominal_amount: 25000, nominal_unit: 'Pulsa', price: 26000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 45, id_game: 15, product_name: 'IM3 50K', nominal_amount: 50000, nominal_unit: 'Pulsa', price: 51000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 46, id_game: 15, product_name: 'IM3 100K', nominal_amount: 100000, nominal_unit: 'Pulsa', price: 100500, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },

  // Pulsa XL / Axis (id_game: 16)
  { id_product: 47, id_game: 16, product_name: 'XL 25K', nominal_amount: 25000, nominal_unit: 'Pulsa', price: 26000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 48, id_game: 16, product_name: 'XL 50K', nominal_amount: 50000, nominal_unit: 'Pulsa', price: 51000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 49, id_game: 16, product_name: 'XL 100K', nominal_amount: 100000, nominal_unit: 'Pulsa', price: 100500, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },

  // Google Play Voucher (id_game: 17)
  { id_product: 50, id_game: 17, product_name: 'Google Play 50K', nominal_amount: 50000, nominal_unit: 'IDR Voucher', price: 53000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 51, id_game: 17, product_name: 'Google Play 100K', nominal_amount: 100000, nominal_unit: 'IDR Voucher', price: 105000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 52, id_game: 17, product_name: 'Google Play 150K', nominal_amount: 150000, nominal_unit: 'IDR Voucher', price: 157000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },

  // Spotify & Netflix Gift (id_game: 18)
  { id_product: 53, id_game: 18, product_name: 'Spotify Premium 1 Bln', nominal_amount: 1, nominal_unit: 'Bulan', price: 55000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 54, id_game: 18, product_name: 'Netflix Gift 1 Bln', nominal_amount: 1, nominal_unit: 'Bulan', price: 120000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 55, id_game: 18, product_name: 'Netflix Gift 3 Bln', nominal_amount: 3, nominal_unit: 'Bulan', price: 345000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },

  // Honor of Kings (id_game: 19)
  { id_product: 56, id_game: 19, product_name: '80 Tokens', nominal_amount: 80, nominal_unit: 'Tokens', price: 16000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 57, id_game: 19, product_name: '240 Tokens', nominal_amount: 240, nominal_unit: 'Tokens', price: 47000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 58, id_game: 19, product_name: '400 Tokens', nominal_amount: 400, nominal_unit: 'Tokens', price: 78000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 59, id_game: 19, product_name: '800 Tokens', nominal_amount: 800, nominal_unit: 'Tokens', price: 155000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },

  // Clash Royale (id_game: 20)
  { id_product: 60, id_game: 20, product_name: '80 Gems', nominal_amount: 80, nominal_unit: 'Gems', price: 16000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 61, id_game: 20, product_name: '500 Gems', nominal_amount: 500, nominal_unit: 'Gems', price: 79000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 62, id_game: 20, product_name: '1200 Gems', nominal_amount: 1200, nominal_unit: 'Gems', price: 159000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 63, id_game: 20, product_name: 'Pass Royale', nominal_amount: 1, nominal_unit: 'Pass', price: 109000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },

  // Brawl Stars (id_game: 21)
  { id_product: 64, id_game: 21, product_name: '30 Gems', nominal_amount: 30, nominal_unit: 'Gems', price: 29000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 65, id_game: 21, product_name: '80 Gems', nominal_amount: 80, nominal_unit: 'Gems', price: 75000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 66, id_game: 21, product_name: '170 Gems', nominal_amount: 170, nominal_unit: 'Gems', price: 149000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 67, id_game: 21, product_name: 'Brawl Pass Plus', nominal_amount: 1, nominal_unit: 'Pass', price: 165000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },

  // eFootball 2026 (id_game: 22)
  { id_product: 68, id_game: 22, product_name: '130 eFootball Coins', nominal_amount: 130, nominal_unit: 'Coins', price: 20000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 69, id_game: 22, product_name: '550 eFootball Coins', nominal_amount: 550, nominal_unit: 'Coins', price: 79000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 70, id_game: 22, product_name: '1040 eFootball Coins', nominal_amount: 1040, nominal_unit: 'Coins', price: 149000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 71, id_game: 22, product_name: '2130 eFootball Coins', nominal_amount: 2130, nominal_unit: 'Coins', price: 295000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },

  // Blood Strike (id_game: 23)
  { id_product: 72, id_game: 23, product_name: '100 Gold', nominal_amount: 100, nominal_unit: 'Gold', price: 15000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 73, id_game: 23, product_name: '500 Gold', nominal_amount: 500, nominal_unit: 'Gold', price: 72000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 74, id_game: 23, product_name: '1000 Gold', nominal_amount: 1000, nominal_unit: 'Gold', price: 142000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },

  // Point Blank (id_game: 24)
  { id_product: 75, id_game: 24, product_name: '1.200 PB Cash', nominal_amount: 1200, nominal_unit: 'PB Cash', price: 10500, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 76, id_game: 24, product_name: '2.400 PB Cash', nominal_amount: 2400, nominal_unit: 'PB Cash', price: 20500, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 77, id_game: 24, product_name: '6.000 PB Cash', nominal_amount: 6000, nominal_unit: 'PB Cash', price: 50500, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 78, id_game: 24, product_name: '12.000 PB Cash', nominal_amount: 12000, nominal_unit: 'PB Cash', price: 99000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },

  // League of Legends (id_game: 25)
  { id_product: 79, id_game: 25, product_name: '575 Riot Points', nominal_amount: 575, nominal_unit: 'RP', price: 55000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 80, id_game: 25, product_name: '1.380 Riot Points', nominal_amount: 1380, nominal_unit: 'RP', price: 132000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 81, id_game: 25, product_name: '2.800 Riot Points', nominal_amount: 2800, nominal_unit: 'RP', price: 262000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },

  // Zenless Zone Zero (id_game: 26)
  { id_product: 82, id_game: 26, product_name: '300 Monochrome', nominal_amount: 300, nominal_unit: 'Monochrome', price: 79000, description: null, requires_user_id: true, requires_server_id: true, product_status: 'active' },
  { id_product: 83, id_game: 26, product_name: '980 Monochrome', nominal_amount: 980, nominal_unit: 'Monochrome', price: 249000, description: null, requires_user_id: true, requires_server_id: true, product_status: 'active' },
  { id_product: 84, id_game: 26, product_name: '1.980 Monochrome', nominal_amount: 1980, nominal_unit: 'Monochrome', price: 479000, description: null, requires_user_id: true, requires_server_id: true, product_status: 'active' },
  { id_product: 85, id_game: 26, product_name: 'Inter-Knot Membership', nominal_amount: 1, nominal_unit: 'Pass', price: 79000, description: null, requires_user_id: true, requires_server_id: true, product_status: 'active' },

  // PlayStation Store Gift (id_game: 27)
  { id_product: 86, id_game: 27, product_name: 'PSN Card IDR 100K', nominal_amount: 100000, nominal_unit: 'IDR Voucher', price: 105000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 87, id_game: 27, product_name: 'PSN Card IDR 250K', nominal_amount: 250000, nominal_unit: 'IDR Voucher', price: 259000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 88, id_game: 27, product_name: 'PSN Card IDR 600K', nominal_amount: 600000, nominal_unit: 'IDR Voucher', price: 615000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },

  // Discord Nitro & Vidio (id_game: 28)
  { id_product: 89, id_game: 28, product_name: 'Discord Nitro 1 Bln', nominal_amount: 1, nominal_unit: 'Bulan', price: 145000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 90, id_game: 28, product_name: 'Vidio Platinum 1 Bln', nominal_amount: 1, nominal_unit: 'Bulan', price: 45000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 91, id_game: 28, product_name: 'Vidio Diamond EPL 1 Bln', nominal_amount: 1, nominal_unit: 'Bulan', price: 99000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },

  // Kuota Telkomsel (id_game: 29)
  { id_product: 92, id_game: 29, product_name: 'Internet Sakti 10GB', nominal_amount: 10, nominal_unit: 'GB', price: 32000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 93, id_game: 29, product_name: 'Combo Sakti 15GB', nominal_amount: 15, nominal_unit: 'GB', price: 48000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 94, id_game: 29, product_name: 'Combo Sakti 28GB', nominal_amount: 28, nominal_unit: 'GB', price: 78000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 95, id_game: 29, product_name: 'Internet Max 45GB', nominal_amount: 45, nominal_unit: 'GB', price: 112000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },

  // Kuota Indosat IM3 (id_game: 30)
  { id_product: 96, id_game: 30, product_name: 'Freedom Internet 10GB', nominal_amount: 10, nominal_unit: 'GB', price: 35000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 97, id_game: 30, product_name: 'Freedom Internet 25GB', nominal_amount: 25, nominal_unit: 'GB', price: 69000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 98, id_game: 30, product_name: 'Freedom Internet 50GB', nominal_amount: 50, nominal_unit: 'GB', price: 105000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },

  // Kuota XL & Axis (id_game: 31)
  { id_product: 99, id_game: 31, product_name: 'Xtra Combo Flex 12GB', nominal_amount: 12, nominal_unit: 'GB', price: 42000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 100, id_game: 31, product_name: 'Bronet 24 Jam 15GB', nominal_amount: 15, nominal_unit: 'GB', price: 45000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 101, id_game: 31, product_name: 'Xtra Combo Flex 25GB', nominal_amount: 25, nominal_unit: 'GB', price: 75000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },

  // Kuota Tri (3) (id_game: 32)
  { id_product: 102, id_game: 32, product_name: 'Happy 12GB 30 Hari', nominal_amount: 12, nominal_unit: 'GB', price: 32000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 103, id_game: 32, product_name: 'AlwaysOn 16GB', nominal_amount: 16, nominal_unit: 'GB', price: 45000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 104, id_game: 32, product_name: 'Happy 30GB 30 Hari', nominal_amount: 30, nominal_unit: 'GB', price: 65000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },

  // Kuota Smartfren (id_game: 33)
  { id_product: 105, id_game: 33, product_name: 'Unlimited Nonstop 12GB', nominal_amount: 12, nominal_unit: 'GB', price: 38000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 106, id_game: 33, product_name: 'Kuota 30GB 30 Hari', nominal_amount: 30, nominal_unit: 'GB', price: 62000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 107, id_game: 33, product_name: 'Kuota 60GB 30 Hari', nominal_amount: 60, nominal_unit: 'GB', price: 98000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },

  // Kuota by.U (id_game: 34)
  { id_product: 108, id_game: 34, product_name: 'by.U Kaget 10GB', nominal_amount: 10, nominal_unit: 'GB', price: 25000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 109, id_game: 34, product_name: 'by.U Yang Bikin Nagih 20GB', nominal_amount: 20, nominal_unit: 'GB', price: 52000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 110, id_game: 34, product_name: 'by.U Puas 35GB', nominal_amount: 35, nominal_unit: 'GB', price: 85000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },

  // Top-Up E-Wallet (id_game: 35)
  { id_product: 111, id_game: 35, product_name: 'GoPay / DANA / OVO 25K', nominal_amount: 25000, nominal_unit: 'Saldo', price: 26500, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 112, id_game: 35, product_name: 'GoPay / DANA / OVO 50K', nominal_amount: 50000, nominal_unit: 'Saldo', price: 51500, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 113, id_game: 35, product_name: 'GoPay / DANA / OVO 100K', nominal_amount: 100000, nominal_unit: 'Saldo', price: 101500, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 114, id_game: 35, product_name: 'GoPay / DANA / OVO 250K', nominal_amount: 250000, nominal_unit: 'Saldo', price: 252000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },

  // Tagihan BPJS & PDAM (id_game: 36)
  { id_product: 115, id_game: 36, product_name: 'BPJS Kesehatan Kelas 3', nominal_amount: 35000, nominal_unit: 'Tagihan', price: 37500, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 116, id_game: 36, product_name: 'BPJS Kesehatan Kelas 2', nominal_amount: 100000, nominal_unit: 'Tagihan', price: 102500, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 117, id_game: 36, product_name: 'BPJS Kesehatan Kelas 1', nominal_amount: 150000, nominal_unit: 'Tagihan', price: 152500, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
  { id_product: 118, id_game: 36, product_name: 'Tagihan PDAM 100K', nominal_amount: 100000, nominal_unit: 'Tagihan', price: 103000, description: null, requires_user_id: true, requires_server_id: false, product_status: 'active' },
];
