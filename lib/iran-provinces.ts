export interface IranProvince {
  code: string;
  nameFa: string;
  nameEn: string;
}

export const SUPPORTED_COUNTRIES = [
  { code: "IR", nameFa: "ایران", nameEn: "Iran" },
] as const;

export const IRAN_PROVINCES: IranProvince[] = [
  { code: "TEH", nameFa: "تهران", nameEn: "Tehran" },
  { code: "ALB", nameFa: "البرز", nameEn: "Alborz" },
  { code: "ISF", nameFa: "اصفهان", nameEn: "Isfahan" },
  { code: "FRS", nameFa: "فارس", nameEn: "Fars" },
  { code: "KRN", nameFa: "خراسان رضوی", nameEn: "Razavi Khorasan" },
  { code: "EAZ", nameFa: "آذربایجان شرقی", nameEn: "East Azerbaijan" },
  { code: "WAZ", nameFa: "آذربایجان غربی", nameEn: "West Azerbaijan" },
  { code: "ARD", nameFa: "اردبیل", nameEn: "Ardabil" },
  { code: "BSH", nameFa: "بوشهر", nameEn: "Bushehr" },
  { code: "CHB", nameFa: "چهارمحال و بختیاری", nameEn: "Chaharmahal and Bakhtiari" },
  { code: "GIL", nameFa: "گیلان", nameEn: "Gilan" },
  { code: "GLS", nameFa: "گلستان", nameEn: "Golestan" },
  { code: "HMD", nameFa: "همدان", nameEn: "Hamadan" },
  { code: "HRZ", nameFa: "هرمزگان", nameEn: "Hormozgan" },
  { code: "ILM", nameFa: "ایلام", nameEn: "Ilam" },
  { code: "KRM", nameFa: "کرمان", nameEn: "Kerman" },
  { code: "KSH", nameFa: "کرمانشاه", nameEn: "Kermanshah" },
  { code: "NKH", nameFa: "خراسان شمالی", nameEn: "North Khorasan" },
  { code: "SKH", nameFa: "خراسان جنوبی", nameEn: "South Khorasan" },
  { code: "KHZ", nameFa: "خوزستان", nameEn: "Khuzestan" },
  { code: "KBA", nameFa: "کهگیلویه و بویراحمد", nameEn: "Kohgiluyeh and Boyer-Ahmad" },
  { code: "KRD", nameFa: "کردستان", nameEn: "Kurdistan" },
  { code: "LRS", nameFa: "لرستان", nameEn: "Lorestan" },
  { code: "MRK", nameFa: "مرکزی", nameEn: "Markazi" },
  { code: "MZN", nameFa: "مازندران", nameEn: "Mazandaran" },
  { code: "QZV", nameFa: "قزوین", nameEn: "Qazvin" },
  { code: "QOM", nameFa: "قم", nameEn: "Qom" },
  { code: "SMN", nameFa: "سمنان", nameEn: "Semnan" },
  { code: "SBL", nameFa: "سیستان و بلوچستان", nameEn: "Sistan and Baluchestan" },
  { code: "YZD", nameFa: "یزد", nameEn: "Yazd" },
  { code: "ZNJ", nameFa: "زنجان", nameEn: "Zanjan" },
];

export function getProvinceByCode(code: string | null | undefined): IranProvince | undefined {
  if (!code) return undefined;
  return IRAN_PROVINCES.find((p) => p.code.toUpperCase() === code.toUpperCase());
}

export function validateIranPostalCode(raw: string): boolean {
  const cleaned = raw
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\s-]/g, "");
  return /^\d{10}$/.test(cleaned);
}

export function validateIranPhone(raw: string): boolean {
  const cleaned = raw
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\s-]/g, "");
  return /^(\+98|0098|0)?9\d{9}$/.test(cleaned) || /^(\+98|0)\d{10}$/.test(cleaned);
}
