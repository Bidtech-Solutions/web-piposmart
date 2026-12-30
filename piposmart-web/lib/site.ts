export const site = {
  name: "Piposmart",
  url: process.env.SITE_URL ?? "http://localhost:3000",
  whatsapp: "62811773036",
  email: "support@piposmartlaundry.com",
  playStore: "https://play.google.com/store/apps/details?id=com.piposmart.app",
  appStore: process.env.NEXT_PUBLIC_APP_STORE_URL ?? "",
  social: {
    tiktok: "https://www.tiktok.com/@piposmart.indonesia",
    instagram: "https://www.instagram.com/piposmart/",
    youtube: "https://www.youtube.com/@PiposmartKasirLaundryPintar",
    facebook: "https://www.facebook.com/piposmart.laundry",
  },
  support: {
    contactWhatsapp: "https://api.whatsapp.com/send/?phone=62811773036&text&type=phone_number&app_absent=0",
    guideBook: "https://drive.google.com/file/d/1Fro-tD2wbGDE_LDUAYQLnsYnh1U-Wl-I/view",
    youtubeTutorial: "https://www.youtube.com/playlist?list=PL-cZvYzGib65d5I8mzjEbQGafxZ7AwXgW",
    whatsappTutorial: "https://www.whatsapp.com/channel/0029Vb6WozV6buMAdM16Dr1L",
  },
};

/** Link WhatsApp dengan pesan awal. */
export function whatsappLink(message: string) {
  return `https://api.whatsapp.com/send/?phone=%2B${site.whatsapp}&text=${encodeURIComponent(message)}`;
}
