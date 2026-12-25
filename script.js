// === KONFIGURASI FIREBASE SIBUKARAME DESA SUKARAME ===
const firebaseConfig = {
  apiKey: "AIzaSyDBp43EQgND0cLJOeQhJkXZ14Sjynh0oR8",
  authDomain: "sibukarame-desa.firebaseapp.com",
  databaseURL: "https://sibukarame-desa-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "sibukarame-desa",
  storageBucket: "sibukarame-desa.firebasestorage.app",
  messagingSenderId: "861080594454",
  appId: "1:861080594454:web:eac97e76c5a7f0de92ed37",
  measurementId: "G-ZJ6G7QL7C9"
};

// Inisialisasi Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.database();

const KEY_LOGIN = "sibukarame_login_sesi";

// Akun bawaan pertama kali
const AKUN_DEFAULT = {
  username: "Desa Sukarame",
  password: "sukarame.12",
  nama: "IIS AMINAH",
};

let dataArsip = [];
let akunAktif = { ...AKUN_DEFAULT };

window.onload = function () {
  isiPilihanRW();
  pantauDatabaseOnline();
  resetForm();
  perbaruiJam();
  setInterval(perbaruiJam, 1000);
};

// Helper aman agar tidak error jika id elemen berbeda huruf besar/kecil
function getElUsia() {
  return document.getElementById("usia") || document.getElementById("Usia");
}

// --- SINKRONISASI REAL-TIME ANTAR HP & LAPTOP ---
function pantauDatabaseOnline() {
  db.ref("pengaturan/akun").on("value", function (snapshot) {
    if (snapshot.exists()) {
      akunAktif = snapshot.val();
    } else {
      akunAktif = { ...AKUN_DEFAULT };
      db.ref("pengaturan/akun").set(akunAktif);
    }
    muatOperator();
    cekLogin();
  });

  db.ref("arsip_surat").on("value", function (snapshot) {
    const val = snapshot.val();
    if (val) {
      dataArsip = Object.keys(val)
        .map((key) => ({ idFirebase: key, ...val[key] }))
        .sort((a, b) => (b.waktuBuat || 0) - (a.waktuBuat || 0));
    } else {
      dataArsip = [];
    }

    document.getElementById("badgeJumlah").textContent = dataArsip.length;
    tampilTabel();
    hitungStatistik();
    buatNomorOtomatis();
  });
}

// Jam & tanggal real-time di header
function perbaruiJam() {
  const jamEl = document.getElementById("jamLive");
  const tglEl = document.getElementById("tanggalLive");
  if (!jamEl || !tglEl) return;

  const sekarang = new Date();
  const jam = String(sekarang.getHours()).padStart(2, "0");
  const menit = String(sekarang.getMinutes()).padStart(2, "0");
  const detik = String(sekarang.getSeconds()).padStart(2, "0");

  jamEl.textContent = `${jam}.${menit}.${detik} WIB`;
  tglEl.textContent = sekarang.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// Isi RW 01 - RW 16
function isiPilihanRW() {
  const selectRw = document.getElementById("rw");
  selectRw.innerHTML = '<option value="">Pilih RW</option>';
  for (let i = 1; i <= 16; i++) {
    const nomor = i < 10 ? "0" + i : i;
    selectRw.innerHTML += `<option value="RW ${nomor}">RW ${nomor}</option>`;
  }
}

// --- FITUR LIHAT / SEMBUNYIKAN KATA SANDI ---
function toggleSandi(idInput, tombol) {
  const input = document.getElementById(idInput);
  if (!input) return;
  if (input.type === "password") {
    input.type = "text";
    tombol.textContent = "Sembunyikan";
  } else {
    input.type = "password";
    tombol.textContent = "Lihat";
  }
}

// --- LOGIN, LUPA SANDI & UBAH AKUN ---
function cekLogin() {
  if (sessionStorage.getItem(KEY_LOGIN) === "true") {
    document.getElementById("halamanLogin").classList.add("hidden");
    document.getElementById("aplikasiUtama").classList.remove("hidden");
    document.getElementById("aplikasiUtama").classList.add("flex");
  } else {
    document.getElementById("halamanLogin").classList.remove("hidden");
    document.getElementById("aplikasiUtama").classList.add("hidden");
  }
}

document.getElementById("formLogin").addEventListener("submit", function (e) {
  e.preventDefault();
  const user = document.getElementById("loginUser").value.trim().toLowerCase();
  const pass = document.getElementById("loginPass").value.trim();

  if (user === akunAktif.username.toLowerCase() && pass === akunAktif.password) {
    sessionStorage.setItem(KEY_LOGIN, "true");
    document.getElementById("pesanErrorLogin").classList.add("hidden");
    document.getElementById("loginPass").value = "";
    cekLogin();
  } else {
    document.getElementById("pesanErrorLogin").classList.remove("hidden");
  }
});

function tampilKotakReset() {
  document.getElementById("kotakResetAkun").classList.toggle("hidden");
}

function resetAkunDarurat() {
  const teks = document.getElementById("inputKonfirmasiReset").value.trim().toUpperCase();
  if (teks !== "RESET") {
    alert("Ketik kata RESET dengan benar terlebih dahulu.");
    return;
  }
  db.ref("pengaturan/akun").set(AKUN_DEFAULT).then(() => {
    document.getElementById("inputKonfirmasiReset").value = "";
    document.getElementById("kotakResetAkun").classList.add("hidden");
    alert("Akun berhasil dikembalikan ke bawaan! Username: Desa Sukarame | Kata Sandi: sukarame.12");
  });
}

function logout() {
  sessionStorage.removeItem(KEY_LOGIN);
  cekLogin();
}

function muatOperator() {
  document.getElementById("namaOperator").textContent = akunAktif.nama;
  document.getElementById("petugas").value = akunAktif.nama;

  const setUser = document.getElementById("setUser");
  const setNama = document.getElementById("setNamaOperator");
  if (setUser) setUser.value = akunAktif.username;
  if (setNama) setNama.value = akunAktif.nama;
}

document.getElementById("formUbahAkun").addEventListener("submit", function (e) {
  e.preventDefault();
  const userBaru = document.getElementById("setUser").value.trim();
  const namaBaru = document.getElementById("setNamaOperator").value.trim().toUpperCase();
  const passBaru = document.getElementById("setPass").value.trim();

  if (!namaBaru || !userBaru) {
    alert("Nama operator dan username tidak boleh kosong.");
    return;
  }
  if (passBaru.length < 6) {
    alert("Kata sandi baru minimal 6 karakter.");
    return;
  }

  const akunBaru = {
    username: userBaru,
    password: passBaru,
    nama: namaBaru,
  };

  db.ref("pengaturan/akun").set(akunBaru).then(() => {
    document.getElementById("setPass").value = "";
    alert("Akun berhasil diperbarui dan otomatis tersinkron ke semua perangkat!");
  });
});

function resetAkunDefault() {
  if (confirm("Kembalikan akun ke pengaturan bawaan (Desa Sukarame / sukarame.12)?")) {
    db.ref("pengaturan/akun").set(AKUN_DEFAULT).then(() => {
      alert("Akun dikembalikan ke bawaan (Desa Sukarame / sukarame.12).");
    });
  }
}

// --- NAVIGASI TAB ---
function bukaTab(namaTab) {
  document.querySelectorAll(".konten-tab").forEach((el) => el.classList.add("hidden"));
  document.getElementById(namaTab).classList.remove("hidden");

  document.querySelectorAll(".tab-menu").forEach((btn) => {
    btn.classList.remove("bg-white", "text-emerald-900");
    btn.classList.add("text-emerald-100");
  });

  const aktif = document.getElementById("btn-" + namaTab);
  aktif.classList.remove("text-emerald-100");
  aktif.classList.add("bg-white", "text-emerald-900");

  if (namaTab === "tab-arsip") tampilTabel();
  if (namaTab === "tab-statistik") hitungStatistik();
}

// --- NOMOR SURAT & FORMULIR ---
function buatNomorOtomatis() {
  if (document.getElementById("editIndex").value !== "-1") return;

  const selectJenis = document.getElementById("jenisSurat");
  const jenisTerpilih = selectJenis.value;

  if (!jenisTerpilih) {
    document.getElementById("noSurat").value = "";
    return;
  }

  const option = selectJenis.options[selectJenis.selectedIndex];
  const formatKode = option && option.dataset.kode ? option.dataset.kode : "";

  document.getElementById("noSurat").value = formatKode;
}

document.getElementById("nik").addEventListener("input", function () {
  this.value = this.value.replace(/\D/g, "");
});
document.getElementById("noKk").addEventListener("input", function () {
  this.value = this.value.replace(/\D/g, "");
});

document.getElementById("formSurat").addEventListener("submit", function (e) {
  e.preventDefault();

  const nik = document.getElementById("nik").value.trim();
  const noKk = document.getElementById("noKk").value.trim();

  if (nik !== "" && nik.length !== 16) {
    alert("Jika diisi, NIK harus terdiri dari 16 digit angka!");
    return;
  }
  if (noKk !== "" && noKk.length !== 16) {
    alert("Jika diisi, Nomor KK harus terdiri dari 16 digit angka!");
    return;
  }

  const elUsia = getElUsia();

  const dataBaru = {
    noSurat: document.getElementById("noSurat").value.trim(),
    tanggal: document.getElementById("tanggal").value,
    waktu: document.getElementById("waktu").value,
    nama: document.getElementById("nama").value.trim(),
    nik: nik,
    noKk: noKk,
    tempatLahir: document.getElementById("tempatLahir").value.trim(),
    tanggalLahir: document.getElementById("tanggalLahir").value,
    tanggalMeninggal: document.getElementById("tanggalMeninggal").value,
    usia: elUsia ? elUsia.value.trim() : "",
    jenisKelamin: document.getElementById("jenisKelamin").value,
    agama: document.getElementById("agama").value,
    pendidikan: document.getElementById("pendidikan").value,
    pekerjaan: document.getElementById("pekerjaan").value.trim(),
    statusPerkawinan: document.getElementById("statusPerkawinan").value,
    statusKeluarga: document.getElementById("statusKeluarga").value,
    kewarganegaraan: document.getElementById("kewarganegaraan").value,
    namaAyah: document.getElementById("namaAyah").value.trim(),
    namaIbu: document.getElementById("namaIbu").value.trim(),
    noHp: document.getElementById("noHp").value.trim(),
    kampung: document.getElementById("kampung").value,
    rw: document.getElementById("rw").value,
    rt: document.getElementById("rt").value.trim(),
    jenisSurat: document.getElementById("jenisSurat").value,
    petugas: document.getElementById("petugas").value.trim(),
    status: document.getElementById("status").value,
    keperluan: document.getElementById("keperluan").value.trim(),
  };

  const indexEdit = parseInt(document.getElementById("editIndex").value);
  if (indexEdit === -1) {
    dataBaru.waktuBuat = Date.now();
    db.ref("arsip_surat").push(dataBaru).then(() => {
      alert("Data arsip berhasil disimpan dan tersinkron!");
      resetForm();
      bukaTab("tab-arsip");
    });
  } else {
    const idTarget = dataArsip[indexEdit].idFirebase;
    dataBaru.waktuBuat = dataArsip[indexEdit].waktuBuat || Date.now();
    db.ref("arsip_surat/" + idTarget).set(dataBaru).then(() => {
      alert("Data arsip berhasil diperbarui!");
      resetForm();
      bukaTab("tab-arsip");
    });
  }
});

function resetForm() {
  document.getElementById("formSurat").reset();
  document.getElementById("editIndex").value = "-1";
  document.getElementById("tombolSimpan").textContent = "💾 Simpan ke Buku Arsip";
  document.getElementById("kewarganegaraan").value = "WNI";
  const sekarang = new Date();
  document.getElementById("tanggal").value = sekarang.toISOString().split("T")[0];
  document.getElementById("waktu").value =
    String(sekarang.getHours()).padStart(2, "0") + ":" + String(sekarang.getMinutes()).padStart(2, "0");
  muatOperator();
  buatNomorOtomatis();
}

// --- TABEL ARSIP & FILTER ---
function tampilTabel() {
  const kataKunci = document.getElementById("inputCari").value.toLowerCase();
  const fJenis = document.getElementById("filterJenis").value;
  const fStatus = document.getElementById("filterStatus").value;
  const fDari = document.getElementById("filterDari").value;
  const fSampai = document.getElementById("filterSampai").value;

  const hasil = dataArsip.filter((item) => {
    const cocokCari =
      (item.nama || "").toLowerCase().includes(kataKunci) ||
      (item.nik || "").includes(kataKunci) ||
      (item.noKk || "").includes(kataKunci) ||
      (item.noSurat || "").toLowerCase().includes(kataKunci);
    const cocokJenis = fJenis === "" || item.jenisSurat === fJenis;
    const cocokStatus = fStatus === "" || item.status === fStatus;
    const cocokDari = fDari === "" || item.tanggal >= fDari;
    const cocokSampai = fSampai === "" || item.tanggal <= fSampai;

    return cocokCari && cocokJenis && cocokStatus && cocokDari && cocokSampai;
  });

  document.getElementById("teksJumlah").innerHTML =
    `Menampilkan <b>${hasil.length}</b> dari total <b>${dataArsip.length}</b> berkas arsip`;

  const tbody = document.getElementById("tabelArsip");
  const kosong = document.getElementById("pesanKosong");

  if (hasil.length === 0) {
    tbody.innerHTML = "";
    kosong.classList.remove("hidden");
    return;
  }

  kosong.classList.add("hidden");
  tbody.innerHTML = hasil
    .map((item, idx) => {
      const indexAsli = dataArsip.indexOf(item);
      let badgeStatus = "bg-amber-100 text-amber-800";
      if (item.status === "Selesai") badgeStatus = "bg-emerald-100 text-emerald-800";
      if (item.status === "Ditolak") badgeStatus = "bg-red-100 text-red-800";

      return `
        <tr class="hover:bg-slate-50">
          <td class="py-3 px-4">${idx + 1}</td>
          <td class="py-3 px-4">
            <div class="font-mono font-bold text-emerald-800">${item.noSurat || "-"}</div>
            <div class="text-slate-500 text-[11px]">${item.tanggal} (${item.waktu || "-"})</div>
          </td>
          <td class="py-3 px-4">
            <div class="font-bold uppercase">${item.nama}</div>
            <div class="font-mono text-slate-500 text-[11px]">NIK: ${item.nik || "-"}</div>
            ${item.noKk ? `<div class="font-mono text-slate-400 text-[10px]">KK: ${item.noKk}</div>` : ""}
          </td>
          <td class="py-3 px-4">
            <div>${item.kampung}</div>
            <div class="text-slate-500 text-[11px]">${item.rw} / ${item.rt}</div>
          </td>
          <td class="py-3 px-4">
            <div class="font-semibold">${item.jenisSurat}</div>
            <div class="text-slate-500 italic text-[11px]">${item.keperluan}</div>
          </td>
          <td class="py-3 px-4">
            <span class="px-2.5 py-0.5 rounded-full font-semibold text-[11px] ${badgeStatus}">${item.status}</span>
          </td>
          <td class="py-3 px-4">${item.petugas}</td>
          <td class="py-3 px-4 text-center space-x-1 whitespace-nowrap">
            <button onclick="cetakResi(${indexAsli})" class="px-2 py-1 border border-slate-300 rounded hover:bg-slate-100">Resi</button>
            <button onclick="editData(${indexAsli})" class="px-2 py-1 border border-slate-300 rounded hover:bg-slate-100">Ubah</button>
            <button onclick="hapusData(${indexAsli})" class="px-2 py-1 border border-red-200 text-red-600 rounded hover:bg-red-50">Hapus</button>
          </td>
        </tr>
      `;
    })
    .join("");
}

function resetFilter() {
  document.getElementById("inputCari").value = "";
  document.getElementById("filterJenis").value = "";
  document.getElementById("filterStatus").value = "";
  document.getElementById("filterDari").value = "";
  document.getElementById("filterSampai").value = "";
  tampilTabel();
}

function editData(index) {
  const item = dataArsip[index];
  const elUsia = getElUsia();

  document.getElementById("editIndex").value = index;
  document.getElementById("noSurat").value = item.noSurat || "";
  document.getElementById("tanggal").value = item.tanggal || "";
  document.getElementById("waktu").value = item.waktu || "";
  document.getElementById("nama").value = item.nama || "";
  document.getElementById("nik").value = item.nik || "";
  document.getElementById("noKk").value = item.noKk || "";
  document.getElementById("tempatLahir").value = item.tempatLahir || "";
  document.getElementById("tanggalLahir").value = item.tanggalLahir || "";
  document.getElementById("tanggalMeninggal").value = item.tanggalMeninggal || "";
  if (elUsia) elUsia.value = item.usia || "";
  document.getElementById("jenisKelamin").value = item.jenisKelamin || "";
  document.getElementById("agama").value = item.agama || "";
  document.getElementById("pendidikan").value = item.pendidikan || "";
  document.getElementById("pekerjaan").value = item.pekerjaan || "";
  document.getElementById("statusPerkawinan").value = item.statusPerkawinan || "";
  document.getElementById("statusKeluarga").value = item.statusKeluarga || "";
  document.getElementById("kewarganegaraan").value = item.kewarganegaraan || "WNI";
  document.getElementById("namaAyah").value = item.namaAyah || "";
  document.getElementById("namaIbu").value = item.namaIbu || "";
  document.getElementById("noHp").value = item.noHp || "";
  document.getElementById("kampung").value = item.kampung || "";
  document.getElementById("rw").value = item.rw || "";
  document.getElementById("rt").value = item.rt || "";
  document.getElementById("jenisSurat").value = item.jenisSurat || "";
  document.getElementById("petugas").value = item.petugas || "";
  document.getElementById("status").value = item.status || "Diproses";
  document.getElementById("keperluan").value = item.keperluan || "";

  document.getElementById("tombolSimpan").textContent = "💾 Perbarui Data Arsip";
  bukaTab("tab-input");
}

function hapusData(index) {
  if (confirm("Yakin ingin menghapus berkas arsip ini dari database?")) {
    const idTarget = dataArsip[index].idFirebase;
    db.ref("arsip_surat/" + idTarget).remove();
  }
}

// --- CETAK RESI, STATISTIK, EKSPOR & BACKUP ---
function cetakResi(index) {
  const item = dataArsip[index];
  const ttl = [item.tempatLahir, item.tanggalLahir].filter(Boolean).join(", ") || "-";

  let barisTambahan = "";
  if (item.noKk) barisTambahan += `<p><b>No. KK:</b> ${item.noKk}</p>`;
  if (item.tempatLahir || item.tanggalLahir) barisTambahan += `<p><b>Tempat, Tgl Lahir:</b> ${ttl}</p>`;
  if (item.tanggalMeninggal) barisTambahan += `<p><b>Tanggal Meninggal:</b> ${item.tanggalMeninggal}</p>`;
  if (item.usia) barisTambahan += `<p><b>Usia:</b> ${item.usia} tahun</p>`;
  if (item.jenisKelamin) barisTambahan += `<p><b>Jenis Kelamin:</b> ${item.jenisKelamin}</p>`;
  if (item.agama) barisTambahan += `<p><b>Agama:</b> ${item.agama}</p>`;
  if (item.pendidikan) barisTambahan += `<p><b>Pendidikan:</b> ${item.pendidikan}</p>`;
  if (item.pekerjaan) barisTambahan += `<p><b>Pekerjaan:</b> ${item.pekerjaan}</p>`;
  if (item.statusPerkawinan) barisTambahan += `<p><b>Status Perkawinan:</b> ${item.statusPerkawinan}</p>`;
  if (item.statusKeluarga) barisTambahan += `<p><b>Status Hub. Keluarga:</b> ${item.statusKeluarga}</p>`;
  if (item.kewarganegaraan) barisTambahan += `<p><b>Kewarganegaraan:</b> ${item.kewarganegaraan}</p>`;
  if (item.namaAyah) barisTambahan += `<p><b>Nama Ayah:</b> ${item.namaAyah}</p>`;
  if (item.namaIbu) barisTambahan += `<p><b>Nama Ibu:</b> ${item.namaIbu}</p>`;

  const wadahCetak = document.getElementById("isiCetak") || document.getElementById("isiResi");
  if (!wadahCetak) return;

  wadahCetak.innerHTML = `
    <div class="text-center border-b border-slate-300 pb-3 mb-3">
      <h3 class="font-bold text-sm uppercase">Pemerintah Kabupaten Garut</h3>
      <h4 class="font-bold text-xs uppercase">Desa Sukarame - Kecamatan Leles</h4>
      <p class="text-[11px] text-slate-500">Bukti Tanda Terima Pelayanan Surat (SIBUKARAME)</p>
    </div>
    <div class="space-y-1 text-xs">
      <p><b>No. Registrasi:</b> ${item.noSurat || "-"}</p>
      <p><b>Tanggal Masuk:</b> ${item.tanggal} (${item.waktu || "-"})</p>
      <p><b>Nama Pemohon:</b> ${item.nama}</p>
      <p><b>NIK:</b> ${item.nik || "-"}</p>
      ${barisTambahan}
      <p><b>Alamat:</b> ${item.kampung}, ${item.rw} / ${item.rt}, Desa Sukarame</p>
      <p><b>Jenis Surat:</b> ${item.jenisSurat}</p>
      <p><b>Keperluan:</b> ${item.keperluan}</p>
      <p><b>Status:</b> ${item.status}</p>
    </div>
    <div class="grid grid-cols-2 gap-4 text-center text-xs pt-6 mt-4 border-t border-dashed border-slate-300">
      <div>
        <p class="mb-10">Pemohon,</p>
        <p class="font-semibold">( ${item.nama} )</p>
      </div>
      <div>
        <p class="mb-10">Petugas Pelayanan,</p>
        <p class="font-semibold">( ${item.petugas} )</p>
      </div>
    </div>
  `;

  document.getElementById("modalCetak").classList.remove("hidden");
}

function tutupModalCetak() {
  document.getElementById("modalCetak").classList.add("hidden");
}

function tutupModal() {
  tutupModalCetak();
}

function hitungStatistik() {
  const hariIni = new Date().toISOString().split("T")[0];
  document.getElementById("statTotal").textContent = dataArsip.length;
  document.getElementById("statHariIni").textContent = dataArsip.filter((d) => d.tanggal === hariIni).length;
  document.getElementById("statSelesai").textContent = dataArsip.filter((d) => d.status === "Selesai").length;
  document.getElementById("statProses").textContent = dataArsip.filter((d) => d.status === "Diproses").length;
}

function eksporExcel() {
  if (dataArsip.length === 0) {
    alert("Belum ada data untuk diekspor.");
    return;
  }

  let barisTabel = dataArsip
    .map((d, index) => {
      const ttl = [d.tempatLahir, d.tanggalLahir].filter(Boolean).join(", ") || "-";
      const alamat = `${d.kampung || "-"}, ${d.rw || "-"} / ${d.rt || "-"}`;
      return `
        <tr>
          <td style="text-align:center;">${index + 1}</td>
          <td style="mso-number-format:'\\@'; font-weight:bold;">${d.noSurat || "-"}</td>
          <td style="text-align:center;">${d.tanggal || "-"}</td>
          <td style="text-align:center;">${d.waktu || "-"}</td>
          <td style="text-transform:uppercase;">${d.nama || "-"}</td>
          <td style="mso-number-format:'\\@';">${d.nik || "-"}</td>
          <td style="mso-number-format:'\\@';">${d.noKk || "-"}</td>
          <td>${ttl}</td>
          <td style="text-align:center;">${d.tanggalMeninggal || "-"}</td>
          <td style="text-align:center;">${d.usia || "-"}</td>
          <td style="text-align:center;">${d.jenisKelamin || "-"}</td>
          <td style="text-align:center;">${d.agama || "-"}</td>
          <td>${d.pendidikan || "-"}</td>
          <td>${d.pekerjaan || "-"}</td>
          <td>${d.statusPerkawinan || "-"}</td>
          <td>${d.statusKeluarga || "-"}</td>
          <td style="text-align:center;">${d.kewarganegaraan || "WNI"}</td>
          <td>${d.namaAyah || "-"}</td>
          <td>${d.namaIbu || "-"}</td>
          <td style="mso-number-format:'\\@';">${d.noHp || "-"}</td>
          <td>${alamat}</td>
          <td>${d.jenisSurat || "-"}</td>
          <td>${d.keperluan || "-"}</td>
          <td>${d.petugas || "-"}</td>
          <td style="text-align:center; font-weight:bold;">${d.status || "-"}</td>
        </tr>
      `;
    })
    .join("");

  const htmlExcel = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Arial, sans-serif; font-size: 11pt; }
        table { border-collapse: collapse; width: 100%; }
        th, td { border: 1px solid #334155; padding: 6px 8px; vertical-align: middle; }
        th { background-color: #065f46; color: #ffffff; font-weight: bold; text-align: center; }
        .kop { border: none; text-align: center; font-weight: bold; font-size: 13pt; }
        .subkop { border: none; text-align: center; font-size: 10pt; color: #334155; padding-bottom: 10px; }
      </style>
    </head>
    <body>
      <table>
        <tr><td colspan="25" class="kop">PEMERINTAH KABUPATEN GARUT · KECAMATAN LELES</td></tr>
        <tr><td colspan="25" class="kop">BUKU ARSIP DIGITAL PELAYANAN SURAT DESA SUKARAME (SIBUKARAME)</td></tr>
        <tr><td colspan="25" class="subkop">Dicetak pada: ${new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</td></tr>
        <thead>
          <tr>
            <th>No</th>
            <th>No. Registrasi / Agenda</th>
            <th>Tanggal</th>
            <th>Waktu</th>
            <th>Nama Lengkap Pemohon</th>
            <th>NIK</th>
            <th>Nomor KK</th>
            <th>Tempat, Tanggal Lahir</th>
            <th>Tanggal Kematian</th>
            <th>Usia</th>
            <th>Jenis Kelamin</th>
            <th>Agama</th>
            <th>Pendidikan</th>
            <th>Pekerjaan</th>
            <th>Status Perkawinan</th>
            <th>Status Hub. Keluarga</th>
            <th>Kewarganegaraan</th>
            <th>Nama Ayah</th>
            <th>Nama Ibu</th>
            <th>No. HP / WA</th>
            <th>Alamat (Kampung, RW/RT)</th>
            <th>Jenis Surat</th>
            <th>Keperluan</th>
            <th>Petugas</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${barisTabel}
        </tbody>
      </table>
    </body>
    </html>
  `;

  const blob = new Blob(["\uFEFF" + htmlExcel], { type: "application/vnd.ms-excel;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `Arsip_Surat_Desa_Sukarame_${new Date().toISOString().split("T")[0]}.xls`;
  link.click();
}

function backupData() {
  const blob = new Blob([JSON.stringify(dataArsip, null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `Backup_SIBUKARAME_${new Date().toISOString().split("T")[0]}.json`;
  link.click();
}

function restoreData(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const dataImport = JSON.parse(e.target.result);
      if (!Array.isArray(dataImport)) {
        alert("Format file cadangan tidak sesuai.");
        return;
      }
      if (confirm(`Pulihkan ${dataImport.length} data arsip ke database?`)) {
        const objekBaru = {};
        dataImport.forEach((item) => {
          const { idFirebase, ...isi } = item;
          const key = idFirebase || db.ref("arsip_surat").push().key;
          objekBaru[key] = isi;
        });
        db.ref("arsip_surat").set(objekBaru).then(() => {
          alert("Data arsip berhasil dipulihkan!");
        });
      }
    } catch (err) {
      alert("Gagal membaca file cadangan.");
    }
    event.target.value = "";
  };
  reader.readAsText(file);
}
