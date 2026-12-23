// Gamma Bambu Lab: nomi e pesi dallo store EU (dicembre 2026), codici colore indicativi.
import type { Finish } from './vase'

export interface Preset {
  id: string
  name: string
  group: string
  finish: Finish
  weight: number
  colors: [name: string, ...hex: string[]][]
}

/** "Nome=hex[/hex…]; …" */
const c = (s: string): Preset['colors'] =>
  s.split(';').map((x) => { const [n, h] = x.trim().split('='); return [n, ...h.split('/').map((v) => '#' + v.toLowerCase())] })

const p = (id: string, name: string, group: string, finish: Finish, colors: string, weight = 1000): Preset =>
  ({ id, name, group, finish, weight, colors: c(colors) })

export const PRESETS: Preset[] = [
  p('pla-basic', 'PLA Basic', 'PLA', 'basic', 'Jade White=FFFFFF; Beige=F7E6DE; Light Gray=D1D3D5; Yellow=F4EE2A; Sunflower Yellow=FEC600; Gold=E4BD68; Pumpkin Orange=FF9016; Orange=FF6A13; Bright Green=BECF00; Bambu Green=00AE42; Mistletoe Green=3F8E43; Pink=F55A74; Hot Pink=F5547C; Magenta=EC008C; Red=C12E1F; Maroon Red=9D2235; Purple=5E43B7; Indigo Purple=482960; Turquoise=00B1B7; Cyan=0086D6; Cobalt Blue=0056B8; Blue=0A2989; Brown=9D432C; Cocoa Brown=6F5034; Bronze=847D48; Gray=8E9089; Silver=A6A9AA; Blue Grey=5B6579; Dark Gray=545454; Black=101010'),
  p('pla-matte', 'PLA Matte', 'PLA', 'matte', 'Ivory White=FFFFFF; Bone White=CBC6B8; Lemon Yellow=F7D959; Mandarin Orange=F99963; Sakura Pink=E8AFCF; Lilac Purple=AE96D4; Plum=950051; Scarlet Red=DE4343; Dark Red=BB3D43; Apple Green=C2E189; Grass Green=61C680; Dark Green=68724D; Ice Blue=A3D8E1; Sky Blue=56B7E6; Marine Blue=0078BF; Dark Blue=042F56; Desert Tan=E8DBB7; Latte Brown=D3B7A7; Caramel=AE835B; Terracotta=B15533; Dark Brown=7D6556; Dark Chocolate=4D3324; Ash Gray=9B9EA0; Nardo Gray=757575; Charcoal=151515'),
  p('pla-silk', 'PLA Silk+', 'PLA', 'silk', 'Titan Gray=5F6367; Rose Gold=BA9594; Baby Blue=A8C6EE; Champagne=F3CFB2; Mint=96DCB9; Candy Red=D02727; Candy Green=018814; Blue=008BDA; Purple=8671CB; Pink=F7ADA6; White=FFFFFF; Silver=C8C8C8; Gold=F4A925'),
  p('pla-silk-multi', 'PLA Silk Multi-Color', 'PLA', 'silkmulti', 'Mystic Magenta=720062/3A913F; Phantom Blue=00629B/101820; Velvet Eclipse=0B0B0B/A34342; Neon City=0047BB/BB22A3; Midnight Blaze=0047BB/7D2140; Gilded Rose=FF9425/FCA2BF; Blue Hawaii=418FDE/6CD4BC; Dawn Radiance=EC984C/6CD4BC/A66EB9/D87694; Aurora Purple=7F3696/006EC9; South Beach=468791/B03C63/DB7E58'),
  p('pla-gradient', 'PLA Basic Gradient', 'PLA', 'gradient', 'Cotton Candy Cloud=E9E2EC/8EC6EA/E7A7C7; Blueberry Bubblegum=6FCAEF/8573DD/E8A3D0; Pink Citrus=F78A8A/F9B26B/F7E08A; Mint Lime=BAF382/43B7A0; Dusk Glare=FF7F50/F9C846/F56A8A; Ocean to Meadow=307FE2/63C7B2/B8E27A; Arctic Whisper=9CDBD9/5FA8D3/E8F4F8; Solar Breeze=F3D9D5/F78F77/E94B3C'),
  p('pla-marble', 'PLA Marble', 'PLA', 'marble', 'White Marble=F2EFEA; Red Granite=AD4E38'),
  p('pla-sparkle', 'PLA Sparkle', 'PLA', 'sparkle', 'Alpine Green Sparkle=3F5443; Slate Gray Sparkle=8E9089; Royal Purple Sparkle=483D8B; Crimson Red Sparkle=792B36; Onyx Black Sparkle=2D2B28; Classic Gold Sparkle=CEA629'),
  p('pla-metal', 'PLA Metal', 'PLA', 'metal', 'Cobalt Blue Metallic=39699E; Oxide Green Metallic=1D7C6A; Iridium Gold Metallic=B39B84; Copper Brown Metallic=AA6443; Iron Gray Metallic=43403D'),
  p('pla-galaxy', 'PLA Galaxy', 'PLA', 'galaxy', 'Purple=594177; Green=3B665E; Nebulae=424379; Brown=684A43'),
  p('pla-glow', 'PLA Glow', 'PLA', 'glow', 'Glow Orange=FF9D5B; Glow Yellow=F8ED80; Glow Green=A1FFAC; Glow Pink=F17B8F; Glow Blue=7AC0E9'),
  p('pla-wood', 'PLA Wood', 'PLA', 'wood', 'Classic Birch=918669; Black Walnut=4F3F24; Rosewood=4C241C; Clay Brown=995F11; White Oak=D6CCA3; Ochre Yellow=C98935'),
  p('pla-translucent', 'PLA Translucent', 'PLA', 'translucent', 'Teal=009FA1; Blue=0047BB; Purple=8344B0; Orange=F74E02; Red=B50011; Light Jade=96D8AF; Mellow Yellow=F5DBAB; Cherry Pink=F5B6CD; Ice Blue=B8CDE9; Lavender=B8ACD6'),
  p('pla-tough', 'PLA Tough+', 'PLA', 'basic', 'White=FFFFFF; Yellow=FEDB00; Orange=DC3A27; Gray=AFB1AE; Silver=959698; Cyan=009BD8; Black=101010'),
  p('pla-pure', 'PLA Pure', 'PLA', 'basic', 'Pure White=FFFFFF; Milky Pink=F3C9CF; Baby Blue=A9CBE8; Apricot=F8C9A0; Absolute Black=0C0C0C'),
  p('pla-palette', 'PLA Palette', 'PLA', 'basic', 'Cyan=0086D6; Magenta=EC008C; Yellow=FCE300; Key=101010; White=FFFFFF'),
  p('pla-cf', 'PLA-CF', 'PLA', 'fiber', 'Black=1C1C1C; Matcha Green=5C9748; Burgundy Red=951E23; Jeans Blue=6E88BC; Lava Gray=4D5054; Royal Blue=2842AD; Iris Purple=69398E'),
  p('pla-aero', 'PLA Aero', 'PLA', 'foam', 'White=FFFFFF; Gray=8F9396'),
  p('petg-basic', 'PETG Basic', 'PETG', 'basic', 'White=FFFFFF; Black=101010; Gray=7F7F7F; Dark Beige=CDB99A; Yellow=FCE300; Sunflower Yellow=FFB81C; Orange=F75403; Red=D6001C; Hot Pink=F0568C; Purple=6D4AA8; Green=00AE42; Bright Green=6EC72D; Pine Green=1F5B43; Misty Blue=8AA6BF; Reflex Blue=001489; Navy Blue=0C2340; Dark Brown=4F2C1D'),
  p('petg-matte', 'PETG Matte', 'PETG', 'matte', 'White=FFFFFF; Black=151515; Gray=808286; Pink=F2B3C4; Violet=A79BD8; Baby Blue=AFD3E3; Avocado Green=BBD48F; Lime=BFD730'),
  p('petg-translucent', 'PETG Translucent', 'PETG', 'translucent', 'Clear=F1F3F2; Teal=77EDD7; Light Blue=61B0FF; Pink=F9C1BD; Olive=748C45; Orange=FF911A; Purple=D6ABFF; Brown=C9A381; Gray=8E8E8E'),
  p('petg-cf', 'PETG-CF', 'PETG', 'fiber', 'Black=1C1C1C; Titan Gray=565656; Indigo Blue=324585; Violet Purple=583061; Malachite Green=16B08E; Brick Red=9F332A'),
  p('abs', 'ABS', 'ABS / ASA', 'basic', 'White=FFFFFF; Black=101010; Silver=87909A; Red=D32941; Orange=FF6A13; Tangerine Yellow=FFC72C; Bambu Green=00AE42; Olive=789D4A; Azure=489FDF; Blue=0A2CA5; Navy Blue=0C2340'),
  p('abs-gf', 'ABS-GF', 'ABS / ASA', 'fiber', 'White=F2F2F0; Black=1C1C1C; Gray=C6C6C6; Red=E83100; Orange=F48438; Blue=0C3B95'),
  p('asa', 'ASA', 'ABS / ASA', 'basic', 'White=FFFAF2; Black=101010; Gray=8A949E; Red=E02928; Green=00A6A0; Blue=2140B4'),
  p('asa-aero', 'ASA Aero', 'ABS / ASA', 'foam', 'White=F5F1DD'),
  p('asa-cf', 'ASA-CF', 'ABS / ASA', 'fiber', 'Black=1C1C1C', 750),
  p('tpu-ams', 'TPU for AMS', 'TPU', 'rubber', 'White=FFFFFF; Black=101010; Gray=939393; Red=ED0000; Yellow=F9EF41; Neon Green=90FF1A; Blue=5898DD'),
  p('tpu-95a', 'TPU 95A HF', 'TPU', 'rubber', 'White=FFFFFF; Black=101010; Gray=898D8D; Red=C8102E; Yellow=F3E600; Blue=0072CE'),
  p('tpu-soft', 'TPU 85A / 90A', 'TPU', 'rubber', 'White=FFFFFF; Black=101010; Cocoa Brown=6F5034; Quicksilver=A9ACB0; Frozen=CFE6F2; Blaze=E2452B; Light Cyan=A5E0E4; Neon Orange=FF6B2C; Grape Jelly=5B3A78; Crystal Blue=5AA6DE; Rose Beige=E3B8A5; Lime Green=B5DE3A'),
  p('pc', 'PC', 'Tecnici', 'translucent', 'White=FFFFFF; Black=1A1A1A; Clear Black=5A5A5A; Transparent=E8ECEC'),
  p('pc-fr', 'PC FR', 'Tecnici', 'basic', 'White=FFFFFF; Gray=A8A8AA; Black=101010'),
  p('pa6-cf', 'PA6-CF', 'Tecnici', 'fiber', 'Black=1C1C1C', 500),
  p('pa6-gf', 'PA6-GF', 'Tecnici', 'fiber', 'Black=1C1C1C; White=EDEDED; Gray=5F6367; Blue=5BA9E0; Orange=FF6B2C; Yellow=F2D64B; Lime=B9D94A; Brown=5A4636'),
  p('paht-cf', 'PAHT-CF', 'Tecnici', 'fiber', 'Black=1C1C1C', 500),
  p('pet-cf', 'PET-CF', 'Tecnici', 'fiber', 'Black=1C1C1C', 500),
  p('ppa-cf', 'PPA-CF', 'Tecnici', 'fiber', 'Black=1C1C1C', 750),
  p('pps-cf', 'PPS-CF', 'Tecnici', 'fiber', 'Black=1C1C1C', 750),
  p('support-pla', 'Support for PLA', 'Supporti', 'support', 'White=F6F6F4; Black=1C1C1C', 500),
  p('support-pla-petg', 'Support for PLA/PETG', 'Supporti', 'support', 'Nature=EFE8D8; Black=1C1C1C', 500),
  p('support-abs', 'Support for ABS', 'Supporti', 'support', 'White=F6F6F4', 500),
  p('pva', 'PVA', 'Supporti', 'support', 'Clear=F0EBDD', 500),
]

export const GROUPS = [...new Set(PRESETS.map((x) => x.group))]
const index = new Map(PRESETS.map((x) => [x.id, x]))
export const presetOf = (id: string): Preset => index.get(id) ?? PRESETS[0]

export const BRANDS = ['Bambu Lab', 'eSUN', 'Sunlu', 'Polymaker', 'Prusament', 'Elegoo', 'Creality', 'Jayo', 'Overture', 'Anycubic']
