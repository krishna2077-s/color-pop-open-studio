import type { ColoringPageSpec } from '../types/studio';

function wrapSvg(inner: string, viewBox = '0 0 1000 1000'): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="1000" height="1000" fill="none" stroke="#111111" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
}

function buildLotusMandala(): string {
  const parts: string[] = [];
  const cx = 500;
  const cy = 500;
  // Outer scalloped border
  for (let i = 0; i < 24; i++) {
    const a1 = (i * Math.PI * 2) / 24;
    const a2 = ((i + 1) * Math.PI * 2) / 24;
    const am = (a1 + a2) / 2;
    const x1 = cx + Math.cos(a1) * 410;
    const y1 = cy + Math.sin(a1) * 410;
    const x2 = cx + Math.cos(a2) * 410;
    const y2 = cy + Math.sin(a2) * 410;
    const xm = cx + Math.cos(am) * 465;
    const ym = cy + Math.sin(am) * 465;
    parts.push(`<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${xm.toFixed(1)} ${ym.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" stroke-width="5" fill="#FFFFFF"/>`);
  }
  parts.push(`<circle cx="500" cy="500" r="410" stroke-width="5" fill="#FFFFFF"/>`);
  // Outer lotus petals (16)
  for (let i = 0; i < 16; i++) {
    const deg = i * 22.5;
    parts.push(`<path d="M500 500 C445 350 450 205 500 115 C550 205 555 350 500 500 Z" transform="rotate(${deg} 500 500)" stroke-width="4.5" fill="#FFFFFF"/>`);
  }
  parts.push(`<circle cx="500" cy="500" r="280" stroke-width="5" fill="#FFFFFF"/>`);
  // Middle petals (12)
  for (let i = 0; i < 12; i++) {
    const deg = i * 30 + 15;
    parts.push(`<path d="M500 500 C455 390 460 285 500 225 C540 285 545 390 500 500 Z" transform="rotate(${deg} 500 500)" stroke-width="4.5" fill="#FFFFFF"/>`);
  }
  parts.push(`<circle cx="500" cy="500" r="175" stroke-width="5" fill="#FFFFFF"/>`);
  // Inner petals (8)
  for (let i = 0; i < 8; i++) {
    const deg = i * 45;
    parts.push(`<path d="M500 500 C468 425 470 355 500 325 C530 355 532 425 500 500 Z" transform="rotate(${deg} 500 500)" stroke-width="4.5" fill="#FFFFFF"/>`);
  }
  parts.push(`<circle cx="500" cy="500" r="88" stroke-width="5" fill="#FFFFFF"/>`);
  parts.push(`<circle cx="500" cy="500" r="40" stroke-width="5" fill="#FFFFFF"/>`);
  return wrapSvg(parts.join(''));
}

function buildBotanicalOwl(): string {
  return wrapSvg(`
    <!-- Moon & Sky Backdrop -->
    <circle cx="810" cy="180" r="95" stroke-width="5" fill="#FFFFFF"/>
    <path d="M840 100 A80 80 0 0 0 840 260 A65 65 0 0 1 840 100 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <!-- Branch -->
    <path d="M40 790 Q280 730 520 755 Q770 780 960 715 L960 765 Q760 830 510 805 Q270 780 40 840 Z" stroke-width="5" fill="#FFFFFF"/>
    <!-- Left & Right Leaves -->
    <path d="M160 765 Q100 680 185 630 Q220 710 160 765 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <path d="M235 760 Q280 655 345 690 Q290 755 235 760 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <path d="M760 740 Q790 625 875 645 Q845 730 760 740 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <path d="M845 725 Q925 655 965 710 Q905 765 845 725 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <!-- Owl Wings (separate enclosed body parts) -->
    <path d="M325 390 C235 440 220 620 315 705 C355 660 365 530 345 415 Z" stroke-width="5" fill="#FFFFFF"/>
    <path d="M265 480 Q310 510 345 495" stroke-width="4"/>
    <path d="M255 565 Q305 595 352 575" stroke-width="4"/>
    <path d="M675 390 C765 440 780 620 685 705 C645 660 635 530 655 415 Z" stroke-width="5" fill="#FFFFFF"/>
    <path d="M735 480 Q690 510 655 495" stroke-width="4"/>
    <path d="M745 565 Q695 595 648 575" stroke-width="4"/>
    <!-- Owl Torso -->
    <ellipse cx="500" cy="545" rx="165" ry="195" stroke-width="5" fill="#FFFFFF"/>
    <!-- Belly Shield & Feather Scales -->
    <ellipse cx="500" cy="565" rx="112" ry="145" stroke-width="4.5" fill="#FFFFFF"/>
    <path d="M405 495 Q450 535 500 495 Q550 535 595 495" stroke-width="4"/>
    <path d="M395 555 Q448 595 500 555 Q552 595 605 555" stroke-width="4"/>
    <path d="M405 615 Q452 655 500 615 Q548 655 595 615" stroke-width="4"/>
    <!-- Owl Head & Ear Tufts -->
    <path d="M340 290 L300 185 L405 235 Q500 205 595 235 L700 185 L660 290 C690 360 635 430 500 430 C365 430 310 360 340 290 Z" stroke-width="5" fill="#FFFFFF"/>
    <!-- Facial Discs -->
    <circle cx="425" cy="315" r="72" stroke-width="4.5" fill="#FFFFFF"/>
    <circle cx="575" cy="315" r="72" stroke-width="4.5" fill="#FFFFFF"/>
    <!-- Eyes -->
    <circle cx="425" cy="315" r="40" stroke-width="4.5" fill="#FFFFFF"/>
    <circle cx="425" cy="315" r="18" stroke-width="4.5" fill="#111111"/>
    <circle cx="575" cy="315" r="40" stroke-width="4.5" fill="#FFFFFF"/>
    <circle cx="575" cy="315" r="18" stroke-width="4.5" fill="#111111"/>
    <!-- Beak -->
    <path d="M475 340 L525 340 L500 400 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <!-- Talons -->
    <path d="M415 730 C400 755 410 778 430 780 C445 778 450 755 440 730 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <path d="M560 730 C550 755 555 778 570 780 C590 778 600 755 585 730 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <!-- Stars -->
    <polygon points="150,140 165,180 205,185 173,210 182,250 150,228 118,250 127,210 95,185 135,180" stroke-width="4" fill="#FFFFFF"/>
    <polygon points="245,250 255,275 280,278 260,294 265,318 245,305 225,318 230,294 210,278 235,275" stroke-width="4" fill="#FFFFFF"/>
  `);
}

function buildButterflyGarden(): string {
  return wrapSvg(`
    <!-- Top Left Wing -->
    <path d="M490 430 C390 220 130 165 110 315 C95 430 250 515 485 485 Z" stroke-width="5" fill="#FFFFFF"/>
    <path d="M445 435 C365 300 200 240 175 325 C160 395 275 455 445 455 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <circle cx="245" cy="340" r="42" stroke-width="4.5" fill="#FFFFFF"/>
    <circle cx="345" cy="390" r="30" stroke-width="4.5" fill="#FFFFFF"/>
    <!-- Top Right Wing -->
    <path d="M510 430 C610 220 870 165 890 315 C905 430 750 515 515 485 Z" stroke-width="5" fill="#FFFFFF"/>
    <path d="M555 435 C635 300 800 240 825 325 C840 395 725 455 555 455 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <circle cx="755" cy="340" r="42" stroke-width="4.5" fill="#FFFFFF"/>
    <circle cx="655" cy="390" r="30" stroke-width="4.5" fill="#FFFFFF"/>
    <!-- Bottom Left Wing -->
    <path d="M485 505 C330 500 185 595 215 715 C245 815 395 775 488 575 Z" stroke-width="5" fill="#FFFFFF"/>
    <circle cx="315" cy="675" r="46" stroke-width="4.5" fill="#FFFFFF"/>
    <circle cx="385" cy="595" r="28" stroke-width="4.5" fill="#FFFFFF"/>
    <!-- Bottom Right Wing -->
    <path d="M515 505 C670 500 815 595 785 715 C755 815 605 775 512 575 Z" stroke-width="5" fill="#FFFFFF"/>
    <circle cx="685" cy="675" r="46" stroke-width="4.5" fill="#FFFFFF"/>
    <circle cx="615" cy="595" r="28" stroke-width="4.5" fill="#FFFFFF"/>
    <!-- Butterfly Body & Head -->
    <ellipse cx="500" cy="515" rx="26" ry="135" stroke-width="5" fill="#FFFFFF"/>
    <circle cx="500" cy="355" r="28" stroke-width="5" fill="#FFFFFF"/>
    <path d="M490 330 Q450 245 405 240" stroke-width="4.5"/>
    <circle cx="400" cy="240" r="10" stroke-width="4" fill="#FFFFFF"/>
    <path d="M510 330 Q550 245 595 240" stroke-width="4.5"/>
    <circle cx="600" cy="240" r="10" stroke-width="4" fill="#FFFFFF"/>
    <!-- Corner Flowers -->
    <circle cx="155" cy="845" r="36" stroke-width="4.5" fill="#FFFFFF"/>
    <circle cx="155" cy="780" r="32" stroke-width="4.5" fill="#FFFFFF"/>
    <circle cx="215" cy="820" r="32" stroke-width="4.5" fill="#FFFFFF"/>
    <circle cx="195" cy="895" r="32" stroke-width="4.5" fill="#FFFFFF"/>
    <circle cx="115" cy="895" r="32" stroke-width="4.5" fill="#FFFFFF"/>
    <circle cx="95" cy="820" r="32" stroke-width="4.5" fill="#FFFFFF"/>
    <circle cx="845" cy="845" r="36" stroke-width="4.5" fill="#FFFFFF"/>
    <circle cx="845" cy="780" r="32" stroke-width="4.5" fill="#FFFFFF"/>
    <circle cx="905" cy="820" r="32" stroke-width="4.5" fill="#FFFFFF"/>
    <circle cx="885" cy="895" r="32" stroke-width="4.5" fill="#FFFFFF"/>
    <circle cx="805" cy="895" r="32" stroke-width="4.5" fill="#FFFFFF"/>
    <circle cx="785" cy="820" r="32" stroke-width="4.5" fill="#FFFFFF"/>
  `);
}

function buildPopArtPortrait(): string {
  return wrapSvg(`
    <!-- Pop Art Background Sunburst & Frame -->
    <rect x="70" y="70" width="860" height="860" rx="28" stroke-width="5" fill="#FFFFFF"/>
    <line x1="70" y1="300" x2="930" y2="300" stroke-width="4.5"/>
    <line x1="70" y1="620" x2="930" y2="620" stroke-width="4.5"/>
    <!-- Flowing Hair Sections (distinct enclosed panels) -->
    <path d="M310 220 C205 260 155 430 215 620 L330 620 C280 480 300 320 385 265 Z" stroke-width="5" fill="#FFFFFF"/>
    <path d="M690 220 C795 260 845 430 785 620 L670 620 C720 480 700 320 615 265 Z" stroke-width="5" fill="#FFFFFF"/>
    <path d="M350 225 C430 140 570 140 650 225 C610 290 540 315 500 315 C460 315 390 290 350 225 Z" stroke-width="5" fill="#FFFFFF"/>
    <!-- Neck & Shoulders (separate body parts) -->
    <path d="M435 615 L435 725 L565 725 L565 615 Z" stroke-width="5" fill="#FFFFFF"/>
    <path d="M235 930 C255 765 345 715 435 725 L565 725 C655 715 745 765 765 930 Z" stroke-width="5" fill="#FFFFFF"/>
    <path d="M435 725 L500 810 L565 725 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <!-- Face Contour -->
    <path d="M355 320 C355 245 645 245 645 320 C645 485 595 625 500 625 C405 625 355 485 355 320 Z" stroke-width="5" fill="#FFFFFF"/>
    <!-- Sunglasses Frames & Lenses -->
    <path d="M368 380 L482 380 L470 462 C445 478 395 478 378 455 Z" stroke-width="5" fill="#FFFFFF"/>
    <path d="M632 380 L518 380 L530 462 C555 478 605 478 622 455 Z" stroke-width="5" fill="#FFFFFF"/>
    <line x1="482" y1="398" x2="518" y2="398" stroke-width="5"/>
    <!-- Lips -->
    <path d="M445 535 Q475 512 500 528 Q525 512 555 535 Q500 555 445 535 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <path d="M445 535 Q500 590 555 535 Q500 555 445 535 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <!-- Pop Stars & Clouds -->
    <circle cx="170" cy="175" r="48" stroke-width="4.5" fill="#FFFFFF"/>
    <polygon points="825,130 842,170 885,175 852,202 862,245 825,222 788,245 798,202 765,175 808,170" stroke-width="4.5" fill="#FFFFFF"/>
  `);
}

function buildKoiHarmony(): string {
  return wrapSvg(`
    <circle cx="500" cy="500" r="425" stroke-width="5" fill="#FFFFFF"/>
    <!-- Swirling Water Bands -->
    <path d="M120 320 Q320 220 500 320 T880 320" stroke-width="4.5"/>
    <path d="M100 680 Q320 580 500 680 T900 680" stroke-width="4.5"/>
    <!-- Upper Koi Body -->
    <path d="M310 385 C390 230 620 215 725 340 C665 395 570 415 470 390 C405 375 345 415 310 385 Z" stroke-width="5" fill="#FFFFFF"/>
    <path d="M725 340 C795 275 845 305 835 375 C790 365 755 360 725 340 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <path d="M725 340 C785 380 815 435 765 465 C740 420 730 375 725 340 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <path d="M475 260 C515 190 585 200 605 265 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <circle cx="380" cy="340" r="14" stroke-width="4" fill="#111111"/>
    <!-- Lower Koi Body -->
    <path d="M690 615 C610 770 380 785 275 660 C335 605 430 585 530 610 C595 625 655 585 690 615 Z" stroke-width="5" fill="#FFFFFF"/>
    <path d="M275 660 C205 725 155 695 165 625 C210 635 245 640 275 660 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <path d="M275 660 C215 620 185 565 235 535 C260 580 270 625 275 660 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <path d="M525 740 C485 810 415 800 395 735 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <circle cx="620" cy="660" r="14" stroke-width="4" fill="#111111"/>
    <!-- Center Lotus Flower -->
    <circle cx="500" cy="500" r="52" stroke-width="4.5" fill="#FFFFFF"/>
    <path d="M500 448 C465 395 480 355 500 340 C520 355 535 395 500 448 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <path d="M500 552 C465 605 480 645 500 660 C520 645 535 605 500 552 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <path d="M448 500 C395 465 355 480 340 500 C355 520 395 535 448 500 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <path d="M552 500 C605 465 645 480 660 500 C645 520 605 535 552 500 Z" stroke-width="4.5" fill="#FFFFFF"/>
  `);
}

function buildCrystalDragon(): string {
  return wrapSvg(`
    <!-- Wings -->
    <polygon points="480,450 135,190 220,395 365,455" stroke-width="5" fill="#FFFFFF"/>
    <polygon points="480,450 220,395 160,545 365,505" stroke-width="5" fill="#FFFFFF"/>
    <polygon points="520,450 865,190 780,395 635,455" stroke-width="5" fill="#FFFFFF"/>
    <polygon points="520,450 780,395 840,545 635,505" stroke-width="5" fill="#FFFFFF"/>
    <!-- Dragon Neck & Head -->
    <polygon points="455,445 470,285 530,285 545,445" stroke-width="5" fill="#FFFFFF"/>
    <polygon points="435,285 500,145 565,285 500,320" stroke-width="5" fill="#FFFFFF"/>
    <polygon points="435,215 390,115 465,175" stroke-width="4.5" fill="#FFFFFF"/>
    <polygon points="565,215 610,115 535,175" stroke-width="4.5" fill="#FFFFFF"/>
    <!-- Chest Crystal Armor -->
    <polygon points="415,445 585,445 610,635 500,720 390,635" stroke-width="5" fill="#FFFFFF"/>
    <polygon points="500,465 555,555 500,665 445,555" stroke-width="4.5" fill="#FFFFFF"/>
    <!-- Tail Segments -->
    <polygon points="445,685 555,685 530,815 470,815" stroke-width="5" fill="#FFFFFF"/>
    <polygon points="470,815 530,815 620,905 500,880 415,925" stroke-width="5" fill="#FFFFFF"/>
    <!-- Background Halo Rings -->
    <circle cx="500" cy="500" r="445" stroke-width="4.5"/>
  `);
}

function buildGeometricFox(): string {
  return wrapSvg(`
    <!-- Geometric Moon & Mountains -->
    <circle cx="500" cy="465" r="395" stroke-width="4.5" fill="#FFFFFF"/>
    <polygon points="150,645 340,360 495,645" stroke-width="4.5" fill="#FFFFFF"/>
    <polygon points="510,645 690,330 850,645" stroke-width="4.5" fill="#FFFFFF"/>
    <!-- Fox Ears -->
    <polygon points="315,355 280,150 435,270" stroke-width="5" fill="#FFFFFF"/>
    <polygon points="325,320 305,205 395,275" stroke-width="4" fill="#FFFFFF"/>
    <polygon points="685,355 720,150 565,270" stroke-width="5" fill="#FFFFFF"/>
    <polygon points="675,320 695,205 605,275" stroke-width="4" fill="#FFFFFF"/>
    <!-- Fox Forehead & Cheek Facets -->
    <polygon points="435,270 565,270 500,455" stroke-width="5" fill="#FFFFFF"/>
    <polygon points="315,355 435,270 500,455 345,485" stroke-width="5" fill="#FFFFFF"/>
    <polygon points="685,355 565,270 500,455 655,485" stroke-width="5" fill="#FFFFFF"/>
    <!-- White Cheek & Nose Facets -->
    <polygon points="345,485 500,455 500,605 395,575" stroke-width="5" fill="#FFFFFF"/>
    <polygon points="655,485 500,455 500,605 605,575" stroke-width="5" fill="#FFFFFF"/>
    <polygon points="475,575 525,575 500,615" stroke-width="4.5" fill="#111111"/>
    <!-- Fox Chest & Tail -->
    <polygon points="395,575 500,615 605,575 630,785 370,785" stroke-width="5" fill="#FFFFFF"/>
    <polygon points="630,785 785,710 815,825 655,860" stroke-width="5" fill="#FFFFFF"/>
  `);
}

function buildArtDecoPeacock(): string {
  const feathers: string[] = [];
  for (let i = -5; i <= 5; i++) {
    const deg = i * 16;
    feathers.push(`
      <g transform="rotate(${deg} 500 720)">
        <path d="M500 720 C455 470 455 270 500 130 C545 270 545 470 500 720 Z" stroke-width="4.5" fill="#FFFFFF"/>
        <circle cx="500" cy="215" r="28" stroke-width="4" fill="#FFFFFF"/>
        <circle cx="500" cy="215" r="12" stroke-width="4" fill="#FFFFFF"/>
      </g>
    `);
  }
  return wrapSvg(`
    ${feathers.join('')}
    <!-- Peacock Body & Crown -->
    <path d="M440 720 C415 585 450 455 500 415 C550 455 585 585 560 720 C560 820 530 885 500 885 C470 885 440 820 440 720 Z" stroke-width="5" fill="#FFFFFF"/>
    <circle cx="500" cy="395" r="48" stroke-width="5" fill="#FFFFFF"/>
    <polygon points="490,395 510,395 500,435" stroke-width="4" fill="#FFFFFF"/>
    <circle cx="482" cy="382" r="9" stroke-width="4" fill="#111111"/>
    <circle cx="518" cy="382" r="9" stroke-width="4" fill="#111111"/>
    <line x1="485" y1="350" x2="465" y2="300" stroke-width="4"/>
    <circle cx="465" cy="292" r="9" stroke-width="4" fill="#FFFFFF"/>
    <line x1="500" y1="347" x2="500" y2="290" stroke-width="4"/>
    <circle cx="500" cy="282" r="9" stroke-width="4" fill="#FFFFFF"/>
    <line x1="515" y1="350" x2="535" y2="300" stroke-width="4"/>
    <circle cx="535" cy="292" r="9" stroke-width="4" fill="#FFFFFF"/>
  `);
}

function buildCelestialMoon(): string {
  const rays: string[] = [];
  for (let i = 0; i < 16; i++) {
    const deg = i * 22.5;
    rays.push(`<polygon points="478,240 500,90 522,240" transform="rotate(${deg} 500 500)" stroke-width="4.5" fill="#FFFFFF"/>`);
  }
  return wrapSvg(`
    ${rays.join('')}
    <circle cx="500" cy="500" r="265" stroke-width="5" fill="#FFFFFF"/>
    <!-- Crescent Moon Divider -->
    <path d="M525 275 A210 210 0 0 0 525 725 A165 165 0 0 1 525 275 Z" stroke-width="5" fill="#FFFFFF"/>
    <!-- Stars & Clouds -->
    <polygon points="210,190 225,228 265,232 234,258 244,296 210,275 176,296 186,258 155,232 195,228" stroke-width="4.5" fill="#FFFFFF"/>
    <polygon points="790,190 805,228 845,232 814,258 824,296 790,275 756,296 766,258 735,232 775,228" stroke-width="4.5" fill="#FFFFFF"/>
    <path d="M120 830 Q120 770 185 770 Q215 720 285 735 Q345 725 375 775 Q430 780 430 830 Z" stroke-width="5" fill="#FFFFFF"/>
    <path d="M570 830 Q570 770 635 770 Q665 720 735 735 Q795 725 825 775 Q880 780 880 830 Z" stroke-width="5" fill="#FFFFFF"/>
  `);
}

function buildSeamlessTiles(): string {
  const tiles: string[] = [];
  const step = 200;
  for (let gy = 100; gy <= 900; gy += step) {
    for (let gx = 100; gx <= 900; gx += step) {
      tiles.push(`<rect x="${gx - 100}" y="${gy - 100}" width="200" height="200" stroke-width="4.5" fill="#FFFFFF"/>`);
      tiles.push(`<circle cx="${gx}" cy="${gy}" r="82" stroke-width="4.5" fill="#FFFFFF"/>`);
      tiles.push(`<polygon points="${gx},${gy - 82} ${gx + 82},${gy} ${gx},${gy + 82} ${gx - 82},${gy}" stroke-width="4.5" fill="#FFFFFF"/>`);
      tiles.push(`<circle cx="${gx}" cy="${gy}" r="30" stroke-width="4" fill="#FFFFFF"/>`);
    }
  }
  return wrapSvg(tiles.join(''));
}

function buildFloralBouquet(): string {
  return wrapSvg(`
    <rect x="90" y="90" width="820" height="820" rx="410" stroke-width="5" fill="#FFFFFF"/>
    <!-- Foliage Leaves -->
    <path d="M500 560 C340 500 220 350 265 245 C365 280 450 420 500 560 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <path d="M500 560 C660 500 780 350 735 245 C635 280 550 420 500 560 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <path d="M500 560 C300 610 185 520 205 425 C310 425 420 480 500 560 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <path d="M500 560 C700 610 815 520 795 425 C690 425 580 480 500 560 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <!-- Center Rose -->
    <circle cx="500" cy="400" r="115" stroke-width="5" fill="#FFFFFF"/>
    <circle cx="500" cy="400" r="78" stroke-width="4.5" fill="#FFFFFF"/>
    <circle cx="500" cy="400" r="42" stroke-width="4.5" fill="#FFFFFF"/>
    <!-- Side Blossoms -->
    <circle cx="345" cy="340" r="68" stroke-width="5" fill="#FFFFFF"/>
    <circle cx="345" cy="340" r="30" stroke-width="4.5" fill="#FFFFFF"/>
    <circle cx="655" cy="340" r="68" stroke-width="5" fill="#FFFFFF"/>
    <circle cx="655" cy="340" r="30" stroke-width="4.5" fill="#FFFFFF"/>
    <!-- Vase & Ribbon -->
    <path d="M405 570 L595 570 L645 815 C645 855 355 855 355 815 Z" stroke-width="5" fill="#FFFFFF"/>
    <path d="M405 635 L595 635 L605 685 L395 685 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <path d="M500 660 C440 605 385 635 415 690 Z" stroke-width="4.5" fill="#FFFFFF"/>
    <path d="M500 660 C560 605 615 635 585 690 Z" stroke-width="4.5" fill="#FFFFFF"/>
  `);
}

function buildBlankCanvas(): string {
  return wrapSvg(`<rect x="1" y="1" width="998" height="998" stroke="#E5E7EB" stroke-width="2" fill="#FFFFFF"/>`);
}

export const COLORING_PAGES: ColoringPageSpec[] = [
  {
    id: 'botanical-owl',
    title: 'Botanical Barn Owl',
    category: 'Animals',
    difficulty: 'Detailed',
    badge: 'Outline Lock Demo',
    svgMarkup: buildBotanicalOwl(),
    width: 1000,
    height: 1000,
    accentColor: '#0084FF',
  },
  {
    id: 'lotus-mandala',
    title: 'Lotus Sacred Mandala',
    category: 'Mandalas',
    difficulty: 'Intricate',
    badge: 'Popular',
    svgMarkup: buildLotusMandala(),
    width: 1000,
    height: 1000,
    accentColor: '#AF52DE',
  },
  {
    id: 'pop-portrait',
    title: 'Editorial Pop Portrait',
    category: 'Portraits',
    difficulty: 'Detailed',
    badge: 'Body-Part Lock',
    svgMarkup: buildPopArtPortrait(),
    width: 1000,
    height: 1000,
    accentColor: '#FF3366',
  },
  {
    id: 'butterfly-garden',
    title: 'Monarch & Wildflowers',
    category: 'Botanical',
    difficulty: 'Relaxing',
    svgMarkup: buildButterflyGarden(),
    width: 1000,
    height: 1000,
    accentColor: '#FF9F0A',
  },
  {
    id: 'koi-harmony',
    title: 'Koi Harmony & Waves',
    category: 'Animals',
    difficulty: 'Detailed',
    svgMarkup: buildKoiHarmony(),
    width: 1000,
    height: 1000,
    accentColor: '#00C7BE',
  },
  {
    id: 'crystal-dragon',
    title: 'Stained Glass Dragon',
    category: 'Fantasy',
    difficulty: 'Intricate',
    badge: 'Free Unlock',
    svgMarkup: buildCrystalDragon(),
    width: 1000,
    height: 1000,
    accentColor: '#5856D6',
  },
  {
    id: 'geometric-fox',
    title: 'Geometric Arctic Fox',
    category: 'Animals',
    difficulty: 'Detailed',
    svgMarkup: buildGeometricFox(),
    width: 1000,
    height: 1000,
    accentColor: '#FF6B4A',
  },
  {
    id: 'art-deco-peacock',
    title: 'Art Deco Peacock',
    category: 'Special Events',
    difficulty: 'Intricate',
    badge: 'Special Collection',
    svgMarkup: buildArtDecoPeacock(),
    width: 1000,
    height: 1000,
    accentColor: '#32D74B',
  },
  {
    id: 'celestial-moon',
    title: 'Celestial Sun & Crescent',
    category: 'Fantasy',
    difficulty: 'Relaxing',
    svgMarkup: buildCelestialMoon(),
    width: 1000,
    height: 1000,
    accentColor: '#FFB800',
  },
  {
    id: 'floral-bouquet',
    title: 'Botanical Rose Vase',
    category: 'Botanical',
    difficulty: 'Relaxing',
    svgMarkup: buildFloralBouquet(),
    width: 1000,
    height: 1000,
    accentColor: '#E56B6F',
  },
  {
    id: 'seamless-tiles',
    title: 'Kaleidoscope Mosaic',
    category: 'Patterns',
    difficulty: 'Intricate',
    svgMarkup: buildSeamlessTiles(),
    width: 1000,
    height: 1000,
    accentColor: '#0084FF',
  },
  {
    id: 'blank-studio',
    title: 'Blank Studio Canvas',
    category: 'Blank Canvas',
    difficulty: 'Relaxing',
    badge: 'Freehand',
    svgMarkup: buildBlankCanvas(),
    width: 1000,
    height: 1000,
    accentColor: '#64748B',
  },
];
