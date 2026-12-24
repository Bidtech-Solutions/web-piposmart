package seed

import (
	"fmt"

	"gorm.io/gorm"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/models"
)

// Content mengisi mitra, paket, foto pelanggan, dan artikel awal sekali saja. Tabel yang pernah berisi
// (termasuk data yang sudah dihapus) tidak pernah diisi ulang.
func Content(db *gorm.DB) error {
	if empty, err := isEmpty(db.Unscoped().Model(&models.Partner{})); err != nil {
		return err
	} else if empty {
		if err := db.Create(partners()).Error; err != nil {
			return err
		}
	}
	if empty, err := isEmpty(db.Unscoped().Model(&models.Plan{})); err != nil {
		return err
	} else if empty {
		if err := db.Create(plans()).Error; err != nil {
			return err
		}
	}
	if empty, err := isEmpty(db.Unscoped().Model(&models.Customer{})); err != nil {
		return err
	} else if empty {
		if err := db.Create(customers()).Error; err != nil {
			return err
		}
	}
	// Setiap artikel butuh penulis; tanpa akun admin, artikel dilewati.
	var author models.User
	if err := db.Order("id ASC").Limit(1).Find(&author).Error; err != nil || author.ID == 0 {
		return err
	}
	// Per slug, termasuk yang sudah dihapus, supaya artikel yang dibuang tidak muncul lagi.
	for _, post := range *starterArticles() {
		q := db.Unscoped().Model(&models.Post{}).Where("slug = ? AND locale = ?", post.Slug, post.Locale)
		if empty, err := isEmpty(q); err != nil {
			return err
		} else if empty {
			post.AuthorID = author.ID
			if err := db.Create(&post).Error; err != nil {
				return err
			}
		}
	}
	return nil
}

func isEmpty(q *gorm.DB) (bool, error) {
	var n int64
	err := q.Count(&n).Error
	return n == 0, err
}

func partners() *[]models.Partner {
	names := [][2]string{
		{"Space Laundry", "a16-logo-space-laundry"},
		{"Anzu Laundry", "a17-logo-anzu-laundry"},
		{"Express Laundry", "a18-logo-express-laundry"},
		{"Gloria Laundry", "a19-logo-gloria-laundry"},
		{"Junior Laundry", "a20-logo-junior-laundry"},
		{"Keisha Laundry", "a21-logo-keisha-laundry"},
		{"Djava Laundry", "a22-logo-djava-laundry"},
		{"Real Clean Laundry", "a23-logo-real-clean-laundry"},
		{"Rumah Laundry", "a24-logo-rumah-laundry"},
		{"Siap Laundry", "a25-logo-siap-laundry"},
		{"Marisini Laundry", "a26-logo-marisini-laundry"},
		{"Cleanlite Laundry", "a27-logo-cleanlite-laundry"},
	}
	rows := make([]models.Partner, 0, len(names))
	for i, n := range names {
		rows = append(rows, models.Partner{Name: n[0], LogoURL: "/assets/" + n[1] + ".webp", SortOrder: i + 1, Active: true})
	}
	return &rows
}

// customers: foto mitra dari beranda website lama. Consent sengaja kosong: izinnya dicatat admin.
func customers() *[]models.Customer {
	stories := []string{
		"Mitra menunjukkan aplikasi Piposmart, dengan spanduk Dukung UMKM Bersama Piposmart.",
		"Mitra di depan deretan mesin cuci, menunjukkan ponsel yang dipakai menjalankan outletnya.",
		"Dua mitra bersama spanduk Piposmart di outlet laundry koin.",
		"Mitra menunjukkan aplikasi Piposmart di samping daftar harga layanan outletnya.",
		"Mitra laundry swalayan menunjukkan beranda aplikasi Piposmart di depan mesin cucinya.",
		"Mitra memegang aplikasi Piposmart di outletnya, di samping spanduk Piposmart.",
		"Mitra laundry koin menunjukkan aplikasi Piposmart di outletnya.",
	}
	rows := make([]models.Customer, 0, len(stories))
	for i, story := range stories {
		rows = append(rows, models.Customer{
			Name: "Mitra Piposmart", Story: story, PhotoURL: fmt.Sprintf("/assets/mitra/mitra-%d.webp", i+1),
			SortOrder: i + 1, Active: true,
		})
	}
	return &rows
}

func plans() *[]models.Plan {
	return &[]models.Plan{
		{Name: "Basic", Featured: false, Price: "Rp858.000", StrikePrice: "Rp936.000", SortOrder: 1, Active: true,
			Subtitle: "Untuk mulai beralih dari rekap manual", Period: "/ Tahun", MonthlyEq: "Setara Rp71.500 per bulan", CtaLabel: "Berlangganan Sekarang",
			Bullets:    "Transaksi sepuasnya\nPantau Status Orderan Secara Real-Time\nPenambahan Karyawan Maksimal 3 Akun & Otorisasi Akses Fitur\nLaporan Penjualan, Pelanggan, Pengeluaran, Keuntungan",
			SubtitleEn: "For transitioning away from manual spreadsheets", PeriodEn: "/ Year", MonthlyEqEn: "Equivalent to Rp71,500 / month", CtaLabelEn: "Subscribe Now",
			BulletsEn: "Unlimited transactions\nReal-time order status tracking\nUp to 3 staff accounts with feature permissions\nSales, customer, expense & profit reports",
			WaURL:     "https://wa.me/62811773036?text=Halo%20Piposmart%2C%20saya%20mau%20berlangganan%20paket%20Basic"},
		{Name: "Business", Featured: true, Price: "Rp1.298.000", StrikePrice: "Rp1.416.000", SortOrder: 2, Active: true,
			Subtitle: "Untuk operasional yang makin ramai", Period: "/ Tahun", MonthlyEq: "Setara ±Rp108.200 per bulan", CtaLabel: "Berlangganan Sekarang",
			Bullets:    "Mendapatkan semua Fitur Basic dengan tambahan:\nLaporan Omset & Analisis Kinerja Penjualan\nLaporan Deposit & Membership\nPenambahan Karyawan Maksimal 5 Akun & Otorisasi Akses Fitur\nKirim Struk Fisik & Digital via Whatsapp",
			SubtitleEn: "For busy daily laundry operations", PeriodEn: "/ Year", MonthlyEqEn: "Equivalent to ±Rp108,200 / month", CtaLabelEn: "Subscribe Now",
			BulletsEn: "All Basic features plus:\nRevenue & sales performance analytics\nDeposit & membership reports\nUp to 5 staff accounts with feature permissions\nPrint physical receipts & send digital receipts via WhatsApp",
			WaURL:     "https://wa.me/62811773036?text=Halo%20Piposmart%2C%20saya%20mau%20berlangganan%20paket%20Business"},
		{Name: "Pro", Featured: false, Price: "Rp1.688.000", StrikePrice: "Rp2.016.000", SortOrder: 3, Active: true,
			Subtitle: "Untuk laundry yang terus bertumbuh", Period: "/ Tahun", MonthlyEq: "Setara ±Rp140.700 per bulan", CtaLabel: "Berlangganan Sekarang",
			Bullets:    "Mendapatkan semua Fitur Business dengan tambahan:\nLaporan Loyalitas Pelanggan\nLaporan Perhitungan Gaji Karyawan\nLaporan Transaksi Pengerjaan Karyawan\nLaporan Inventory\nLaporan Piutang Pelanggan\nUnlimited Penambahan Akun Karyawan & Otorisasi Akses Fitur",
			SubtitleEn: "For fast-growing & multi-branch laundries", PeriodEn: "/ Year", MonthlyEqEn: "Equivalent to ±Rp140,700 / month", CtaLabelEn: "Subscribe Now",
			BulletsEn: "All Business features plus:\nCustomer loyalty report\nStaff payroll calculation report\nStaff task completion report\nInventory report\nCustomer receivables report\nUnlimited staff accounts with feature permissions",
			WaURL:     "https://wa.me/62811773036?text=Halo%20Piposmart%2C%20saya%20mau%20berlangganan%20paket%20Pro"},
	}
}
