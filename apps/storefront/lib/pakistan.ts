export const PROVINCES = [
  { value: "punjab", label: "Punjab" },
  { value: "sindh", label: "Sindh" },
  { value: "kpk", label: "Khyber Pakhtunkhwa" },
  { value: "balochistan", label: "Balochistan" },
  { value: "ajk", label: "Azad Jammu & Kashmir" },
  { value: "gb", label: "Gilgit-Baltistan" },
  { value: "ict", label: "Islamabad Capital Territory" },
];

export const CITIES: Record<string, string[]> = {
  punjab: ["Lahore", "Rawalpindi", "Faisalabad", "Multan", "Sialkot", "Gujranwala", "Gujrat", "Bahawalpur", "Sargodha", "Sheikhupura", "Rahim Yar Khan", "Sahiwal"],
  sindh: ["Karachi", "Hyderabad", "Sukkur", "Larkana", "Nawabshah", "Mirpurkhas", "Khairpur"],
  kpk: ["Peshawar", "Abbottabad", "Mardan", "Swat", "Nowshera", "Kohat", "Mansehra", "Haripur"],
  balochistan: ["Quetta", "Turbat", "Khuzdar", "Hub", "Gwadar", "Chaman"],
  ajk: ["Muzaffarabad", "Mirpur", "Rawalakot", "Bhimber"],
  gb: ["Gilgit", "Skardu", "Hunza", "Ghanche"],
  ict: ["Islamabad"],
};

/** The province option for a saved region, given as its value or its name. "" when it is neither. */
export function provinceValue(region: string | null | undefined): string {
  const wanted = (region ?? "").trim().toLowerCase();
  return PROVINCES.find((p) => p.value === wanted || p.label.toLowerCase() === wanted)?.value ?? "";
}
