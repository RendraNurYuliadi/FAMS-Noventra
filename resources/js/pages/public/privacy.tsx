import { Head } from '../../lib/next-compat';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import FloatingActions from '../../components/FloatingActions';

export default function PrivacyPolicyPage() {
    return (
        <>
            <Head title="Kebijakan Privasi - FAMS" />
            <main className="landing-page min-h-screen bg-surface-primary text-text-primary">
                <Navbar />
                <article className="mx-auto max-w-4xl px-5 pt-32 pb-20 lg:px-8">
                    <p className="text-sm font-semibold text-primary-600">
                        FAMS · Faculty Asset Management System
                    </p>
                    <h1 className="mt-3 text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
                        Kebijakan Privasi
                    </h1>
                    <p className="mt-5 text-base leading-7 text-neutral-600">
                        Kebijakan ini menjelaskan informasi yang diproses FAMS
                        saat Anda menggunakan layanan pengelolaan aset,
                        peminjaman, pengembalian, dan akun pengguna.
                    </p>

                    <div className="mt-10 space-y-8 text-sm leading-7 text-neutral-700">
                        <section>
                            <h2 className="text-lg font-semibold text-neutral-900">
                                Informasi yang kami proses
                            </h2>
                            <p className="mt-2">
                                Saat Anda masuk menggunakan Google, FAMS
                                menerima nama dan alamat email terverifikasi
                                dari Google untuk membuat atau mengakses akun.
                                FAMS tidak menerima kata sandi Google Anda.
                                FAMS juga tidak menyimpan token akses Google
                                setelah proses masuk selesai.
                            </p>
                            <p className="mt-2">
                                Anda dapat memberikan informasi tambahan seperti
                                nomor telepon, kategori dan detail peminjam,
                                informasi profil, serta data yang diperlukan
                                untuk permintaan peminjaman, pengembalian,
                                pengaduan, dan komunikasi dengan FAMS.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-neutral-900">
                                Cara informasi digunakan
                            </h2>
                            <p className="mt-2">
                                Informasi digunakan untuk mengautentikasi
                                pengguna, mengelola akun dan profil, memproses
                                layanan FAMS, menjaga keamanan, serta
                                menghubungi pengguna terkait aktivitas dan
                                permintaan mereka. Informasi akun Google hanya
                                digunakan untuk proses masuk dan pengelolaan
                                akun FAMS; informasi tersebut tidak dijual atau
                                digunakan untuk iklan.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-neutral-900">
                                Akses dan pengungkapan informasi
                            </h2>
                            <p className="mt-2">
                                Informasi hanya dapat diakses oleh personel
                                FAMS yang berwenang sesuai tugasnya, misalnya
                                untuk mengelola akun dan memproses peminjaman.
                                Penyedia layanan teknis yang membantu
                                menjalankan FAMS dapat memproses informasi
                                sebatas yang diperlukan untuk layanan mereka.
                                Informasi juga dapat diungkapkan jika diwajibkan
                                oleh hukum.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-neutral-900">
                                Penyimpanan dan keamanan
                            </h2>
                            <p className="mt-2">
                                FAMS menyimpan informasi selama diperlukan
                                untuk menyediakan layanan, menjaga catatan
                                operasional, dan memenuhi kewajiban yang
                                berlaku. Kami menerapkan kontrol akses serta
                                perlindungan teknis yang wajar untuk membantu
                                mencegah akses atau penggunaan tanpa izin.
                            </p>
                        </section>

                        <section>
                            <h2 className="text-lg font-semibold text-neutral-900">
                                Pilihan dan permintaan pengguna
                            </h2>
                            <p className="mt-2">
                                Anda dapat memperbarui informasi profil melalui
                                pengaturan akun. Untuk pertanyaan, koreksi, atau
                                permintaan terkait informasi pribadi, hubungi
                                kami melalui halaman{' '}
                                <a
                                    href="/kontak"
                                    className="font-semibold text-primary-600 underline underline-offset-4 hover:text-primary-700"
                                >
                                    Kontak FAMS
                                </a>
                                .
                            </p>
                        </section>
                    </div>
                </article>
                <Footer />
                <FloatingActions />
            </main>
        </>
    );
}
