package seed

import (
	"time"

	"github.com/bidtech-solutions/web-piposmart/backend/internal/models"
)

// starterArticles: artikel awal usaha laundry, langsung terbit; admin bisa mengubah atau menghapusnya.
func starterArticles() *[]models.Post {
	now, n := time.Now(), 0
	article := func(slug, title, category, cover, excerpt, content string) models.Post {
		// Urutan di daftar ini = urutan tampil (paling atas paling baru).
		published := now.Add(-time.Duration(n) * time.Minute)
		n++
		return models.Post{
			Type: models.PostTypeArticle, Status: models.PostStatusPublished, Locale: "id", PublishedAt: &published,
			Slug: slug, Title: title, Category: category, CoverURL: "/assets/fitur/" + cover + ".webp",
			Excerpt: excerpt, Content: content,
		}
	}
	return &[]models.Post{
		article("menghitung-harga-laundry-kiloan", "Cara Menghitung Harga Laundry Kiloan agar Tetap Untung", "Tips Keuangan Laundry", "fitur-laporan-usaha",
			"Harga yang terlalu murah membuat usaha sibuk tanpa untung. Begini cara menghitungnya.",
			"<p>Harga kiloan sebaiknya dihitung dari biaya, bukan hanya meniru tetangga.</p><h2>1. Catat biaya per kilo</h2><p>Jumlahkan deterjen, pewangi, plastik, listrik, air, dan gas untuk satu bulan, lalu bagi dengan total kilo cucian bulan itu.</p><h2>2. Tambahkan biaya tetap</h2><p>Gaji karyawan, sewa tempat, dan cicilan mesin juga harus dibagi ke setiap kilo.</p><h2>3. Tentukan keuntungan</h2><p>Setelah biaya per kilo diketahui, tambahkan margin yang ingin dicapai. Tinjau lagi setiap kali harga bahan naik.</p>"),
		article("cucian-tidak-tertukar", "5 Kebiasaan agar Cucian Pelanggan Tidak Tertukar", "Operasional Bisnis Laundry", "fitur-pesanan",
			"Cucian tertukar membuat pelanggan hilang. Lima kebiasaan ini membantu mencegahnya.",
			"<ol><li>Beri nota dan label pada setiap pesanan sejak diterima.</li><li>Hitung dan catat jumlah item di depan pelanggan.</li><li>Cuci pesanan dengan penanda yang jelas, jangan digabung tanpa label.</li><li>Sediakan rak bernomor untuk cucian yang sudah selesai.</li><li>Cocokkan nota saat pengambilan.</li></ol>"),
		article("menjaga-pelanggan-laundry", "Cara Membuat Pelanggan Laundry Datang Kembali", "Strategi Bisnis Laundry", "fitur-pelanggan",
			"Mempertahankan pelanggan lama lebih hemat daripada terus mencari yang baru.",
			"<p>Pelanggan kembali karena hasilnya rapi, selesainya tepat waktu, dan komunikasinya jelas.</p><h2>Tepati waktu selesai</h2><p>Janjikan waktu yang realistis dan kabari bila cucian sudah siap.</p><h2>Simpan data pelanggan</h2><p>Catat preferensi parfum dan cara lipat agar pelanggan merasa diingat.</p><h2>Beri alasan untuk kembali</h2><p>Deposit atau bonus setelah beberapa kali transaksi bisa menjadi pilihan.</p>"),
		article("mencatat-pengeluaran-laundry", "Pengeluaran Kecil yang Sering Lupa Dicatat Pemilik Laundry", "Tips Keuangan Laundry", "fitur-pengeluaran",
			"Uang terasa habis padahal order ramai. Sering kali penyebabnya pengeluaran kecil yang tidak tercatat.",
			"<p>Pengeluaran kecil jarang terasa satu per satu, tetapi bisa besar bila dijumlahkan sebulan.</p><h2>Yang sering terlewat</h2><ul><li>Plastik, hanger, label, dan kertas struk.</li><li>Bensin untuk antar jemput.</li><li>Perbaikan kecil pada mesin, setrika, atau selang.</li><li>Kuota internet dan biaya administrasi.</li></ul><h2>Cara membiasakan</h2><p>Catat saat uang keluar, jangan menunggu akhir hari. Pisahkan uang usaha dari uang pribadi, lalu tinjau totalnya setiap minggu.</p>"),
		article("layanan-antar-jemput-laundry", "Menyiapkan Layanan Antar Jemput Laundry tanpa Merepotkan", "Strategi Bisnis Laundry", "fitur-antar-jemput",
			"Antar jemput memudahkan pelanggan, asalkan area, jadwal, dan biayanya jelas sejak awal.",
			"<p>Sebelum menawarkan antar jemput, tentukan aturannya agar tidak membebani operasional.</p><h2>Tentukan area layanan</h2><p>Mulai dari lingkungan terdekat, lalu perluas bila jadwal sudah tertata.</p><h2>Hitung biayanya</h2><p>Perhitungkan bensin, waktu karyawan, dan jarak. Sampaikan biaya sebelum menjemput.</p><h2>Atur jadwal</h2><p>Kumpulkan penjemputan searah dalam satu jam tertentu, dan simpan alamat pelanggan supaya tidak ditanyakan berulang.</p>"),
		article("membagi-tugas-karyawan-laundry", "Membagi Tugas Karyawan Laundry agar Pesanan Tidak Menumpuk", "Operasional Bisnis Laundry", "fitur-karyawan",
			"Pesanan sering menumpuk karena semua orang mengerjakan semuanya. Pembagian yang jelas membantu.",
			"<p>Alur kerja yang jelas membuat setiap pesanan punya penanggung jawab.</p><h2>Bagi per tahap</h2><p>Penerimaan, pencucian, pengeringan, setrika, dan pengemasan sebaiknya punya penanggung jawab di setiap giliran.</p><h2>Pakai status pesanan</h2><p>Tandai tahap setiap pesanan agar siapa pun bisa tahu posisinya tanpa bertanya.</p><h2>Batasi akses sesuai peran</h2><p>Berikan akun terpisah untuk tiap karyawan, sehingga catatan transaksi bisa ditelusuri.</p>"),
	}
}
