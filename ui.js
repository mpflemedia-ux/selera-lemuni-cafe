/* Shared icons, i18n, and small UI helpers for Selera Lemuni Cafe */
const I18N = {
  ms: {
    tagline: "Makanan Berpantang",
    heroDesc: "Pilih tarikh, pilih set, kemudian hantar tempahan melalui WhatsApp.",
    dateLabel: "Tarikh hantar",
    pickup: "Ambil",
    delivery: "Hantar",
    pickupFull: "Ambil sendiri",
    deliveryFull: "Hantar (Lalamove)",
    estimate: "Anggaran",
    items: "item",
    pickDateFirst: "Pilih tarikh dahulu. Order sehari awal. TUTUP Sabtu & Ahad. Caj hantar mengikut jarak.",
    all: "Semua",
    setDaily: "Nasi & Bubur",
    grill: "Grill",
    laukSahaja: "Lauk Sahaja",
    frozenCat: "Ketupat Palas Frozen",
    bayiCat: "Makanan Bayi (6 bulan - 10 bulan)",
    optPrep: "Penyediaan",
    addonBaseFrozen: "Frozen",
    addonBaseNone: "Biasa",
    tambahan: "Tambahan",
    package: "Pakej",
    search: "Cari menu…",
    continue: "Teruskan",
    confirmTitle: "Pengesahan pesanan",
    confirmHead: "Semak & hantar",
    summary: "Ringkasan",
    custInfo: "Maklumat pelanggan",
    name: "Nama",
    phone: "No. telefon",
    address: "Alamat penghantaran",
    addrPlaceholder: "Sila tekan butang Guna lokasi saya, selepas pin alamat terpapar di peta, sila betulkan alamat mengikut alamat sebenar, No Unit, Jalan @ Lorong, Taman @ Kampung, poskod dan negeri",
    useMyLoc: "Guna lokasi saya",
    quickLocDeliverTo: "Hantar ke {name}",
    roomLabel: "No. bilik",
    roomPlaceholder: "cth: 12",
    roomShort: "Bilik",
    mapHint: "Taip alamat atau pin lokasi rumah pada peta.",
    pinRequired: "Sila pin lokasi rumah pada peta.",
    food: "Makanan",
    total: "Jumlah",
    slot: "Waktu",
    slotNote: "Nota: Waktu penghantaran adalah di antara pukul 10.00 pagi sehingga pukul 1.00 petang",
    payTo: "Sila buat pembayaran ke",
    payHint: "Selepas membuat pembayaran, sila muat naik slip / resit di bawah.",
    sendWa: "Hantar ke WhatsApp",
    sendingOrder: "Sedang hantar…",
    backMenu: "Kembali ke menu",
    orderSent: "Order {n} dihantar.",
    trackOrder: "Jejak order",
    resendWa: "Hantar semula WhatsApp",
    lastOrder: "Order terakhir",
    dismissBanner: "Tutup",
    add: "Tambah",
    options: "Pilihan",
    note: "Nota (pilihan)",
    noteShort: "Nota",
    pkgHint: "Pilih beberapa tarikh (bukan Sabtu/Ahad; order sehari awal). Setiap hari: 2 lauk.",
    pkgDay: "hari pakej",
    emptyCart: "Troli kosong.",
    owner: "Pemilik",
    goodMorning: "Selamat pagi",
    goodNoon: "Selamat tengahari",
    goodEvening: "Selamat petang",
    goodNight: "Selamat malam",
    dash: "Papan Pemuka",
    orders: "Tempahan",
    calendar: "Kalendar",
    newOrder: "Tempahan baru",
    customers: "Pelanggan",
    menuPrices: "Menu & Harga",
    receipts: "Resit",
    settings: "Tetapan",
    viewCustomerMenu: "Lihat menu customer",
    logout: "Log keluar",
    logoutConfirm: "Log keluar dari akaun owner?",
    todayOrders: "Tempahan hari ini",
    unpaidBalance: "Baki belum dikutip",
    monthIn: "Duit masuk bulan ini",
    overdue: "Lewat",
    today: "Hari ini",
    tomorrow: "Esok",
    later: "Akan datang",
    completedPast: "Selesai (7 Hari Lepas)",
    grpOverdue: "Lewat — Tandakan Siap Atau Selesai",
    grpToday: "Hari Ini",
    grpTomorrow: "Esok",
    grpLater: "Akan Datang",
    grpCompleted: "Selesai (7 Hari Lepas)",
    foodSubtotal: "Subtotal makanan",
    menuAndPrice: "Menu dan Harga",
    clearFilter: "Buang penapis",
    removePhoto: "Buang gambar",
    removePhotoQ: "Buang gambar menu ini?",
    photoWillRemove: "Gambar akan dibuang bila simpan",
    unpaid: "Belum Bayar",
    needPaidBeforeShip: "Bayaran belum disahkan. Tidak boleh tandakan Dalam Perjalanan atau Selesai.",
    paid: "Bayaran Disahkan",
    balanceDue: "Jumlah perlu dibayar",
    acceptPay: "Terima bayaran",
    stage: "Tukar peringkat",
    thisWeek: "minggu ini",
    customersUnpaid: "pelanggan belum bayar",
    addMenu: "Menu baru",
    inCatalog: "Dalam katalog",
    hidden: "Tidak aktif",
    receiptIntro: "Setiap tempahan yang disahkan dapat resit bernombor. Tekan resit untuk lihat, muat turun atau hantar.",
    receiptThanks: "THANK YOU FOR YOUR LOVE AND SUPPORT!",
    receiptSignoff: "~Kak Nur",
    receiptPaid: "Dibayar",
    receiptUnpaid: "Belum bayar",
    receiptStatus: "Status",
    receiptSubtotal: "Subtotal",
    receiptTotal: "Jumlah",
    bankTransfer: "Pindahan bank",
    duitnow: "QR DuitNow",
    save: "Simpan",
    delete: "Padam",
    cancel: "Batal",
    track: "Jejak pesanan",
    downloadQr: "Muat turun QR",
    paySection: "Bayaran",
    proofTitle: "Bukti bayaran",
    proofHint: "Muat naik slip / resit (JPG, PNG, HEIC atau PDF, maks 5MB untuk PDF). Imej akan dimampatkan.",
    proofAdd: "Muat naik slip / resit",
    proofNoneOwner: "Tiada bukti dimuat naik lagi.",
    proofRemove: "Buang",
    proofView: "Lihat",
    proofDownload: "Muat turun",
    proofPending: "Menunggu pengesahan",
    proofAccepted: "Diterima",
    proofRejected: "Ditolak",
    proofRejectReason: "Sebab",
    proofNew: "Bukti Baru",
    proofConfirm: "Sahkan bayaran",
    proofReject: "Tolak",
    proofRejectTitle: "Tolak bukti bayaran",
    proofRejectHint: "Nyatakan sebab. Pelanggan boleh dimaklumkan melalui WhatsApp.",
    proofPdfTooBig: "PDF melebihi 5MB. Sila pilih fail yang lebih kecil.",
    proofType: "Sila pilih imej (JPG, PNG, HEIC) atau PDF.",
    proofHeicFail: "Format imej tidak disokong pada peranti ini. Sila tukar ke JPG, PNG atau PDF.",
    proofTooBig: "Imej masih terlalu besar selepas dimampatkan. Sila cuba gambar lain.",
    proofStorageFail: "Storan penuh atau gagal simpan bukti. Cuba imej lebih kecil.",
    proofSubmitted: "Bukti Dihantar",
    itemsOne: "item",
    itemsMany: "item",
    perDay: "hari",
    pickDate: "Pilih tarikh",
    pickDates: "Pilih tarikh",
    daysSelected: "{n} hari dipilih",
    pkgSelected: "{n} hari pakej dipilih.",
    noItems: "Tiada menu.",
    calcFeePin: "Pin lokasi untuk kira",
    deliveryFee: "Caj hantar",
    pinMapAria: "Peta lokasi hantar",
    closeAria: "Tutup",
    langAria: "Bahasa",
    backToast: "Tekan back sekali lagi untuk keluar",
    errInvalidItem: "Item tidak sah. Pilih item dari menu.",
    errItemUnavailable: "Item ini tidak tersedia lagi.",
    errLocationRequired: "Lokasi hantar diperlukan.",
    errDateUnavailable: "Tarikh ini tidak tersedia. Pilih tarikh lain.",
    errSlotUnavailable: "Tarikh ini tidak tersedia, pilih tarikh lain.",
    errCartEmpty: "Sila pilih sekurang-kurangnya satu item.",
    errNameInvalid: "Sila isi nama (2–80 huruf).",
    errPhoneInvalid: "Nombor telefon tidak sah.",
    errQty: "Kuantiti tidak sah.",
    errPrice: "Harga tidak sah (0–9,999.99).",
    errItemName: "Sila isi nama item.",
    errTooMany: "Terlalu banyak pesanan dari nombor ini. Cuba lagi nanti.",
    errBusy: "Kafe sedang sibuk. Cuba lagi sebentar nanti.",
    errTooFar: "Jarak hantar terlalu jauh.",
    errSession: "Sesi tamat. Sila log masuk semula.",
    errNotAllowed: "Tiada kebenaran untuk tindakan ini.",
    errNetwork: "Tiada sambungan internet. Cuba lagi.",
    errGeneric: "Tindakan gagal.",
    settingsSyncFail: "Disimpan pada telefon tetapi gagal dihantar ke pelayan.",
    manualItems: "Item pesanan",
    manualNote: "Nota (pilihan)",
    manualNeedItem: "Sila pilih sekurang-kurangnya satu item.",
    manualCafeLoc: "Lokasi tidak ditetapkan. Guna lokasi kafe; laraskan caj hantar jika perlu.",
    manualNoItems: "Tiada item menu dengan kod. Tambah item di Menu & Harga.",
    menuNeedLogin: "Log masuk owner (emel & kata laluan) untuk tambah atau padam menu.",
    menuSaveFail: "Menu tidak disimpan ke pelayan.",
    trackDate: "Tarikh hantar",
    trackSlot: "Waktu hantar",
    hoursNote: "BUKA Isnin–Jumaat, 9.00 pagi–1.00 petang. TUTUP Sabtu & Ahad.",
    lastOrderNote: "NOTA: order sehari awal untuk mengelakkan sebarang kesulitan.",
    hoursHeading: "Waktu Operasi",
    deliveryNote: "Caj hantar mengikut jarak: bawah 5 km RM7, +RM0.50 setiap km seterusnya.",
    optNb: "Nasi / Bubur",
    optVeg: "Sayur",
    includedFruit: "Buah Oren",
    optCook: "Cara masak",
    errName: "Sila masukkan nama.",
    errNamePhone: "Nama dan telefon wajib.",
    errPhone: "Sila masukkan no. telefon yang sah.",
    errAddress: "Sila masukkan alamat penghantaran.",
    errPin: "Sila pin lokasi rumah pada peta.",
    errSlot: "Tarikh ini tidak tersedia, pilih tarikh lain.",
    errCart: "Troli masih kosong.",
    errDates: "Sila pilih sekurang-kurangnya satu tarikh.",
    submitFail: "Gagal hantar pesanan",
    st_awaiting_quote: "Menunggu Sebut Harga",
    st_cancelled: "Dibatalkan",
    st_awaiting_payment: "Menunggu Bayaran",
    st_proof_submitted: "Menunggu Pengesahan",
    st_payment_confirmed: "Bayaran Disahkan",
    st_in_calendar: "Dalam Kalendar",
    st_cooking: "Sedang Dimasak",
    st_ready: "Siap",
    st_rider_booked: "Rider Ditempah",
    st_rider_collect: "Rider Ambil",
    st_on_the_way: "Dalam Perjalanan",
    st_done: "Selesai",
    secOrders: "Tempahan",
    secCustomers: "Pelanggan",
    secMenuReceipts: "Menu & Resit",
    dashTodayTomorrow: "{today} tempahan hari ini. {tomorrow} esok.",
    dashOverdueOne: "{n} tempahan dah lepas tarikh tapi belum selesai.",
    dashOverdueMany: "{n} tempahan dah lepas tarikh tapi belum selesai.",
    dashNewProofOne: "{n} ada bukti baru menunggu pengesahan.",
    dashNewProofMany: "{n} ada bukti baru menunggu pengesahan.",
    dashUpcomingSub: "{upcoming} akan datang · {tomorrow} esok",
    customersUnpaidOne: "{n} pelanggan belum bayar",
    customersUnpaidMany: "{n} pelanggan belum bayar",
    periodToday: "Hari ini",
    periodWeek: "Minggu ini",
    periodMonth: "Bulan ini",
    periodLastMonth: "Bulan lepas",
    periodCustom: "Pilih tarikh",
    periodFrom: "Dari",
    periodTo: "Hingga",
    moneyInToday: "Duit masuk hari ini",
    moneyInWeek: "Duit masuk minggu ini",
    moneyInMonth: "Duit masuk bulan ini",
    moneyInLastMonth: "Duit masuk bulan lepas",
    moneyInRange: "Duit masuk {from}–{to}",
    moneyInSales: "Jualan {n}",
    moneyInRiderSub: "Caj rider {fee} · Diterima {total}",
    ordersInToday: "Tempahan hari ini",
    ordersInWeek: "Tempahan minggu ini",
    ordersInMonth: "Tempahan bulan ini",
    ordersInLastMonth: "Tempahan bulan lepas",
    ordersInRange: "Tempahan {from}–{to}",
    unpaidInToday: "Baki belum dikutip hari ini",
    unpaidInWeek: "Baki belum dikutip minggu ini",
    unpaidInMonth: "Baki belum dikutip bulan ini",
    unpaidInLastMonth: "Baki belum dikutip bulan lepas",
    unpaidInRange: "Baki belum dikutip {from}–{to}",
    calendarInToday: "Kalendar hari ini",
    calendarInWeek: "Kalendar minggu ini",
    calendarInMonth: "Kalendar bulan ini",
    calendarInLastMonth: "Kalendar bulan lepas",
    calendarInRange: "Kalendar {from}–{to}",
    payMethodAll: "Semua",
    payDuitNowTransfer: "DuitNow / Transfer",
    payCash: "Tunai",
    payMethodLabel: "Cara bayar",
    payListTitle: "Bayaran",
    payListTotal: "Jumlah",
    paySortNewest: "Terbaru",
    paySortOldest: "Terlama",
    paySortHigh: "Jumlah tertinggi",
    paySortLow: "Jumlah terendah",
    payEmpty: "Tiada bayaran untuk tempoh ini.",
    payApplyRange: "Guna tarikh",
    dashOrdersSub: "{n} tempahan dalam tempoh ini",
    dashCalSub: "{open} belum selesai · {done} selesai",
    ordersMarkReady: "tandakan siap atau selesai",
    noOrders: "Tiada tempahan.",
    noOrdersOnDate: "Tiada tempahan pada tarikh ini.",
    noReceipts: "Tiada resit lagi.",
    noCustomers: "Belum ada pelanggan tersimpan.",
    noName: "Tanpa nama",
    daysSuffix: "{n} hari",
    balanceShort: "baki {amt}",
    closedDay: "TUTUP",
    orderNoun: "Pesanan",
    orderType: "Jenis",
    howSent: "Cara",
    feeByDistance: "Caj hantar (RM, mengikut jarak)",
    noteItems: "Nota / item",
    orderManual: "Pesanan manual",
    date: "Tarikh",
    saveFee: "Simpan caj hantar",
    feeRm: "Caj hantar (RM)",
    generateReceipt: "Jana resit",
    printDo: "Print DO",
    printSmall: "Cetak resit kecil",
    printAllDo: "Cetak semua DO",
    printAllSmall: "Cetak semua resit kecil",
    printNow: "Cetak",
    printNothing: "Tiada order untuk dicetak pada tarikh ini.",
    deliveryOrderTitle: "DELIVERY ORDER",
    doNoLabel: "No. DO:",
    doDeliverDate: "Tarikh hantar",
    doRecipient: "Penerima",
    doItems: "Item",
    shareDoLead: "DO",
    deleteOrderQ: "Padam pesanan?",
    deleteOrderMsg: "{name} akan dipadam.",
    deleteMenuQ: "Padam item menu?",
    deleteMenuMsg: "{name} akan dibuang.",
    deleteCustomerQ: "Padam pelanggan?",
    deleteQ: "Padam?",
    importBackupQ: "Import sandaran?",
    importBackupMsg: "Data sedia ada akan diganti.",
    importOk: "Import berjaya.",
    invalidFile: "Fail tidak sah.",
    importBtn: "Import",
    saved: "Disimpan.",
    savedPrices: "Harga & caj hantar disimpan.",
    savedDates: "Tarikh tutup disimpan.",
    savedOptions: "Pilihan disimpan.",
    enterCafeAddr: "Sila isi alamat kafe.",
    addrNotFound: "Alamat tidak dijumpai. Isi lat/lng sendiri.",
    coordsFilled: "Koordinat diisi: {coords}",
    geocodeFail: "Gagal cari koordinat.",
    lookupCoords: "Cari koordinat dari alamat",
    exportJson: "Eksport JSON",
    importJson: "Import JSON",
    backupHint: "Data kekal pada telefon ini sahaja (localStorage).",
    menuHint: "Tekan item untuk edit. Harga & menu boleh diubah tanpa sunting kod.",
    newItemName: "Item baru",
    activate: "Aktifkan",
    deactivate: "Nyahaktif",
    priceRm: "Harga (RM)",
    category: "Kategori",
    description: "Penerangan",
    photo: "Foto",
    optNbChoice: "Pilihan nasi/bubur",
    optCookChoice: "Pilihan cara masak",
    optVegChoice: "Pilihan sayur",
    optNoteField: "Ruang nota pelanggan",
    downloadPng: "Muat turun PNG",
    printPdf: "Cetak / PDF",
    shareWa: "Kongsi di WhatsApp",
    back: "Kembali",
    orderNotFound: "Pesanan tidak dijumpai.",
    shareReceiptLead: "Resit",
    email: "Emel",
    password: "Katalaluan",
    login: "Log masuk",
    ownerLoginTitle: "Log masuk pemilik",
    ownerLoginHint: "Log masuk dengan emel kafe ({email}). Katalaluan tidak disimpan dalam app.",
    bootLoading: "Sedang Dimuatkan…",
    offlineCached: "Tiada sambungan — papar data tersimpan.",
    authNetOffline: "Tiada sambungan internet. Sambung ke internet dan cuba lagi.",
    authRetry: "Cuba lagi",
    sessionResumed: "Sesi disambung semula, sila cuba sekali lagi.",
    errPermission: "Tiada kebenaran untuk tindakan ini.",
    loginFail: "Log masuk gagal. Semak emel/katalaluan, atau sahkan emel jika belum.",
    rejectAndWa: "Tolak & WhatsApp",
    secPrices: "Harga",
    secClosedDates: "Tarikh tutup",
    secPayment: "Bayaran",
    secCookOptions: "Pilihan masakan",
    secBackup: "Sandaran",
    fldCafeName: "Nama kafe",
    fldTitle: "Tajuk",
    fldTagline: "Tagline",
    fldLocation: "Lokasi",
    fldContact: "Nama kenalan",
    fldWaDisplay: "WhatsApp (paparan)",
    fldWaNumber: "WhatsApp (wa.me, 60…)",
    fldHours: "Waktu operasi",
    fldOrderNote: "Nota order",
    fldDeliveryNote: "Nota penghantaran",
    fldDeliveryBy: "Penghantaran",
    fldPkgPrice: "Harga pakej / hari (RM)",
    fldCafeAddr: "Alamat kafe (titik mula caj hantar)",
    fldCafeLat: "Latitud kafe",
    fldCafeLng: "Longitud kafe",
    fldFeeBase: "Caj asas (RM)",
    fldFeeBaseKm: "Jarak asas (km)",
    fldFeePerKm: "Caj setiap km tambahan (RM)",
    fldFeeMaxKm: "Amaran / had jarak (km, 0 = tiada had)",
    feeHint: "Bawah jarak asas = caj asas. Kemudian +caj setiap km (dibundarkan ke atas). Pelanggan mesti pin lokasi. Had 0 tidak menyekat pesanan, hanya amaran jika diisi.",
    fldBlockedDates: "Tarikh tutup tambahan (YYYY-MM-DD, pisahkan dengan koma atau baris baru)",
    fldMaxAdvance: "Tempoh tempahan maksimum (hari dari hari ini)",
    fldCutoffHour: "Waktu tutup order (hari sebelumnya)",
    datesHint: "TUTUP Sabtu & Ahad, dan order sehari awal. Selepas waktu tutup order, esok juga ditutup. Tarikh dalam senarai ini akan dikelabukan pada kalendar pelanggan.",
    fldBank: "Bank",
    fldAccountNo: "No. akaun",
    fldAccountName: "Nama akaun",
    fldRegNo: "No. pendaftaran",
    fldLogo: "Logo",
    fldQrCard: "Gambar kad QR DuitNow",
    qrHint: "Paparan QR pada skrin bayaran. Boleh ganti bila-bila masa.",
    fldQrOnly: "Gambar QR sahaja (untuk muat turun)",
    fldBankCard: "Gambar kad akaun bank",
    bankHint: "Paparan no. akaun Maybank. Boleh ganti bila-bila masa.",
    fldNb: "Nasi / Bubur (koma)",
    fldSayur: "Sayur",
    fldCookAyam: "Cara masak ayam",
    fldCookIkan: "Cara masak ikan",
    fldCookBawal: "Cara masak bawal",
    fldCookSalmon: "Cara masak salmon",
    fldProtein: "Protein",
    protPick: "— Pilih protein —",
    protAyam: "Ayam",
    protIkan: "Ikan",
    protOther: "Lain-lain",
    protRequired: "Pilih protein dulu.",
    fldCookGroup: "Cara masak",
    cgAuto: "Ikut protein",
    cgAyam: "Ayam",
    cgIkan: "Ikan",
    cgBawal: "Bawal",
    cgSalmon: "Salmon",
    fldAddons: "Penyediaan (tambahan berbayar)",
    addonNameBm: "Nama (BM)",
    addonNameEn: "Nama (EN)",
    addonPrice: "Harga tambahan (RM)",
    addAddon: "Tambah pilihan",
    removeAddon: "Buang pilihan",
    menuUp: "Naik",
    menuDown: "Turun",
    receiptTitle: "Resit",
    billedTo: "Kepada",
    receiptNoLabel: "NO RESIT:",
    dayDate: "Hari / Tarikh",
    colMenu: "Menu",
    colQty: "Ktt",
    colUnit: "Unit",
    colTotal: "Jumlah",
    roadDistance: "Jarak jalan",
    estimateDistance: "Anggaran jarak",
    now: "Sekarang",
    loadingOrder: "Membaca pesanan…",
    enterTrackCode: "Sila buka link jejak yang dihantar oleh kafe, atau masukkan kod pesanan.",
    trackCode: "Kod pesanan",
    trackCodePh: "kod jejak",
    orderLabel: "Pesanan {no}",
    titleOwner: "Pemilik — Selera Lemuni Cafe",
    titleTrack: "Jejak pesanan — Selera Lemuni Cafe",
    packFileRk: "Resit kecil {date} ({n} order)",
    packFileDo: "DO {date} ({n} order)",
    titleMenu: "Selera Lemuni Cafe",
    calPrev: "Bulan sebelumnya",
    calNext: "Bulan seterusnya",
    calTapDates: "Ketuk tarikh untuk pilih",
    calDaysSelected: "{n} hari dipilih",
    done: "Selesai",
    close: "Tutup",
    calcFee: "Mengira caj hantar…",
    calcFail: "Tidak dapat kira jarak.",
    feeQuote: "Caj hantar ({km}): {fee}",
    farWarn: "Nampak jauh (lebih {max} km).",
    locUnavailable: "Lokasi peranti tidak tersedia.",
    gettingLoc: "Mencari lokasi anda…",
    locFail: "Tidak dapat baca lokasi. Taip alamat atau pin pada peta.",
    cafeShort: "Kafe",
    mapLoadFail: "Peta tidak dapat dimuat. Anda masih boleh taip dan cari alamat.",
    idbFail: "IndexedDB tidak dapat dibuka",
    compressFail: "Gagal mampatkan imej",
    noFile: "Tiada fail",
    proofFile: "bukti",
    loginEmail: "Log masuk dengan emel kafe",
    fixedFeeLine: "Caj penghantaran: {fee} (kadar tetap {name})",
    fixedFeeHint: "Kadar tetap {name}",
    notifyRider: "Maklumkan Rider Dalam Perjalanan",
    titleRider: "Penghantaran — Selera Lemuni Cafe",
    rdPill: "Rider",
    rdLoading: "Membaca penghantaran…",
    rdOrder: "Pesanan",
    rdStPending: "Belum mula",
    rdStOtw: "Dalam perjalanan",
    rdStDone: "Selesai",
    rdCustomer: "Customer",
    rdCall: "Call",
    rdWaOtw: "Dalam perjalanan",
    rdWaArrived: "Saya dah sampai",
    rdAddress: "Alamat",
    rdNota: "Nota lokasi",
    rdTapCopy: "Tekan untuk salin",
    rdCopied: "Disalin",
    rdMaps: "Google Maps",
    rdWaze: "Waze",
    rdNoCoords: "Tiada pin lokasi — peta guna alamat.",
    rdItems: "Barang",
    rdPackage: "Pakej harian",
    rdStartHint: "Tekan bila bertolak. Kafe akan dimaklumkan.",
    rdStartBtn: "Mula hantar (dalam perjalanan)",
    rdStarted: "Status: dalam perjalanan. Kafe dah dimaklumkan.",
    rdPodTitle: "Bukti hantar (POD)",
    rdPodHint: "Ambil gambar pesanan di lokasi customer. Lokasi telefon direkod jika dibenarkan.",
    rdPodCamera: "Ambil gambar",
    rdPodGallery: "Pilih dari galeri",
    rdPodChange: "Tukar gambar",
    rdFinish: "Selesai",
    rdFinishNeedPod: "Ambil gambar POD dulu.",
    rdPreparing: "Menyediakan gambar…",
    rdUploading: "Memuat naik… ({n}/3)",
    rdSaving: "Menyimpan…",
    rdRetry: "Cuba lagi",
    rdUploadFail: "Gagal muat naik. Semak internet dan cuba lagi.",
    rdDoneTitle: "Penghantaran selesai",
    rdDoneAt: "Selesai pada {time}",
    rdDonePod: "Bukti hantar dah disimpan. Terima kasih!",
    rdDoneNoPod: "Pesanan dah ditanda selesai oleh kafe.",
    rdReport: "Laporkan masalah",
    rdReportTitle: "Laporkan masalah",
    rdReasonAddress: "Alamat tak jumpa",
    rdReasonNoAnswer: "Customer tak jawab",
    rdReasonOther: "Lain-lain",
    rdReportNote: "Nota (pilihan, wajib untuk Lain-lain)",
    rdReportSend: "Hantar laporan",
    rdReportSent: "Laporan dihantar ke kafe",
    rdReportNeedReason: "Pilih satu sebab.",
    rdReportNeedNote: "Tulis nota untuk Lain-lain.",
    rdErrRate: "Terlalu banyak cubaan. Tunggu sebentar dan cuba lagi.",
    rdErrType: "Format gambar tidak disokong. Guna JPG atau PNG.",
    rdErrSize: "Gambar terlalu besar (maks 3MB).",
    rdErrGeneric: "Tak berjaya. Cuba lagi.",
    rdInvalid: "Link penghantaran ini tidak sah atau sudah diganti. Minta link baru dari kafe.",
    rdExpired: "Link penghantaran ini sudah tamat tempoh.",
    rdCancelled: "Pesanan ini telah dibatalkan. Jangan hantar.",
    rdRate: "Terlalu banyak cubaan. Cuba lagi dalam 10 minit.",
    rdContactCafe: "WhatsApp kafe",
    rdLinkExpires: "Link tamat {time}",
    riderSection: "Rider",
    riderSend: "Hantar ke Rider",
    riderResend: "Hantar semula",
    riderRegen: "Jana semula link",
    riderRegenConfirm: "Link lama tak boleh diguna lagi. Jana link baru?",
    riderMaking: "Menjana link…",
    riderReady: "Link siap. Hantar ke rider melalui WhatsApp.",
    riderWaOpen: "WhatsApp ke Rider",
    riderCopyLink: "Salin link",
    riderSent: "Link dihantar",
    riderOtw: "Dalam perjalanan",
    riderPodOk: "POD ✓",
    riderIssueBadge: "Masalah rider",
    riderStateSent: "Link dihantar · tamat {time}",
    riderStateOtw: "Rider dalam perjalanan sejak {time}",
    riderStateDone: "Selesai {time}",
    riderPodAt: "POD diambil {time}",
    riderDist: "{m} m dari lokasi customer",
    riderAcc: "ketepatan ±{m} m",
    riderNoGeo: "Lokasi rider tidak dikongsi",
    riderPodDeleted: "Gambar POD dah dipadam (lebih 3 hari)",
    riderNoPod: "Selesai tanpa POD",
    riderIssues: "Laporan rider",
    riderNeedPaid: "Link rider boleh dijana selepas bayaran disahkan.",
    filterAll: "Semua",
    filterNoPod: "Selesai tanpa POD",
    noPodEmpty: "Tiada pesanan selesai tanpa POD.",
    riderWaMsg: "Salam, ini link penghantaran pesanan {receipt} ({when}) dari {cafe}:\n{url}\n\nBuka link untuk alamat, peta & hubungi customer. Tekan \"Dalam perjalanan\" bila bertolak, dan ambil gambar bukti (POD) bila sampai.\nLink tamat {exp}.",
    rdWaOtwMsg: "Salam {name}, saya rider dari {cafe}. Saya dalam perjalanan menghantar pesanan {receipt}.\nStatus terkini ada dalam link yang kafe hantar.\nTerima kasih.",
    rdWaArrivedMsg: "Salam {name}, saya rider dari {cafe}. Saya dah sampai{nota}.\nBoleh ambil pesanan {receipt}? Terima kasih.",
    grpQuote: "Menunggu Sebut Harga",
    dashQuoteOne: "{n} pesanan menunggu sebut harga.",
    dashQuoteMany: "{n} pesanan menunggu sebut harga.",
    addrNo: "No. Rumah / Unit",
    addrJalan: "Nama Jalan / Lorong",
    addrTaman: "Taman / Kampung",
    addrPoskod: "Poskod",
    addrBandar: "Bandar",
    addrNegeri: "Negeri",
    addrNota: "Nota Lokasi",
    addrNotaPh: "cth: rumah pagar hijau, sebelah surau",
    optionalShort: "(pilihan)",
    errAddrMissing: "Sila isi {field}.",
    errPoskod: "Poskod mesti 5 digit.",
    submitOrder: "Hantar Pesanan",
    thanksPill: "Pesanan dihantar",
    thanksTitle: "Terima kasih!",
    thanksQuoteMsg: "Pesanan anda telah dihantar. Sila tunggu Kak Nur menghantar jumlah penuh termasuk caj penghantaran.",
    thanksPayMsg: "Pesanan anda telah dihantar. Sila buat bayaran melalui link pesanan di bawah.",
    trackLinkLabel: "Link pesanan",
    sendToKakNur: "Hantar ke WhatsApp Kak Nur",
    foodTotalLabel: "Jumlah Makanan",
    feeLaterNote: "Caj penghantaran mengikut kawasan dan akan dimaklumkan oleh Kak Nur.",
    quotePendingTitle: "Sebut harga sedang disediakan",
    quotePendingHint: "Kak Nur akan menghantar jumlah penuh termasuk caj penghantaran melalui WhatsApp.",
    grandTotalDue: "Jumlah perlu dibayar",
    proofSentHint: "Bukti bayaran dah dihantar. Tekan butang di bawah untuk maklumkan Kak Nur.",
    notifyKakNur: "Maklumkan Kak Nur",
    cancelledTitle: "Pesanan dibatalkan",
    cancelReasonLabel: "Sebab",
    receiptSection: "Resit",
    payRefLabel: "No. rujukan bayaran",
    quoteBoxTitle: "Sebut harga",
    quoteFeeHint: "Isi caj penghantaran (0 = percuma). Butang ini simpan caj, tukar status ke Menunggu Bayaran dan buka WhatsApp pelanggan.",
    sendQuote: "Hantar Sebut Harga",
    quoteSent: "Sebut harga disimpan.",
    sendReceipt: "Hantar Resit",
    manualFeeHint: "Kosongkan jika belum tahu; boleh tukar kemudian dalam butiran pesanan.",
    errFeeRequired: "Sila isi caj penghantaran dahulu (0 jika percuma).",
    errQuoteFirst: "Hantar sebut harga dahulu.",
    errRevertQuote: "Tidak boleh kembali ke sebut harga selepas bayaran atau bukti diterima.",
    errOrderCancelled: "Pesanan ini telah dibatalkan.",
    errUseCancel: "Guna butang Batal untuk membatalkan pesanan.",
    errReasonRequired: "Sila nyatakan sebab.",
    errReasonLong: "Sebab terlalu panjang (maks 200 aksara).",
    cancelOrderBtn: "Batal Pesanan",
    cancelOrderTitle: "Batal Pesanan",
    cancelOrderHint: "Pilih sebab pembatalan pesanan {no}. Pelanggan akan dimaklumkan melalui WhatsApp.",
    cancelReasonUnpaid: "Tidak Dibayar",
    cancelReasonCustomer: "Pelanggan Batal",
    cancelReasonStock: "Stok Habis",
    cancelReasonOther: "Lain-lain",
    cancelOtherLabel: "Nyatakan sebab (2–200 aksara)",
    cancelKeep: "Tutup",
    cancelConfirmBtn: "Batal & WhatsApp",
    cancelRefundWarn: "Bayaran perlu dipulangkan secara manual kepada pelanggan. Teruskan batal?",
    cancelContinue: "Teruskan",
    errCancelReason: "Sila pilih sebab pembatalan.",
    errCancelOther: "Sebab mesti 2 hingga 200 aksara.",
    orderCancelled: "Pesanan dibatalkan",
    remindPay: "Ingatkan Bayaran",
    quoteSentMinsAgo: "Sebut harga dihantar {n} minit lalu",
    quoteSentHoursAgo: "Sebut harga dihantar {n} jam lalu",
    quoteSentDaysAgo: "Sebut harga dihantar {n} hari lalu",
    quickFeesLabel: "Caj pantas",
    quickFeeOther: "Lain-lain",
    lastAreaFee: "Caj terakhir kawasan ini: {fee}",
    fldQuickFees: "Butang caj pantas (RM)",
    quickFeesHint: "Asingkan dengan koma, contoh: 5, 7, 9, 11 (maks 8).",
    cookList: "Senarai Masak",
    cookDate: "Tarikh hantar",
    cookHint: "Hanya pesanan yang bayaran disahkan dan seterusnya. Tidak termasuk menunggu sebut harga / bayaran dan pesanan dibatalkan.",
    cookEmpty: "Tiada pesanan untuk dimasak pada tarikh ini.",
    cookNotes: "Nota",
    cookOrdersOne: "{n} pesanan",
    cookOrdersMany: "{n} pesanan",
    clearDetails: "Kosongkan Maklumat",
    errPhoneMy: "Nombor telefon tidak sah. Contoh: 012-3456789 atau 011-23456789.",
    cutoffClosedHint: "Tempahan untuk esok ditutup selepas {time}.",
    editItemsBtn: "Edit Item",
    editItemsTitle: "Edit Item",
    editItemsFor: "Pesanan {name}",
    itemsLockHint: "Item boleh diubah sebelum sebut harga dihantar. Selepas itu item dikunci.",
    itemsUpdated: "Item dikemas kini",
    saveItems: "Simpan Item",
    errItemsLocked: "Item dikunci kerana sebut harga sudah dihantar.",
    errItemsSetOnly: "Hanya pesanan set boleh diubah.",
    errAlreadyPaid: "Pesanan ini sudah dibayar.",
    errTooManyItems: "Terlalu banyak item (maksimum 30 baris).",
    errOrderNotFound: "Pesanan tidak dijumpai.",
    errBooksLocked: "Buku akaun dikunci sehingga {date}. Bayaran bertarikh pada atau sebelum tarikh ini tidak boleh direkod.",
    errPayDate: "Tarikh bayaran tidak sah. Guna tarikh dalam 120 hari lepas.",
    payDatedLine: "Tarikh Bayaran {date} · Direkod {rec}",
    expCheckAiDate: "Sila Semak Tarikh Resit"

  },
  en: {
    tagline: "Confinement meals",
    heroDesc: "Pick a date, choose a set, then send your order on WhatsApp.",
    dateLabel: "Delivery date",
    pickup: "Pickup",
    delivery: "Delivery",
    pickupFull: "Self pickup",
    deliveryFull: "Delivery (Lalamove)",
    estimate: "Estimate",
    items: "items",
    pickDateFirst: "Please pick a date first. Order one day ahead. Closed Saturday & Sunday. Delivery fee is based on distance.",
    all: "All",
    setDaily: "Rice & Porridge",
    grill: "Grill",
    laukSahaja: "Lauk Only",
    frozenCat: "Frozen Ketupat Palas",
    bayiCat: "Baby Food (6 - 10 months)",
    optPrep: "Preparation",
    addonBaseFrozen: "Frozen",
    addonBaseNone: "Regular",
    tambahan: "Add-ons",
    package: "Package",
    search: "Search menu…",
    continue: "Continue",
    confirmTitle: "Confirm order",
    confirmHead: "Review & send",
    summary: "Summary",
    custInfo: "Your details",
    name: "Name",
    phone: "Phone",
    address: "Delivery address",
    addrPlaceholder: "Tap Use my location, then once the pin appears on the map, correct the address to your actual address: unit no., street/lane, neighbourhood/village, postcode and state",
    useMyLoc: "Use my location",
    quickLocDeliverTo: "Deliver to {name}",
    roomLabel: "Room no.",
    roomPlaceholder: "e.g. 12",
    roomShort: "Room",
    mapHint: "Type an address or pin your house on the map.",
    pinRequired: "Please pin your house on the map.",
    food: "Food",
    total: "Total",
    slot: "Time",
    slotNote: "Note: Delivery time is between 10.00 am and 1.00 pm",
    payTo: "Please pay to",
    payHint: "After making payment, please upload the slip / receipt below.",
    sendWa: "Send to WhatsApp",
    sendingOrder: "Sending…",
    backMenu: "Back to menu",
    orderSent: "Order {n} sent.",
    trackOrder: "Track order",
    resendWa: "Resend on WhatsApp",
    lastOrder: "Last order",
    dismissBanner: "Dismiss",
    add: "Add",
    options: "Options",
    note: "Note (optional)",
    noteShort: "Note",
    pkgHint: "Pick several dates (not Sat/Sun; order a day ahead). Each day: 2 dishes.",
    pkgDay: "package days",
    emptyCart: "Cart is empty.",
    owner: "Owner",
    goodMorning: "Good morning",
    goodNoon: "Good afternoon",
    goodEvening: "Good evening",
    goodNight: "Good evening",
    dash: "Dashboard",
    orders: "Orders",
    calendar: "Calendar",
    newOrder: "New order",
    customers: "Customers",
    menuPrices: "Menu & prices",
    receipts: "Receipts",
    settings: "Settings",
    viewCustomerMenu: "View customer menu",
    logout: "Log out",
    logoutConfirm: "Log out of the owner account?",
    todayOrders: "Orders today",
    unpaidBalance: "Outstanding balance",
    monthIn: "Income this month",
    overdue: "Overdue",
    today: "Today",
    tomorrow: "Tomorrow",
    later: "Upcoming",
    completedPast: "Completed (Last 7 Days)",
    grpOverdue: "Overdue — Mark Ready Or Done",
    grpToday: "Today",
    grpTomorrow: "Tomorrow",
    grpLater: "Upcoming",
    grpCompleted: "Completed (Last 7 Days)",
    foodSubtotal: "Food Subtotal",
    menuAndPrice: "Menu & Prices",
    clearFilter: "Clear filter",
    removePhoto: "Remove photo",
    removePhotoQ: "Remove this menu photo?",
    photoWillRemove: "Photo will be removed on save",
    unpaid: "Unpaid",
    needPaidBeforeShip: "Payment is not confirmed. You cannot mark this order as On the way or Done.",
    paid: "Payment Confirmed",
    balanceDue: "Amount due",
    acceptPay: "Record payment",
    stage: "Update stage",
    thisWeek: "this week",
    customersUnpaid: "customers unpaid",
    addMenu: "New item",
    inCatalog: "In catalogue",
    hidden: "Inactive",
    receiptIntro: "Confirmed orders get a numbered receipt. Tap one to view, download or share.",
    receiptThanks: "THANK YOU FOR YOUR LOVE AND SUPPORT!",
    receiptSignoff: "~Kak Nur",
    receiptPaid: "Paid",
    receiptUnpaid: "Unpaid",
    receiptStatus: "Status",
    receiptSubtotal: "Subtotal",
    receiptTotal: "Total",
    bankTransfer: "Bank transfer",
    duitnow: "DuitNow QR",
    save: "Save",
    delete: "Delete",
    cancel: "Cancel",
    track: "Track order",
    downloadQr: "Download QR",
    paySection: "Payment",
    proofTitle: "Proof of payment",
    proofHint: "Upload a slip / receipt (JPG, PNG, HEIC or PDF, max 5MB for PDF). Images will be compressed.",
    proofAdd: "Upload slip / receipt",
    proofNoneOwner: "No proof uploaded yet.",
    proofRemove: "Remove",
    proofView: "View",
    proofDownload: "Download",
    proofPending: "Awaiting review",
    proofAccepted: "Accepted",
    proofRejected: "Rejected",
    proofRejectReason: "Reason",
    proofNew: "New Proof",
    proofConfirm: "Confirm payment",
    proofReject: "Reject",
    proofRejectTitle: "Reject payment proof",
    proofRejectHint: "Enter a reason. The customer can be notified on WhatsApp.",
    proofPdfTooBig: "PDF is over 5MB. Please choose a smaller file.",
    proofType: "Please choose an image (JPG, PNG, HEIC) or a PDF.",
    proofHeicFail: "This image format is not supported on this device. Please use JPG, PNG or PDF.",
    proofTooBig: "The image is still too large after compression. Please try another photo.",
    proofStorageFail: "Storage is full or the proof could not be saved. Try a smaller image.",
    proofSubmitted: "Proof Sent",
    itemsOne: "item",
    itemsMany: "items",
    perDay: "day",
    pickDate: "Pick a date",
    pickDates: "Pick dates",
    daysSelected: "{n} days selected",
    pkgSelected: "{n} package days selected.",
    noItems: "No items.",
    calcFeePin: "Pin your house to calculate",
    deliveryFee: "Delivery fee",
    pinMapAria: "Delivery location map",
    closeAria: "Close",
    langAria: "Language",
    backToast: "Press back again to exit",
    errInvalidItem: "Invalid item. Pick an item from the menu.",
    errItemUnavailable: "This item is no longer available.",
    errLocationRequired: "A delivery location is required.",
    errDateUnavailable: "This date is not available. Pick another date.",
    errSlotUnavailable: "This date is not available. Please pick another date.",
    errCartEmpty: "Please pick at least one item.",
    errNameInvalid: "Please enter a name (2–80 characters).",
    errPhoneInvalid: "Invalid phone number.",
    errQty: "Invalid quantity.",
    errPrice: "Invalid price (0–9,999.99).",
    errItemName: "Please enter an item name.",
    errTooMany: "Too many orders from this number. Please try later.",
    errBusy: "The cafe is busy. Please try again shortly.",
    errTooFar: "Delivery distance is too far.",
    errSession: "Session expired. Please sign in again.",
    errNotAllowed: "You are not allowed to do this.",
    errNetwork: "No internet connection. Please try again.",
    errGeneric: "Action failed.",
    settingsSyncFail: "Saved on this phone but not sent to the server.",
    manualItems: "Order items",
    manualNote: "Note (optional)",
    manualNeedItem: "Please pick at least one item.",
    manualCafeLoc: "No location set. The cafe location is used; adjust the delivery fee if needed.",
    manualNoItems: "No coded menu items. Add items under Menu & prices.",
    menuNeedLogin: "Sign in as owner (email & password) to add or delete menu items.",
    menuSaveFail: "The menu was not saved to the server.",
    trackDate: "Delivery date",
    trackSlot: "Delivery time",
    hoursNote: "OPEN Monday–Friday, 9.00 am–1.00 pm. CLOSED Saturday & Sunday.",
    lastOrderNote: "NOTE: please order one day ahead to avoid any inconvenience.",
    hoursHeading: "Opening Hours",
    deliveryNote: "Delivery fee by distance: RM7 for the first 5 km, +RM0.50 for each extra km.",
    optNb: "Rice / porridge",
    optVeg: "Vegetables",
    includedFruit: "Orange",
    optCook: "Cooking style",
    errName: "Please enter a name.",
    errNamePhone: "Name and phone are required.",
    errPhone: "Please enter a valid phone number.",
    errAddress: "Please enter a delivery address.",
    errPin: "Please pin your house on the map.",
    errSlot: "This date is not available. Please pick another date.",
    errCart: "Cart is empty.",
    errDates: "Pick at least one date.",
    submitFail: "Could not submit the order",
    st_awaiting_quote: "Awaiting Quote",
    st_cancelled: "Cancelled",
    st_awaiting_payment: "Awaiting Payment",
    st_proof_submitted: "Awaiting Review",
    st_payment_confirmed: "Payment Confirmed",
    st_in_calendar: "In Calendar",
    st_cooking: "Cooking",
    st_ready: "Ready",
    st_rider_booked: "Rider Booked",
    st_rider_collect: "Rider Collecting",
    st_on_the_way: "On The Way",
    st_done: "Done",
    secOrders: "Orders",
    secCustomers: "Customers",
    secMenuReceipts: "Menu & receipts",
    dashTodayTomorrow: "{today} orders today. {tomorrow} tomorrow.",
    dashOverdueOne: "{n} overdue order is still open.",
    dashOverdueMany: "{n} overdue orders are still open.",
    dashNewProofOne: "{n} with new proof awaiting review.",
    dashNewProofMany: "{n} with new proof awaiting review.",
    dashUpcomingSub: "{upcoming} upcoming · {tomorrow} tomorrow",
    customersUnpaidOne: "{n} customer unpaid",
    customersUnpaidMany: "{n} customers unpaid",
    periodToday: "Today",
    periodWeek: "This week",
    periodMonth: "This month",
    periodLastMonth: "Last month",
    periodCustom: "Pick dates",
    periodFrom: "From",
    periodTo: "To",
    moneyInToday: "Money in today",
    moneyInWeek: "Money in this week",
    moneyInMonth: "Money in this month",
    moneyInLastMonth: "Money in last month",
    moneyInRange: "Money in {from}–{to}",
    moneyInSales: "Sales {n}",
    moneyInRiderSub: "Rider fee {fee} · Received {total}",
    ordersInToday: "Orders today",
    ordersInWeek: "Orders this week",
    ordersInMonth: "Orders this month",
    ordersInLastMonth: "Orders last month",
    ordersInRange: "Orders {from}–{to}",
    unpaidInToday: "Outstanding balance today",
    unpaidInWeek: "Outstanding balance this week",
    unpaidInMonth: "Outstanding balance this month",
    unpaidInLastMonth: "Outstanding balance last month",
    unpaidInRange: "Outstanding balance {from}–{to}",
    calendarInToday: "Calendar today",
    calendarInWeek: "Calendar this week",
    calendarInMonth: "Calendar this month",
    calendarInLastMonth: "Calendar last month",
    calendarInRange: "Calendar {from}–{to}",
    payMethodAll: "All",
    payDuitNowTransfer: "DuitNow / Transfer",
    payCash: "Cash",
    payMethodLabel: "Payment method",
    payListTitle: "Payments",
    payListTotal: "Total",
    paySortNewest: "Newest",
    paySortOldest: "Oldest",
    paySortHigh: "Highest amount",
    paySortLow: "Lowest amount",
    payEmpty: "No payments in this period.",
    payApplyRange: "Apply dates",
    dashOrdersSub: "{n} orders in this period",
    dashCalSub: "{open} still open · {done} done",
    ordersMarkReady: "mark ready or done",
    noOrders: "No orders.",
    noOrdersOnDate: "No orders on this date.",
    noReceipts: "No receipts yet.",
    noCustomers: "No saved customers yet.",
    noName: "No name",
    daysSuffix: "{n} days",
    balanceShort: "due {amt}",
    closedDay: "CLOSED",
    orderNoun: "Order",
    orderType: "Type",
    howSent: "Type",
    feeByDistance: "Delivery fee (RM, by distance)",
    noteItems: "Notes / items",
    orderManual: "Manual order",
    date: "Date",
    saveFee: "Save delivery fee",
    feeRm: "Delivery fee (RM)",
    generateReceipt: "Generate receipt",
    printDo: "Print DO",
    printSmall: "Print small receipt",
    printAllDo: "Print all DOs",
    printAllSmall: "Print all small receipts",
    printNow: "Print",
    printNothing: "No orders to print for this date.",
    deliveryOrderTitle: "DELIVERY ORDER",
    doNoLabel: "DO no.:",
    doDeliverDate: "Delivery date",
    doRecipient: "Recipient",
    doItems: "Item",
    shareDoLead: "DO",
    deleteOrderQ: "Delete this order?",
    deleteOrderMsg: "{name} will be deleted.",
    deleteMenuQ: "Delete this menu item?",
    deleteMenuMsg: "{name} will be removed.",
    deleteCustomerQ: "Delete this customer?",
    deleteQ: "Delete?",
    importBackupQ: "Import backup?",
    importBackupMsg: "Existing data will be replaced.",
    importOk: "Import successful.",
    invalidFile: "Invalid file.",
    importBtn: "Import",
    saved: "Saved.",
    savedPrices: "Prices and delivery fee saved.",
    savedDates: "Closed dates saved.",
    savedOptions: "Options saved.",
    enterCafeAddr: "Please enter the cafe address.",
    addrNotFound: "Address not found. Enter lat/lng yourself.",
    coordsFilled: "Coordinates filled: {coords}",
    geocodeFail: "Could not find coordinates.",
    lookupCoords: "Look up coordinates from address",
    exportJson: "Export JSON",
    importJson: "Import JSON",
    backupHint: "Data stays on this phone only (localStorage).",
    menuHint: "Tap an item to edit. Prices and the menu can be changed without editing code.",
    newItemName: "New item",
    activate: "Activate",
    deactivate: "Deactivate",
    priceRm: "Price (RM)",
    category: "Category",
    description: "Description",
    photo: "Photo",
    optNbChoice: "Rice/porridge option",
    optCookChoice: "Cooking-style option",
    optVegChoice: "Vegetable option",
    optNoteField: "Customer note field",
    downloadPng: "Download PNG",
    printPdf: "Print / PDF",
    shareWa: "Share on WhatsApp",
    back: "Back",
    orderNotFound: "Order not found.",
    shareReceiptLead: "Receipt",
    email: "Email",
    password: "Password",
    login: "Log in",
    ownerLoginTitle: "Owner sign-in",
    ownerLoginHint: "Sign in with the cafe email ({email}). The password is not stored in the app.",
    bootLoading: "Loading…",
    offlineCached: "No connection — showing saved data.",
    authNetOffline: "No internet connection. Connect to the internet and try again.",
    authRetry: "Try again",
    sessionResumed: "Session reconnected, please try once more.",
    errPermission: "You don't have permission for this action.",
    loginFail: "Sign-in failed. Check the email/password, or confirm the email if you have not yet.",
    rejectAndWa: "Reject & WhatsApp",
    secPrices: "Prices",
    secClosedDates: "Closed dates",
    secPayment: "Payment",
    secCookOptions: "Cooking options",
    secBackup: "Backup",
    fldCafeName: "Cafe name",
    fldTitle: "Title",
    fldTagline: "Tagline",
    fldLocation: "Location",
    fldContact: "Contact name",
    fldWaDisplay: "WhatsApp (display)",
    fldWaNumber: "WhatsApp (wa.me, 60…)",
    fldHours: "Opening hours",
    fldOrderNote: "Order note",
    fldDeliveryNote: "Delivery note",
    fldDeliveryBy: "Fulfilment",
    fldPkgPrice: "Package price / day (RM)",
    fldCafeAddr: "Cafe address (delivery fee starting point)",
    fldCafeLat: "Cafe latitude",
    fldCafeLng: "Cafe longitude",
    fldFeeBase: "Base fee (RM)",
    fldFeeBaseKm: "Base distance (km)",
    fldFeePerKm: "Fee per extra km (RM)",
    fldFeeMaxKm: "Distance warning / cap (km, 0 = no cap)",
    feeHint: "Under the base distance = base fee. Then +fee for each extra km (rounded up). Customers must pin their location. A cap of 0 does not block the order; it only warns if set.",
    fldBlockedDates: "Extra closed dates (YYYY-MM-DD, separated by commas or new lines)",
    fldMaxAdvance: "Maximum booking window (days from today)",
    fldCutoffHour: "Order cutoff time (on the day before delivery)",
    datesHint: "CLOSED Saturday & Sunday, and order one day ahead. After the order cutoff time, tomorrow is also closed. Dates in this list will be greyed out on the customer calendar.",
    fldBank: "Bank",
    fldAccountNo: "Account no.",
    fldAccountName: "Account name",
    fldRegNo: "Registration no.",
    fldLogo: "Logo",
    fldQrCard: "DuitNow QR card image",
    qrHint: "Shown on the payment screen. You can replace it at any time.",
    fldQrOnly: "QR-only image (for download)",
    fldBankCard: "Bank account card image",
    bankHint: "Shows the Maybank account number. You can replace it at any time.",
    fldNb: "Rice / porridge (comma-separated)",
    fldSayur: "Vegetables",
    fldCookAyam: "Chicken cooking styles",
    fldCookIkan: "Fish cooking styles",
    fldCookBawal: "Pomfret cooking styles",
    fldCookSalmon: "Salmon cooking styles",
    fldProtein: "Protein",
    protPick: "— Choose protein —",
    protAyam: "Chicken",
    protIkan: "Fish",
    protOther: "Other",
    protRequired: "Choose a protein first.",
    fldCookGroup: "Cooking style",
    cgAuto: "Follow protein",
    cgAyam: "Chicken",
    cgIkan: "Fish",
    cgBawal: "Pomfret",
    cgSalmon: "Salmon",
    fldAddons: "Preparation (paid add-ons)",
    addonNameBm: "Name (BM)",
    addonNameEn: "Name (EN)",
    addonPrice: "Extra price (RM)",
    addAddon: "Add option",
    removeAddon: "Remove option",
    menuUp: "Move up",
    menuDown: "Move down",
    receiptTitle: "Receipt",
    billedTo: "Billed to",
    receiptNoLabel: "RECEIPT NO:",
    dayDate: "Day / Date",
    colMenu: "Menu",
    colQty: "Qty",
    colUnit: "Unit",
    colTotal: "Total",
    roadDistance: "Road distance",
    estimateDistance: "Estimate (straight line × 1.3)",
    now: "Now",
    loadingOrder: "Loading order…",
    enterTrackCode: "Please open the tracking link sent by the cafe, or enter an order code.",
    trackCode: "Order code",
    trackCodePh: "tracking code",
    orderLabel: "Order {no}",
    titleOwner: "Owner — Selera Lemuni Cafe",
    titleTrack: "Track order — Selera Lemuni Cafe",
    packFileRk: "Small receipts {date} ({n} orders)",
    packFileDo: "DO {date} ({n} orders)",
    titleMenu: "Selera Lemuni Cafe",
    calPrev: "Previous month",
    calNext: "Next month",
    calTapDates: "Tap dates to add them",
    calDaysSelected: "{n} days selected",
    done: "Done",
    close: "Close",
    calcFee: "Calculating delivery fee…",
    calcFail: "Could not calculate distance.",
    feeQuote: "Delivery fee ({km}): {fee}",
    farWarn: "This looks farther than {max} km.",
    locUnavailable: "Location is not available on this device.",
    gettingLoc: "Getting your location…",
    locFail: "Could not get your location. Type an address or drop a pin.",
    cafeShort: "Cafe",
    mapLoadFail: "Map could not load. You can still type an address and search.",
    idbFail: "Could not open IndexedDB",
    compressFail: "Could not compress the image",
    noFile: "No file",
    proofFile: "proof",
    loginEmail: "Sign in with the cafe email",
    fixedFeeLine: "Delivery fee: {fee} (fixed rate {name})",
    fixedFeeHint: "Fixed rate {name}",
    notifyRider: "Notify Rider On The Way",
    titleRider: "Delivery — Selera Lemuni Cafe",
    rdPill: "Rider",
    rdLoading: "Loading delivery…",
    rdOrder: "Order",
    rdStPending: "Not started",
    rdStOtw: "On the way",
    rdStDone: "Done",
    rdCustomer: "Customer",
    rdCall: "Call",
    rdWaOtw: "On the way",
    rdWaArrived: "I've arrived",
    rdAddress: "Address",
    rdNota: "Location note",
    rdTapCopy: "Tap to copy",
    rdCopied: "Copied",
    rdMaps: "Google Maps",
    rdWaze: "Waze",
    rdNoCoords: "No location pin — maps use the address.",
    rdItems: "Items",
    rdPackage: "Daily package",
    rdStartHint: "Tap when you set off. The cafe will be notified.",
    rdStartBtn: "Start delivery (on the way)",
    rdStarted: "Status: on the way. The cafe has been notified.",
    rdPodTitle: "Proof of delivery (POD)",
    rdPodHint: "Take a photo of the order at the customer's place. Your phone location is recorded if allowed.",
    rdPodCamera: "Take photo",
    rdPodGallery: "Choose from gallery",
    rdPodChange: "Change photo",
    rdFinish: "Done",
    rdFinishNeedPod: "Take the POD photo first.",
    rdPreparing: "Preparing photo…",
    rdUploading: "Uploading… ({n}/3)",
    rdSaving: "Saving…",
    rdRetry: "Try again",
    rdUploadFail: "Upload failed. Check your internet and try again.",
    rdDoneTitle: "Delivery done",
    rdDoneAt: "Done at {time}",
    rdDonePod: "Proof of delivery saved. Thank you!",
    rdDoneNoPod: "The cafe has marked this order done.",
    rdReport: "Report a problem",
    rdReportTitle: "Report a problem",
    rdReasonAddress: "Can't find address",
    rdReasonNoAnswer: "Customer not answering",
    rdReasonOther: "Other",
    rdReportNote: "Note (optional, required for Other)",
    rdReportSend: "Send report",
    rdReportSent: "Report sent to the cafe",
    rdReportNeedReason: "Choose a reason.",
    rdReportNeedNote: "Write a note for Other.",
    rdErrRate: "Too many tries. Wait a moment and try again.",
    rdErrType: "Photo format not supported. Use JPG or PNG.",
    rdErrSize: "Photo too large (max 3MB).",
    rdErrGeneric: "That didn't work. Try again.",
    rdInvalid: "This delivery link is invalid or has been replaced. Ask the cafe for a new link.",
    rdExpired: "This delivery link has expired.",
    rdCancelled: "This order has been cancelled. Do not deliver.",
    rdRate: "Too many tries. Try again in 10 minutes.",
    rdContactCafe: "WhatsApp the cafe",
    rdLinkExpires: "Link expires {time}",
    riderSection: "Rider",
    riderSend: "Send to Rider",
    riderResend: "Send again",
    riderRegen: "New link",
    riderRegenConfirm: "The old link will stop working. Create a new link?",
    riderMaking: "Creating link…",
    riderReady: "Link ready. Send it to the rider on WhatsApp.",
    riderWaOpen: "WhatsApp the Rider",
    riderCopyLink: "Copy link",
    riderSent: "Link sent",
    riderOtw: "On the way",
    riderPodOk: "POD ✓",
    riderIssueBadge: "Rider issue",
    riderStateSent: "Link sent · expires {time}",
    riderStateOtw: "Rider on the way since {time}",
    riderStateDone: "Done {time}",
    riderPodAt: "POD taken {time}",
    riderDist: "{m} m from the customer's location",
    riderAcc: "accuracy ±{m} m",
    riderNoGeo: "Rider location not shared",
    riderPodDeleted: "POD photo deleted (older than 3 days)",
    riderNoPod: "Done without POD",
    riderIssues: "Rider reports",
    riderNeedPaid: "A rider link can be created once payment is confirmed.",
    filterAll: "All",
    filterNoPod: "Done without POD",
    noPodEmpty: "No orders done without POD.",
    riderWaMsg: "Salam, ini link penghantaran pesanan {receipt} ({when}) dari {cafe}:\n{url}\n\nBuka link untuk alamat, peta & hubungi customer. Tekan \"Dalam perjalanan\" bila bertolak, dan ambil gambar bukti (POD) bila sampai.\nLink tamat {exp}.",
    rdWaOtwMsg: "Salam {name}, saya rider dari {cafe}. Saya dalam perjalanan menghantar pesanan {receipt}.\nStatus terkini ada dalam link yang kafe hantar.\nTerima kasih.",
    rdWaArrivedMsg: "Salam {name}, saya rider dari {cafe}. Saya dah sampai{nota}.\nBoleh ambil pesanan {receipt}? Terima kasih.",
    grpQuote: "Awaiting Quote",
    dashQuoteOne: "{n} order is awaiting a quote.",
    dashQuoteMany: "{n} orders are awaiting a quote.",
    addrNo: "House / Unit No.",
    addrJalan: "Street / Lane",
    addrTaman: "Taman / Kampung",
    addrPoskod: "Postcode",
    addrBandar: "Town",
    addrNegeri: "State",
    addrNota: "Location Note",
    addrNotaPh: "e.g. green gate, next to the surau",
    optionalShort: "(optional)",
    errAddrMissing: "Please fill in {field}.",
    errPoskod: "Postcode must be 5 digits.",
    submitOrder: "Send Order",
    thanksPill: "Order sent",
    thanksTitle: "Thank you!",
    thanksQuoteMsg: "Your order has been sent. Please wait for Kak Nur to send the full amount including the delivery fee.",
    thanksPayMsg: "Your order has been sent. Please pay through the order link below.",
    trackLinkLabel: "Order link",
    sendToKakNur: "Send to Kak Nur on WhatsApp",
    foodTotalLabel: "Food Total",
    feeLaterNote: "The delivery fee depends on your area and Kak Nur will let you know.",
    quotePendingTitle: "Your quote is being prepared",
    quotePendingHint: "Kak Nur will send the full amount including the delivery fee on WhatsApp.",
    grandTotalDue: "Amount to pay",
    proofSentHint: "Your proof of payment is sent. Tap below to let Kak Nur know.",
    notifyKakNur: "Let Kak Nur know",
    cancelledTitle: "Order cancelled",
    cancelReasonLabel: "Reason",
    receiptSection: "Receipt",
    payRefLabel: "Payment reference",
    quoteBoxTitle: "Quote",
    quoteFeeHint: "Enter the delivery fee (0 = free). This saves the fee, moves the order to Awaiting payment and opens the customer's WhatsApp.",
    sendQuote: "Send Quote",
    quoteSent: "Quote saved.",
    sendReceipt: "Send Receipt",
    manualFeeHint: "Leave empty if not known yet; you can change it later in the order details.",
    errFeeRequired: "Please enter the delivery fee first (0 if free).",
    errQuoteFirst: "Send the quote first.",
    errRevertQuote: "Cannot go back to quote after a payment or proof.",
    errOrderCancelled: "This order has been cancelled.",
    errUseCancel: "Use the Cancel button to cancel an order.",
    errReasonRequired: "Please give a reason.",
    errReasonLong: "Reason is too long (max 200 characters).",
    cancelOrderBtn: "Cancel Order",
    cancelOrderTitle: "Cancel Order",
    cancelOrderHint: "Choose why order {no} is cancelled. The customer is told on WhatsApp.",
    cancelReasonUnpaid: "Not Paid",
    cancelReasonCustomer: "Customer Cancelled",
    cancelReasonStock: "Out Of Stock",
    cancelReasonOther: "Other",
    cancelOtherLabel: "State the reason (2–200 characters)",
    cancelKeep: "Close",
    cancelConfirmBtn: "Cancel & WhatsApp",
    cancelRefundWarn: "The payment must be refunded to the customer manually. Continue cancelling?",
    cancelContinue: "Continue",
    errCancelReason: "Please choose a cancel reason.",
    errCancelOther: "The reason must be 2 to 200 characters.",
    orderCancelled: "Order cancelled",
    remindPay: "Remind Payment",
    quoteSentMinsAgo: "Quote sent {n} min ago",
    quoteSentHoursAgo: "Quote sent {n} hours ago",
    quoteSentDaysAgo: "Quote sent {n} days ago",
    quickFeesLabel: "Quick fees",
    quickFeeOther: "Other",
    lastAreaFee: "Last fee for this area: {fee}",
    fldQuickFees: "Quick fee buttons (RM)",
    quickFeesHint: "Separate with commas, e.g. 5, 7, 9, 11 (max 8).",
    cookList: "Cooking List",
    cookDate: "Delivery date",
    cookHint: "Only orders with payment confirmed onwards. Excludes awaiting quote / payment and cancelled orders.",
    cookEmpty: "No orders to cook on this date.",
    cookNotes: "Notes",
    cookOrdersOne: "{n} order",
    cookOrdersMany: "{n} orders",
    clearDetails: "Clear Details",
    errPhoneMy: "Invalid phone number. Example: 012-3456789 or 011-23456789.",
    cutoffClosedHint: "Orders for tomorrow close after {time}.",
    editItemsBtn: "Edit Items",
    editItemsTitle: "Edit Items",
    editItemsFor: "Order for {name}",
    itemsLockHint: "Items can be changed before the quote is sent. After that they are locked.",
    itemsUpdated: "Items updated",
    saveItems: "Save Items",
    errItemsLocked: "Items are locked because the quote has been sent.",
    errItemsSetOnly: "Only set orders can be edited.",
    errAlreadyPaid: "This order is already paid.",
    errTooManyItems: "Too many items (max 30 lines).",
    errOrderNotFound: "Order not found.",
    errBooksLocked: "Books are locked through {date}. A payment dated on or before this date can't be recorded.",
    errPayDate: "Invalid payment date. Use a date within the last 120 days.",
    payDatedLine: "Payment Date {date} · Recorded {rec}",
    expCheckAiDate: "Please Check The Receipt Date"

  }
};

function getLang() {
  try { return localStorage.getItem("sl-lang") === "en" ? "en" : "ms"; } catch (e) { return "ms"; }
}
function setLang(lang) {
  localStorage.setItem("sl-lang", lang === "en" ? "en" : "ms");
  document.documentElement.lang = lang === "en" ? "en" : "ms";
}
function t(key, vars) {
  const lang = getLang();
  let s = (I18N[lang] && I18N[lang][key]);
  if (s == null) {
    s = (I18N.ms && I18N.ms[key]);
    if (s == null && lang !== "ms") s = (I18N.en && I18N.en[key]);
    if (s == null) { console.warn("i18n missing key:", key, "lang:", lang); s = ""; }
  }
  s = String(s);
  if (vars && typeof vars === "object") {
    s = String(s).replace(/\{(\w+)\}/g, function (_, k) {
      return vars[k] != null ? String(vars[k]) : "";
    });
  }
  return s;
}
function tn(n, oneKey, manyKey, vars) {
  return t(Number(n) === 1 ? oneKey : manyKey, Object.assign({ n: n }, vars || {}));
}
function displaySettingNote(stored, key) {
  const raw = String(stored || "").trim();
  const msDefault = (I18N.ms && I18N.ms[key]) ? String(I18N.ms[key]).trim() : "";
  let cfg = "";
  try {
    if (typeof CONFIG !== "undefined" && CONFIG && CONFIG[key] != null) cfg = String(CONFIG[key]).trim();
  } catch (e) {}
  if (!raw || raw === msDefault || (cfg && raw === cfg)) return t(key);
  return raw;
}
function tidyDashSpaces(s) {
  return String(s || "").replace(/\s*[–—-]\s*/g, " – ").trim();
}
function tidySentence(s) {
  s = String(s || "").trim();
  if (!s) return "";
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function parseHoursNote(raw) {
  const text = String(raw || "").trim();
  if (!text) return { days: "", closed: "" };
  const m = text.match(/^(?:BUKA|OPEN)\s+(.+?)\s*[.]\s*(?:TUTUP|CLOSED)\s+(.+?)\.?$/i)
    || text.match(/^(?:BUKA|OPEN)\s+(.+?)\s+(?:TUTUP|CLOSED)\s+(.+?)\.?$/i)
    || text.match(/^(.+?)\s*[.]\s*(?:TUTUP|CLOSED)\s+(.+?)\.?$/i);
  if (!m) return { days: "", closed: "" };
  const openPart = m[1].trim().replace(/[.,;]+$/, "");
  const closedPart = m[2].trim().replace(/[.,;]+$/, "");
  const bits = openPart.split(",");
  const days = bits.length >= 2
    ? tidyDashSpaces(bits[0]) + " • " + tidyDashSpaces(bits.slice(1).join(","))
    : tidyDashSpaces(openPart);
  const prefix = (typeof getLang === "function" && getLang() === "en") ? "Closed" : "Tutup";
  const closed = tidyDashSpaces(
    /^(Tutup|Closed)\b/i.test(closedPart)
      ? tidySentence(closedPart)
      : prefix + " " + closedPart
  );
  return { days, closed };
}
function hoursHeroHtml(s) {
  s = s || {};
  const hoursRaw = displaySettingNote(s.hoursNote, "hoursNote");
  const noteRaw = displaySettingNote(s.lastOrderNote, "lastOrderNote");
  const loc = String(s.location || "").trim();
  const parsed = parseHoursNote(hoursRaw);
  const note = tidySentence(String(noteRaw || "").replace(/^(NOTA|NOTE)\s*:\s*/i, ""));
  const esc = (typeof escapeHtml === "function") ? escapeHtml : function (x) { return String(x || ""); };
  const parts = ['<p class="hh-label">' + esc(t("hoursHeading")) + "</p>"];
  if (parsed.days) parts.push('<p class="hh-days">' + esc(parsed.days) + "</p>");
  if (parsed.closed) parts.push('<p class="hh-closed">' + esc(parsed.closed) + "</p>");
  if (!parsed.days && !parsed.closed && hoursRaw) parts.push('<p class="hh-days">' + esc(hoursRaw) + "</p>");
  if (note) parts.push('<p class="hh-note">' + esc(note) + "</p>");
  if (loc) parts.push('<p class="hh-loc">' + esc(loc) + "</p>");
  return parts.join("");
}
function itemDisplayName(itemOrLine) {
  if (!itemOrLine) return "";
  const item = (typeof catalogItemForLine === "function") ? (catalogItemForLine(itemOrLine) || itemOrLine) : itemOrLine;
  const en = typeof getLang === "function" && getLang() === "en";
  if (en && item.nameEn) return item.nameEn;
  return item.name || itemOrLine.name || "";
}
function itemDisplayDesc(item) {
  if (!item) return "";
  const en = typeof getLang === "function" && getLang() === "en";
  if (en && item.descEn) return item.descEn;
  return item.desc || item.description || "";
}
function slotLabel(slot) {
  let raw = "";
  if (slot && typeof slot === "object") raw = slot.label || "";
  else if (typeof slot === "string") {
    const found = (typeof slotById === "function") ? slotById(slot) : null;
    raw = (found && found.label) || slot;
  }
  if (!raw) return "";
  if (typeof getLang !== "function" || getLang() !== "en") return raw;
  return String(raw)
    .replace(/\bpagi\b/g, "am")
    .replace(/\btengahari\b/g, "noon")
    .replace(/\bpetang\b/g, "pm");
}
function monShort(iso) {
  if (!iso || typeof parseISODate !== "function") return "";
  const en = typeof getLang === "function" && getLang() === "en";
  const months = en
    ? ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"]
    : ["JAN","FEB","MAC","APR","MEI","JUN","JUL","OGO","SEP","OKT","NOV","DIS"];
  return months[parseISODate(iso).getMonth()];
}
function dowShort(iso) {
  if (!iso || typeof parseISODate !== "function") return "";
  const en = typeof getLang === "function" && getLang() === "en";
  const days = en
    ? ["SUN","MON","TUE","WED","THU","FRI","SAT"]
    : ["AHD","ISN","SEL","RAB","KHA","JUM","SAB"];
  return days[parseISODate(iso).getDay()];
}
function monthNameFull(monthIndex) {
  const en = typeof getLang === "function" && getLang() === "en";
  const months = en
    ? ["January","February","March","April","May","June","July","August","September","October","November","December"]
    : ["Januari","Februari","Mac","April","Mei","Jun","Julai","Ogos","September","Oktober","November","Disember"];
  return months[monthIndex] || "";
}
function optionGroupLabel(kind) {
  if (kind === "nb") return t("optNb");
  if (kind === "prep") return t("optPrep");
  if (kind === "sayur") return t("optVeg");
  if (kind === "cook" || kind === "cookAyam" || kind === "cookIkan") return t("optCook");
  return kind;
}

const ICONS = {
  bag: '<path d="M6 7h12l-1 13H7L6 7z"/><path d="M9 7V6a3 3 0 0 1 6 0v1"/>',
  truck: '<path d="M3 16V7h11v9"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  clipboard: '<rect x="6" y="4" width="12" height="16" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h4"/>',
  wallet: '<rect x="3" y="7" width="18" height="12" rx="2"/><path d="M3 10h18"/><circle cx="16" cy="14" r="1.2" fill="currentColor"/>',
  receipt: '<path d="M7 3h10v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5V3z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  home: '<path d="M4 11l8-7 8 7v9H4v-9z"/><path d="M10 20v-6h4v6"/>',
  hospital: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M12 9v6M9 12h6"/>',
  lock: '<rect x="6" y="11" width="12" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
  menu: '<path d="M5 7h14M5 12h14M5 17h14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  close: '<path d="M7 7l10 10M17 7L7 17"/>',
  chevron: '<path d="M9 6l6 6-6 6"/>',
  chevronL: '<path d="M15 6l-6 6 6 6"/>',
  wa: '<path d="M5 19l1.5-4A8 8 0 1 1 12 20a8 8 0 0 1-3-.6L5 19z"/><path d="M9 11c.4 2 2 3.5 3.5 4M10 9h.01M14 9h.01"/>',
  bank: '<path d="M4 10h16M6 10v8M10 10v8M14 10v8M18 10v8M3 18h18M12 4l9 6H3l9-6z"/>',
  users: '<circle cx="9" cy="9" r="3"/><circle cx="16" cy="10" r="2.4"/><path d="M4 19c1-3 3.4-4.5 5-4.5S13 16 14 19M15 14.5c1.5 0 3.5 1.2 4.5 4.5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 4v2M12 18v2M4 12h2M18 12h2M6.5 6.5l1.5 1.5M16 16l1.5 1.5M17.5 6.5L16 8M8 16l-1.5 1.5"/>',
  chicken: '<path d="M8 14c0-4 3-7 7-7 1.5 0 3 .5 4 1.5-2 0-3 1-3 3 2 0 4 2 4 5H8z"/><circle cx="16.5" cy="9" r=".8" fill="currentColor"/><path d="M8 16c-2 1-3 3-2 4"/>',
  fish: '<path d="M4 12c4-5 12-5 16 0-4 5-12 5-16 0z"/><path d="M4 12l-2-3v6l2-3z"/><circle cx="16" cy="11" r=".8" fill="currentColor"/>',
  rice: '<path d="M6 11c0-3 2.5-6 6-6s6 3 6 6H6z"/><path d="M6 11h12v2c0 4-2.5 6-6 6s-6-2-6-6v-2z"/>',
  grill: '<path d="M5 10h14M6 10c0 5 2 8 6 8s6-3 6-8"/><path d="M8 6l1 3M12 5v4M16 6l-1 3"/>',
  gift: '<rect x="4" y="11" width="16" height="9" rx="1"/><path d="M4 11h16V8H4v3zM12 8v12M12 8c-2-3-5-2-5 0s3 2 5 0zM12 8c2-3 5-2 5 0s-3 2-5 0z"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  pin: '<path d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2"/>',
  card: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v5l3 2"/>',
  check: '<path d="M5 13l4 4 10-10"/>',
  camera: '<rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="12" cy="13.5" r="3.5"/><path d="M9 7l1.5-2h3L15 7"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
  trendup: '<path d="M4 16l6-6 4 4 6-8"/><path d="M14 6h6v6"/>',
  trenddown: '<path d="M4 8l6 6 4-4 6 8"/><path d="M14 18h6v-6"/>',
  pen: '<path d="M13 5l6 6M4 20l3.5-.8L19 8l-6-6L7.5 13.2 4 20z"/>',
  leaf: '<path d="M5 19c8-1 13-8 14-15-8 1-14 7-14 15z"/><path d="M5 19c3-5 8-9 14-11"/>',
  orange: '<circle cx="12" cy="13" r="6"/><path d="M12 7c0-2 1.5-4 4-4-1 2-1 3-1 4"/><path d="M12 7c-1.2-1.6-3-2.4-4.5-2"/>'
};

function icon(name, size) {
  size = size || 22;
  const d = ICONS[name] || ICONS.star || ICONS.check;
  return '<svg class="ico" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>";
}

function iconTile(name, tone, size) {
  return '<span class="icon-tile tone-' + (tone || "pink") + '">' + icon(name, size || 22) + "</span>";
}

function langToggleHtml() {
  const lang = getLang();
  return '<div class="lang-toggle" role="group" aria-label="' + t("langAria") + '">' +
    '<button type="button" data-lang="ms" class="' + (lang === "ms" ? "on" : "") + '">BM</button>' +
    '<button type="button" data-lang="en" class="' + (lang === "en" ? "on" : "") + '">EN</button></div>';
}

function greetingWord(now) {
  const h = (typeof klParts === "function") ? klParts(now || new Date()).hour : (now || new Date()).getHours();
  if (h < 12) return t("goodMorning");
  if (h < 15) return t("goodNoon");
  if (h < 19) return t("goodEvening");
  return t("goodNight");
}

function menuIconName(item) {
  if (!item) return "rice";
  if (item.category === "tambahan") {
    const n = ((item.name || "") + " " + (item.nameEn || "") + " " + (item.code || "")).toLowerCase();
    if (/sawi|campur|sayur|vegetable|greens/.test(n)) return "leaf";
    if (/oren|orange|buah/.test(n)) return "orange";
    return "rice";
  }
  if (item.category === "grill") return "grill";
  if (item.protein === "ayam") return "chicken";
  if (item.protein === "ikan" || item.protein === "siakap") return "fish";
  return "rice";
}
function menuIconTone(item) {
  if (!item) return "yellow";
  if (item.category === "tambahan") {
    const n = ((item.name || "") + " " + (item.nameEn || "")).toLowerCase();
    if (/sawi|campur|sayur|vegetable|greens/.test(n)) return "green";
    if (/oren|orange|buah/.test(n)) return "peach";
    return "yellow";
  }
  if (item.category === "grill" || item.category === "frozen") return "green";
  if (item.category === "lauk") return item.protein === "ayam" ? "peach" : "blue";
  if (item.protein === "ayam") return "yellow";
  if (item.protein === "ikan") return "blue";
  return "peach";
}
function categoryLabel(cat) {
  const map = { set: t("setDaily"), grill: t("grill"), lauk: t("laukSahaja"), frozen: t("frozenCat"), tambahan: t("tambahan"), bayi: t("bayiCat"), package: t("package"), semua: t("all") };
  if (map[cat]) return map[cat];
  const cats = (typeof S === "function" && S() && Array.isArray(S().categories)) ? S().categories : [];
  const found = cats.find((c) => c && c.id === cat);
  if (found) {
    const lang = (typeof getLang === "function") ? getLang() : "ms";
    return (lang === "en" && found.nameEn) ? found.nameEn : (found.name || cat);
  }
  return cat;
}

function categoryHeadingHtml(cat) {
  const head = '<div class="group-h">' + escapeHtml(categoryLabel(cat)) + "</div>";
  const desc = categoryDesc(cat);
  if (!desc) return head;
  return '<div class="group-h has-desc">' + escapeHtml(categoryLabel(cat)) + "</div>" +
    '<div class="group-desc">' + escapeHtml(desc) + "</div>";
}
function categoryDesc(cat) {
  const cats = (typeof S === "function" && S() && Array.isArray(S().categories)) ? S().categories : [];
  const found = cats.find((c) => c && c.id === cat);
  if (!found) return "";
  const lang = (typeof getLang === "function") ? getLang() : "ms";
  const bm = typeof found.desc === "string" ? found.desc.trim() : "";
  const enRaw = found.desc_en || found.descEn || "";
  const en = typeof enRaw === "string" ? enRaw.trim() : "";
  return lang === "en" ? (en || bm) : bm;
}

function paidStatus(order) {
  if (!order) return false;
  if (order.paid === true || (order.payments && order.payments.length && Number(order.balance) === 0)) return true;
  const paidStages = { payment_confirmed: 1, ready: 1, rider_collect: 1, on_the_way: 1, done: 1 };
  const st = (typeof canonicalStatus === "function") ? canonicalStatus(order.status) : order.status;
  return !!paidStages[st];
}
function orderBalance(order) {
  /* Nothing is billed before the quote, and a cancelled order owes nothing. */
  if (typeof isCancelled === "function" && isCancelled(order)) return 0;
  if (typeof isQuotePending === "function" && isQuotePending(order)) return 0;
  if (order.balance != null && order.balance !== "") return Number(order.balance);
  return paidStatus(order) ? 0 : orderTotal(order);
}
function customerPaymentDue(order) {
  if (!order) return 0;
  if (typeof isCancelled === "function" && isCancelled(order)) return 0;
  if (typeof isQuotePending === "function" && isQuotePending(order)) return 0;
  if (order.balance != null && order.balance !== "") {
    const n = Number(order.balance);
    return Number.isFinite(n) ? Math.max(0, n) : 0;
  }
  if (typeof paidStatus === "function" && paidStatus(order)) return 0;
  const total = typeof orderTotal === "function" ? orderTotal(order) : 0;
  const paidAmt = (order.payments || []).reduce(function (n, p) { return n + (Number(p.amount) || 0); }, 0);
  return Math.max(0, total - paidAmt);
}
function showCustomerPayBox(order) {
  if (!order) return false;
  if (typeof isCancelled === "function" && isCancelled(order)) return false;
  if (typeof isQuotePending === "function" && isQuotePending(order)) return false;
  if (customerPaymentDue(order) > 0) return true;
  const st = (typeof canonicalStatus === "function") ? canonicalStatus(order.status) : order.status;
  return st === "awaiting_payment" && !(typeof paidStatus === "function" && paidStatus(order));
}
function monthKey(d) {
  const x = d instanceof Date ? d : new Date(d);
  return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0");
}

function bindLangToggle(onChange) {
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-lang]");
    if (!b) return;
    setLang(b.getAttribute("data-lang"));
    if (onChange) onChange();
  });
}

function openUiSheet(id) {
  const sh = document.getElementById(id);
  const ov = document.getElementById("overlay");
  if (!sh) return;
  if (ov) { ov.hidden = false; window.requestAnimationFrame(() => ov.classList.add("open")); }
  sh.classList.add("open");
  sh.setAttribute("aria-hidden", "false");
}
function closeUiSheets() {
  document.querySelectorAll(".sheet").forEach((s) => { s.classList.remove("open"); s.setAttribute("aria-hidden", "true"); });
  if (typeof DateCal !== "undefined" && DateCal.isOpen && DateCal.isOpen()) DateCal.close();
  const ov = document.getElementById("overlay");
  if (ov) {
    ov.classList.remove("open");
    setTimeout(() => {
      if (!document.querySelector(".sheet.open") && !document.querySelector(".drawer.open") && !(typeof DateCal !== "undefined" && DateCal.isOpen && DateCal.isOpen())) {
        ov.hidden = true;
      }
    }, 250);
  }
}

function paymentAssets(pay) {
  pay = pay || ((typeof S === "function" && S().payment) || {}) || {};
  return {
    qrCard: pay.qrCard || pay.qrImage || "duitnow-card.png",
    qrImage: pay.qrImage || pay.qrCard || "duitnow-qr.png",
    bankCard: pay.bankCard || "bank-card.png",
    accountNo: pay.accountNo || "5521 8962 9198",
    bank: pay.bank || "Maybank Bhd",
    accountName: pay.accountName || "Selera Lemuni Cafe",
    regNo: pay.regNo || "PG0578768-X"
  };
}

function paymentDisplayHtml(opts) {
  opts = opts || {};
  const p = paymentAssets(opts.payment);
  const esc = (typeof escapeHtml === "function") ? escapeHtml : (s) => String(s == null ? "" : s);
  const acc = p.accountNo;
  const title = opts.title != null ? opts.title : "";
  const hint = opts.hint != null ? opts.hint : "";
  const showMeta = opts.meta !== false;
  return '<div class="pay-box">' +
    (title ? '<strong class="pay-title">' + title + "</strong>" : "") +
    '<div class="pay-visuals">' +
      '<div class="pay-qr-wrap">' +
        '<img class="pay-qr" id="' + (opts.qrId || "") + '" src="' + p.qrCard + '" alt="QR DuitNow ' + esc(p.accountName) + '" />' +
        '<a class="btn-ghost pay-dl" href="' + p.qrImage + '" download="selera-lemuni-duitnow-qr.png">' + t("downloadQr") + "</a>" +
      "</div>" +
    "</div>" +
    (showMeta ? '<div class="pay-meta">' + esc(p.bank) + "<br><strong>" + esc(acc) + "</strong><br>" + esc(p.accountName) + " (" + esc(p.regNo) + ")</div>" : "") +
    (hint ? '<p class="hint">' + hint + "</p>" : "") +
  "</div>";
}

/* ---- error text helpers (server messages are English; show BM/EN) ---- */
function slcErrMsg(err) { return String((err && err.message) || err || ""); }
function slcIsAuthError(err) {
  const m = slcErrMsg(err);
  if (err && (err.status === 401 || err.code === "42501" || err.code === "PGRST301")) return true;
  return /not signed in|owner session required|no tenant|jwt|permission denied for (function|table)|auth session missing|invalid (refresh )?token|session expired|\b401\b/i.test(m);
}
/* Grant / RLS refusal (session may still be valid): never a reason to sign the owner out by itself. */
function slcIsPermError(err) {
  if (err && err.code === "42501") return true;
  return /permission denied for (function|table)|no tenant/i.test(slcErrMsg(err));
}
function slcErrText(err) {
  const m = slcErrMsg(err);
  if (slcIsPermError(err)) return t("errPermission");
  if (slcIsAuthError(err)) return t("errSession");
  const lock = m.match(/books locked through (\d{4}-\d{2}-\d{2})/i);
  if (lock) return t("errBooksLocked", { date: lock[1].split("-").reverse().join("/") });
  const map = [
    [/invalid payment date/i, "errPayDate"],
    [/delivery fee required/i, "errFeeRequired"], [/send the quote first/i, "errQuoteFirst"],
    [/cannot revert to quote/i, "errRevertQuote"], [/order is cancelled/i, "errOrderCancelled"],
    [/use slc_owner_cancel_order/i, "errUseCancel"], [/reason required/i, "errReasonRequired"],
    [/reason too long/i, "errReasonLong"],
    [/items can only be edited/i, "errItemsLocked"], [/only set orders can be edited/i, "errItemsSetOnly"],
    [/order already paid/i, "errAlreadyPaid"], [/too many items/i, "errTooManyItems"], [/order not found/i, "errOrderNotFound"],
    [/not allowed/i, "errNotAllowed"], [/invalid item/i, "errInvalidItem"], [/item not available/i, "errItemUnavailable"],
    [/delivery location required|invalid delivery location/i, "errLocationRequired"], [/delivery address required/i, "errAddress"],
    [/date not available|invalid date|invalid package date/i, "errDateUnavailable"], [/delivery time/i, "errSlotUnavailable"],
    [/cart is empty|pick at least/i, "errCartEmpty"], [/item name required/i, "errItemName"], [/name required/i, "errNameInvalid"],
    [/valid phone/i, "errPhoneInvalid"], [/invalid quantity/i, "errQty"], [/invalid price/i, "errPrice"],
    [/too many orders/i, "errTooMany"], [/cafe is busy/i, "errBusy"], [/too far/i, "errTooFar"],
    [/failed to fetch|networkerror|load failed|network request failed/i, "errNetwork"]
  ];
  for (let i = 0; i < map.length; i++) if (map[i][0].test(m)) return t(map[i][1]);
  return t("errGeneric") + (m ? " (" + m.slice(0, 90) + ")" : "");
}

/* Rider link expiry for people: "Rabu, 09/12/2026 · 11.59 malam" / "Wednesday, 09/12/2026 · 11.59 pm".
   expires_at is midnight MYT (00:00) -> shown as the day before, 11.59 pm. Any other time: the real time, 12-hour,
   same words as cutoffTimeLabel (pagi <12, tengah hari <14, petang <19, malam). Display only; the stored value is unchanged.
   lang "ms" is always BM (WhatsApp text); "en" follows formatDateMy (the page language). */
function riderExpiryLabel(iso, lang) {
  if (!iso) return "";
  const ms = new Date(iso).getTime();
  if (!isFinite(ms)) return "";
  lang = lang || ((typeof getLang === "function") ? getLang() : "ms");
  let p = klParts(new Date(ms));
  if (p.hour === 0 && p.minute === 0) p = klParts(new Date(ms - 60000));
  const dIso = p.year + "-" + pad2(p.month) + "-" + pad2(p.day);
  const dateTxt = lang === "en" ? formatDateMy(dIso) : waDayDateMs(dIso);
  const h = p.hour, h12 = (h % 12) || 12, mm = pad2(p.minute);
  const word = lang === "en" ? (h < 12 ? "am" : "pm") : (h < 12 ? "pagi" : (h < 14 ? "tengah hari" : (h < 19 ? "petang" : "malam")));
  return dateTxt + " · " + h12 + "." + mm + " " + word;
}

function showAppToast(msg, ms) {
  let el = document.getElementById("slcToast");
  if (!el) {
    el = document.createElement("div");
    el.id = "slcToast";
    el.className = "slc-toast";
    el.setAttribute("role", "status");
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(showAppToast._t);
  const cart = document.getElementById("cartBar");
  const lift = cart && !cart.classList.contains("hidden") ? "88px" : "24px";
  el.style.bottom = "calc(" + lift + " + var(--safe-b, 0px))";
  showAppToast._t = setTimeout(() => el.classList.remove("show"), ms || 2000);
}

function slcCloseTopOverlay() {
  const viewer = document.getElementById("proofViewer");
  if (viewer && viewer.classList.contains("open")) {
    if (typeof closeProofViewer === "function") closeProofViewer();
    else viewer.classList.remove("open");
    return true;
  }
  const modal = document.querySelector(".modal.open");
  if (modal) {
    modal.classList.remove("open");
    return true;
  }
  if (typeof DateCal !== "undefined" && DateCal.isOpen && DateCal.isOpen()) {
    DateCal.close();
    return true;
  }
  if (document.querySelector(".sheet.open")) {
    closeUiSheets();
    return true;
  }
  const drawer = document.getElementById("drawer");
  if (drawer && drawer.classList.contains("open")) {
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    const ov = document.getElementById("overlay");
    if (ov) {
      ov.classList.remove("open");
      if (!document.querySelector(".sheet.open")) ov.hidden = true;
    }
    return true;
  }
  return false;
}

/* True while the person is in the middle of something a reload would wipe: an open sheet / modal /
   date picker / proof viewer, a focused field, or a page-specific form (window.slcPageBusy). */
function slcUiBusy() {
  try {
    if (document.querySelector(".sheet.open, .modal.open")) return true;
    const viewer = document.getElementById("proofViewer");
    if (viewer && viewer.classList.contains("open")) return true;
    if (typeof DateCal !== "undefined" && DateCal.isOpen && DateCal.isOpen()) return true;
    const a = document.activeElement;
    if (a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) && a.type !== "button" && a.type !== "submit") return true;
    if (typeof window.slcPageBusy === "function" && window.slcPageBusy()) return true;
  } catch (e) { return true; }
  return false;
}

/* Service worker: register + check for updates when the app comes back. A new version reloads the page
   only while it is visible and not busy (checked every 3 s and on becoming visible) — never in the
   background, never over a half-filled form. First install (no previous controller) never reloads. */
function slcSwInit() {
  if (!("serviceWorker" in navigator)) return;
  const sw = navigator.serviceWorker;
  const hadController = !!sw.controller;
  let pending = false, timer = null;
  const update = (reg) => { try { if (reg && reg.update) reg.update(); } catch (e) {} };
  const tryReload = () => {
    if (!pending || window.__slcSwReloaded) return;
    if (document.visibilityState !== "visible" || slcUiBusy()) return;
    window.__slcSwReloaded = true;
    if (timer) clearInterval(timer);
    try { window.location.reload(); } catch (e) {}
  };
  window.slcSwPending = () => pending;
  sw.addEventListener("controllerchange", () => {
    if (!hadController || pending) return;
    pending = true;
    tryReload();
    if (!window.__slcSwReloaded) timer = setInterval(tryReload, 3000);
  });
  const reg = () => sw.register("sw.js", { updateViaCache: "none" }).then(update).catch(() => {});
  if (document.readyState === "complete") reg(); else window.addEventListener("load", reg);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    tryReload();
    try { sw.getRegistration().then(update); } catch (e) {}
  });
}

function installBackTrap(opts) {
  opts = opts || {};
  if (installBackTrap._on) return;
  installBackTrap._on = true;
  let exitArmedAt = 0;
  let allowLeave = false;
  const EXIT_MS = 2000;

  function armGuard() {
    try { window.history.pushState.call(window.history, { slcBack: 1 }, "", window.location.href); } catch (e) {}
  }

  function onPop() {
    if (typeof opts.closeTop === "function" ? opts.closeTop() : slcCloseTopOverlay()) {
      exitArmedAt = 0;
      allowLeave = false;
      armGuard();
      return;
    }
    if (typeof opts.isMain === "function" && !opts.isMain()) {
      if (typeof opts.goMain === "function") opts.goMain();
      exitArmedAt = 0;
      allowLeave = false;
      armGuard();
      return;
    }
    const now = Date.now();
    if (allowLeave || (exitArmedAt && now - exitArmedAt < EXIT_MS)) {
      allowLeave = true;
      try { window.history.back.call(window.history); } catch (e) {}
      return;
    }
    exitArmedAt = now;
    allowLeave = false;
    showAppToast(t("backToast"));
    armGuard();
  }

  window.addEventListener("popstate", onPop);
  armGuard();
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) armGuard();
  });
}


function receiptDayDate(iso) {
  if (!iso) return "";
  if (typeof parseISODate !== "function" || typeof pad2 !== "function") return String(iso);
  const d = parseISODate(iso);
  const en = typeof getLang === "function" && getLang() === "en";
  const days = en
    ? ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
    : ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];
  return days[d.getDay()] + " - " + pad2(d.getDate()) + "/" + pad2(d.getMonth() + 1) + "/" + String(d.getFullYear()).slice(-2);
}

function receiptBrandLine() {
  const s = (typeof S === "function" ? S() : (typeof CONFIG !== "undefined" ? CONFIG : {})) || {};
  const pay = s.payment || {};
  const reg = (pay.regNo || "").trim();
  return reg ? ("Com.Reg.No " + reg) : "";
}

function applyPrintPage(kind) {
  const isDo = kind === "do";
  document.documentElement.classList.toggle("print-do", isDo);
  let el = document.getElementById("receiptPrintPage");
  if (!isDo) {
    if (el) el.textContent = "";
    return;
  }
  if (!el) {
    el = document.createElement("style");
    el.id = "receiptPrintPage";
    document.head.appendChild(el);
  }
  /* 4x6 page so Canon Print Service "4x6 Bordered" does not centre an 88x126 page.
     Content area is the top-left 88x126mm (right 13.6mm + bottom 26.4mm stay blank).
     Long DOs break onto another 4x6 page with the same box. Do not centre the box (v43). */
  el.textContent = "@media print { @page { size: 4in 6in; margin: 0 13.6mm 26.4mm 0; } }";
}
function applyReceiptPrintPage(size) {
  applyPrintPage(size === "do" ? "do" : "a4");
}
function deliveryOrderNo(order) {
  const raw = String((order && (order.receiptNo || order.id)) || "").trim();
  if (!raw || raw === "—") return "DO-—";
  if (/^SLC-/i.test(raw)) return raw.replace(/^SLC-/i, "DO-");
  if (/^DO-/i.test(raw)) return raw;
  return "DO-" + raw;
}
/* v97: file names follow the document number (Save as PDF uses document.title; PNG uses a.download).
   docFileName: SLC-2612-0114 / DO-2612-0114; no number -> old generic name.
   printAs(name): title = name while the print dialog is open; window.__printTitle stops
   setAppTitle() (owner/track chrome) from overwriting it. Restore on afterprint / focus /
   tab visible, never earlier than 2s after printAs (Android print does not block), 60s backstop. */
function safeFileName(s) {
  return String(s == null ? "" : s).replace(/[^\p{L}\p{N}\- ()]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 120);
}
function docFileName(order, kind) {
  const isDo = kind === "do";
  const rno = String((order && order.receiptNo) || "").trim();
  const name = /\d/.test(rno) ? safeFileName(isDo ? deliveryOrderNo(order) : rno) : "";
  return name || (isDo ? "do-selera-lemuni" : "resit-selera-lemuni");
}
function packFileName(kind, iso, orders) {
  const list = orders || [];
  if (list.length === 1) return docFileName(list[0], kind === "rk" ? "a4" : "do");
  const d = String(iso || (typeof todayISO === "function" ? todayISO() : "")).split("-");
  const date = d.length === 3 ? d[2] + "-" + d[1] + "-" + d[0] : "";
  return safeFileName(t(kind === "rk" ? "packFileRk" : "packFileDo", { date: date, n: list.length }));
}
const PRINT_TITLE_MIN_MS = 2000, PRINT_TITLE_MAX_MS = 60000;
let printTitleState = null;
function setAppTitle(title) {
  if (window.__printTitle) { window.__printTitleBase = title; return; }
  document.title = title;
}
function setPrintName(name) { window.__printName = name ? safeFileName(name) : ""; }
function startPrintTitle(name) {
  const n = safeFileName(name);
  if (!n) return false;
  if (!window.__printTitle) window.__printTitleBase = document.title;
  if (printTitleState) clearTimeout(printTitleState.max);
  window.__printTitle = n;
  document.title = n;
  printTitleState = { since: Date.now(), wait: 0, max: setTimeout(function () { restorePrintTitle(true); }, PRINT_TITLE_MAX_MS) };
  return true;
}
function restorePrintTitle(force) {
  const st = printTitleState;
  if (!st || !window.__printTitle) return;
  const left = PRINT_TITLE_MIN_MS - (Date.now() - st.since);
  if (!force && left > 0) {
    if (!st.wait) st.wait = setTimeout(function () { st.wait = 0; restorePrintTitle(); }, left);
    return;
  }
  clearTimeout(st.max); if (st.wait) clearTimeout(st.wait);
  printTitleState = null;
  window.__printTitle = "";
  document.title = window.__printTitleBase || document.title;
}
function printAs(name) {
  startPrintTitle(name);
  window.print();
}
if (typeof window !== "undefined" && !window.__printTitleBound) {
  window.__printTitleBound = true;
  window.addEventListener("beforeprint", function () { if (!window.__printTitle && window.__printName) startPrintTitle(window.__printName); });
  window.addEventListener("afterprint", function () { restorePrintTitle(); });
  window.addEventListener("focus", function () { restorePrintTitle(); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") restorePrintTitle(); });
}
function orderNoteText(order) {
  if (!order) return "";
  return String(order.notes || order.note || "").trim();
}
function doRoomValue(order) {
  if (typeof orderRoomValue === "function") {
    const v = orderRoomValue(order);
    if (v) return v;
  }
  const payload = order && order.payload;
  const fromPayload = (typeof normalizeRoomValue === "function")
    ? normalizeRoomValue(payload && (payload.room || payload.roomNo))
    : String((payload && (payload.room || payload.roomNo)) || "").trim();
  return fromPayload || "";
}
async function ensureHtml2Canvas() {
  if (window.html2canvas) return;
  await new Promise(function (resolve, reject) {
    const sc = document.createElement("script");
    sc.src = "https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js";
    sc.onload = resolve; sc.onerror = reject; document.head.appendChild(sc);
  });
}
async function receiptPaperCanvas(paper, kind) {
  await ensureHtml2Canvas();
  const scale = kind === "do" ? 3.125 : 2;
  const prev = paper.style.boxShadow;
  paper.style.boxShadow = "none";
  try {
    return await html2canvas(paper, { backgroundColor: "#ffffff", scale: scale, useCORS: true });
  } finally {
    paper.style.boxShadow = prev;
  }
}
async function sharePaperFile(order, paper, kind) {
  const canvas = await receiptPaperCanvas(paper, kind);
  const blob = await new Promise(function (resolve) { canvas.toBlob(resolve, "image/png"); });
  if (!blob) throw new Error("no-image");
  const isDo = kind === "do";
  const no = isDo ? deliveryOrderNo(order) : ((order && order.receiptNo) || "");
  const file = new File([blob], docFileName(order, isDo ? "do" : "a4") + ".png", { type: "image/png" });
  const lead = typeof t === "function" ? t(isDo ? "shareDoLead" : "shareReceiptLead") : (isDo ? "DO" : "Resit");
  const text = lead + " " + no + " — " + (((typeof S === "function" && S().cafeName) || "Selera Lemuni Cafe"));
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    await navigator.share({ files: [file], title: text, text: text });
    return true;
  }
  return false;
}
async function shareReceiptFile(order, paper, size) {
  return sharePaperFile(order, paper, size === "do" ? "do" : "a4");
}

/* Numbers and text shared by the A4 receipt and the small (88x126mm) receipt,
   so both always show the same lines, fee, total and paid status. */
function receiptModel(order) {
  const tt = (k, d) => (typeof t === "function" ? t(k) : d);
  const s = (typeof S === "function" ? S() : (typeof CONFIG !== "undefined" ? CONFIG : {})) || {};
  const food = (typeof foodTotal === "function") ? foodTotal(order) : 0;
  const fee = (typeof lalamoveTotal === "function") ? lalamoveTotal(order) : 0;
  const total = (typeof orderTotal === "function") ? orderTotal(order) : (food + fee);
  const dates = (typeof orderDates === "function") ? orderDates(order) : (order.date ? [order.date] : []);
  const dayDate = dates.length
    ? receiptDayDate(dates[0]) + (dates.length > 1 ? " – " + receiptDayDate(dates[dates.length - 1]) : "")
    : (typeof todayISO === "function" ? receiptDayDate(todayISO()) : "");
  const lines = (order.mode === "package")
    ? (order.days || []).map((d) => ({ menu: packageDayLabel(d), sub: "", qty: 1, unit: s.packagePrice, total: s.packagePrice }))
    : sortedOrderLines(order.items).map((l) => {
        const extra = (typeof itemOptsAndNoteText === "function")
          ? itemOptsAndNoteText(l)
          : ((typeof optsText === "function") ? optsText(l.opts, typeof menuById === "function" ? menuById(l.id) : null) : "");
        const unit = l.price != null ? l.price : l.unit_price;
        const tot = typeof lineTotal === "function" ? lineTotal(l) : (Number(unit) || 0) * (Number(l.qty) || 1);
        return { menu: (typeof itemDisplayName === "function" ? itemDisplayName(l) : (l.name || "")), sub: extra, qty: l.qty, unit: unit, total: tot };
      });
  const paid = typeof paidStatus === "function" ? paidStatus(order) : !!order.paid;
  const isDel = (typeof isDeliveryOnly === "function" && isDeliveryOnly()) || order.type === "delivery";
  let address = "", room = "";
  if (order.address || order.room) {
    const split = (typeof parseRoomFromAddress === "function") ? parseRoomFromAddress(order.address || "") : { address: order.address || "", room: "" };
    const r = (typeof orderRoomValue === "function") ? orderRoomValue(order) : (order.room || split.room || "");
    address = split.address || "";
    if (r) room = (typeof formatRoomLabel === "function") ? formatRoomLabel(r) : ("Bilik: " + r);
  }
  return {
    s: s, food: food, fee: fee, total: total, dayDate: dayDate, lines: lines, paid: paid,
    showFee: !!(isDel && (fee > 0 || (order.distanceKm != null && order.distanceKm !== ""))),
    feeLabel: typeof deliveryChargeLabel === "function" ? deliveryChargeLabel(order) : "Caj hantar",
    statusLabel: tt("receiptStatus", "Status") + ": " + (paid ? tt("receiptPaid", "Dibayar") : tt("receiptUnpaid", "Belum bayar")),
    brand: receiptBrandLine(),
    thanks: tt("receiptThanks", "THANK YOU FOR YOUR LOVE AND SUPPORT!"),
    signoff: tt("receiptSignoff", "~Kak Nur"),
    name: order.name || "", phone: order.phone || "", address: address, room: room,
    receiptNo: order.receiptNo || "—"
  };
}
const RECEIPT_HEART_SVG = '<svg class="r-heart" viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M12.1 21.35l-1.1-1.01C5.14 15.24 2 12.39 2 8.9 2 6.1 4.24 4 7.05 4c1.74 0 3.41.81 4.45 2.09C12.54 4.81 14.21 4 15.95 4 18.76 4 21 6.1 21 8.9c0 3.49-3.14 6.34-8.9 11.44l-1 1.01z"/></svg>';
function receiptTotalsHtml(m) {
  const tt = (k, d) => (typeof t === "function" ? t(k) : d);
  let totals = '<div class="r-tot-row"><span>' + escapeHtml(tt("receiptSubtotal", "Subtotal")) + "</span><span>" + money(m.food) + "</span></div>";
  if (m.showFee) totals += '<div class="r-tot-row"><span>' + escapeHtml(m.feeLabel) + "</span><span>" + money(m.fee) + "</span></div>";
  totals += '<div class="r-tot-row grand"><span>' + escapeHtml(tt("receiptTotal", "Jumlah")) + "</span><span>" + money(m.total) + "</span></div>";
  return totals;
}
function receiptRowsHtml(m, optCls) {
  return m.lines.map((l) =>
    "<tr><td>" + escapeHtml(String(l.menu)) + (l.sub ? '<div class="' + optCls + '">' + escapeHtml(l.sub) + "</div>" : "") +
    '</td><td class="num">' + escapeHtml(String(l.qty)) +
    '</td><td class="num">' + money(l.unit) + '</td><td class="num">' + money(l.total) + "</td></tr>"
  ).join("");
}
function receiptThanksHtml(m) {
  return '<p class="r-thanks">' +
    '<span class="r-thanks-line">' + escapeHtml(m.thanks) + "</span>" + RECEIPT_HEART_SVG +
    '<span class="r-sign">' + escapeHtml(m.signoff) + "</span></p>";
}

function receiptPaperHtml(order) {
  if (!order) return '<p class="hint">' + (typeof t === "function" ? t("orderNotFound") : "Pesanan tidak dijumpai.") + "</p>";
  const m = receiptModel(order);
  const s = m.s;
  const rows = receiptRowsHtml(m, "r-opt");
  let billed = escapeHtml(m.name);
  if (m.address) billed += "<br>" + escapeHtml(m.address);
  if (m.room) billed += "<br>" + escapeHtml(m.room);
  if (m.phone) billed += "<br>" + escapeHtml(m.phone);
  return '<div class="receipt-paper" id="receiptPaper">' +
    '<header class="r-head">' +
      '<img class="r-logo" src="' + escapeHtml(s.logo || "logo.png") + '" alt="' + escapeHtml(s.cafeName || "Selera Lemuni Cafe") + '" />' +
      (m.brand ? '<p class="r-reg">' + escapeHtml(m.brand) + "</p>" : "") +
      '<h1 class="r-title">' + escapeHtml(typeof t === "function" ? t("receiptTitle") : "Receipt") + "</h1>" +
    "</header>" +
    '<div class="receipt-grid"><div><h4>' + escapeHtml(typeof t === "function" ? t("billedTo") : "Billed to") + "</h4><p>" + billed + "</p></div>" +
    '<div class="r-meta"><h4>' + escapeHtml(typeof t === "function" ? t("receiptNoLabel") : "RECEIPT NO:") + "</h4><p>" + escapeHtml(m.receiptNo) + "</p>" +
    "<h4>" + escapeHtml(typeof t === "function" ? t("dayDate") : "Day / Date") + "</h4><p>" + escapeHtml(m.dayDate) + "</p></div></div>" +
    '<table class="r-table"><thead><tr><th>' + escapeHtml(typeof t === "function" ? t("colMenu") : "Menu") + '</th><th class="num">' + escapeHtml(typeof t === "function" ? t("colQty") : "Qty") + '</th><th class="num">' + escapeHtml(typeof t === "function" ? t("colUnit") : "Unit") + '</th><th class="num">' + escapeHtml(typeof t === "function" ? t("colTotal") : "Total") + "</th></tr></thead><tbody>" +
    (rows || '<tr><td colspan="4">—</td></tr>') + "</tbody></table>" +
    '<div class="r-end"><div class="r-totals">' + receiptTotalsHtml(m) + "</div>" +
    '<p class="r-status">' + escapeHtml(m.statusLabel) + "</p>" +
    receiptThanksHtml(m) + "</div>" +
  "</div>";
}

/* Small receipt: same 88x126mm box and print path as the DO (applyPrintPage("do")),
   in the receipt colours. Long receipts flow onto the next 4x6 page. */
function receiptSmallHtml(order) {
  if (!order) return '<p class="hint">' + (typeof t === "function" ? t("orderNotFound") : "Pesanan tidak dijumpai.") + "</p>";
  const tt = (k, d) => (typeof t === "function" ? t(k) : d);
  const m = receiptModel(order);
  const s = m.s;
  let to = '<p class="rk-name">' + escapeHtml(m.name) + "</p>";
  if (m.phone) to += "<p>" + escapeHtml(m.phone) + "</p>";
  if (m.address) to += "<p>" + escapeHtml(m.address) + "</p>";
  if (m.room) to += "<p>" + escapeHtml(m.room) + "</p>";
  const rows = receiptRowsHtml(m, "rk-opt");
  return '<div class="do-paper rk-paper" data-oid="' + escapeHtml(String(order.id || "")) + '">' +
    '<header class="rk-head">' +
      '<img class="rk-logo" src="' + escapeHtml(s.logo || "logo.png") + '" alt="' + escapeHtml(s.cafeName || "Selera Lemuni Cafe") + '" />' +
      '<div class="rk-head-txt"><h1 class="rk-title">' + escapeHtml(tt("receiptTitle", "Resit")) + "</h1>" +
      (m.brand ? '<p class="rk-reg">' + escapeHtml(m.brand) + "</p>" : "") + "</div>" +
    "</header>" +
    '<div class="rk-meta"><div><h4>' + escapeHtml(tt("receiptNoLabel", "NO RESIT:")) + "</h4><p>" + escapeHtml(m.receiptNo) + "</p></div>" +
    '<div class="rk-meta-right"><h4>' + escapeHtml(tt("dayDate", "Hari / Tarikh")) + "</h4><p>" + escapeHtml(m.dayDate) + "</p></div></div>" +
    '<section class="rk-to"><h4>' + escapeHtml(tt("billedTo", "Kepada")) + "</h4>" + to + "</section>" +
    '<table class="rk-table"><thead><tr><th>' + escapeHtml(tt("colMenu", "Item")) + '</th><th class="num">' + escapeHtml(tt("colQty", "Ktt")) + '</th><th class="num">' + escapeHtml(tt("colUnit", "Unit")) + '</th><th class="num">' + escapeHtml(tt("colTotal", "Jumlah")) + "</th></tr></thead><tbody>" +
    (rows || '<tr><td colspan="4">—</td></tr>') + "</tbody></table>" +
    '<div class="rk-end"><div class="r-totals rk-totals">' + receiptTotalsHtml(m) + "</div>" +
    '<p class="rk-status">' + escapeHtml(m.statusLabel) + "</p>" +
    receiptThanksHtml(m) + "</div>" +
  "</div>";
}

function deliveryOrderHtml(order) {
  if (!order) return '<p class="hint">' + (typeof t === "function" ? t("orderNotFound") : "Pesanan tidak dijumpai.") + "</p>";
  const s = (typeof S === "function" ? S() : (typeof CONFIG !== "undefined" ? CONFIG : {})) || {};
  const cafe = s.cafeName || "Selera Lemuni Cafe";
  const dates = (typeof orderDates === "function") ? orderDates(order) : (order.date ? [order.date] : []);
  const dayDate = dates.length
    ? receiptDayDate(dates[0]) + (dates.length > 1 ? " – " + receiptDayDate(dates[dates.length - 1]) : "")
    : (typeof todayISO === "function" ? receiptDayDate(todayISO()) : "");
  const slot = (typeof slotById === "function") ? slotById(order.slot) : null;
  const slotTxt = slot ? ((typeof slotLabel === "function") ? slotLabel(slot) : (slot.label || "")) : "";
  const foodLines = (order.mode === "package")
    ? (order.days || []).map((d) => ({ menu: packageDayLabel(d), sub: "", qty: 1 }))
    : sortedOrderLines(order.items).map((l) => {
        const extra = (typeof itemOptsAndNoteText === "function")
          ? itemOptsAndNoteText(l)
          : ((typeof optsText === "function") ? optsText(l.opts, typeof menuById === "function" ? menuById(l.id) : null) : "");
        return { menu: (typeof itemDisplayName === "function" ? itemDisplayName(l) : (l.name || "")), sub: extra, qty: l.qty };
      });
  const rows = foodLines.map((l) =>
    "<tr><td>" + escapeHtml(String(l.menu)) + (l.sub ? '<div class="do-opt">' + escapeHtml(l.sub) + "</div>" : "") +
    '</td><td class="num">' + escapeHtml(String(l.qty == null ? "" : l.qty)) + "</td></tr>"
  ).join("");
  let addr = "";
  const split = (typeof parseRoomFromAddress === "function") ? parseRoomFromAddress(order.address || "") : { address: order.address || "", room: "" };
  if (split.address) addr = split.address;
  const room = (typeof doRoomValue === "function") ? doRoomValue(order) : (order.room || split.room || "");
  const roomLbl = room
    ? ((typeof formatRoomLabel === "function") ? formatRoomLabel(room) : (((typeof t === "function" ? t("roomShort") : "Bilik") + ": " + room)))
    : "";
  const note = (typeof orderNoteText === "function") ? orderNoteText(order) : String(order.notes || order.note || "").trim();
  let recv = '<p class="do-name">' + escapeHtml(order.name || "") + "</p>";
  if (order.phone) recv += '<p class="do-phone">' + escapeHtml(order.phone) + "</p>";
  if (addr) recv += '<p class="do-addr">' + escapeHtml(addr) + "</p>";
  if (roomLbl) recv += '<p class="do-room">' + escapeHtml(roomLbl) + "</p>";
  // v109: location note (addressParts.nota) under the address / room, only when the order has one.
  const locNote = (typeof orderLocationNote === "function") ? orderLocationNote(order) : "";
  if (locNote) recv += '<p class="do-locnote">' + escapeHtml((typeof t === "function" ? t("addrNota") : "Nota Lokasi") + ": " + locNote) + "</p>";
  return '<div class="do-paper" id="doPaper">' +
    '<header class="do-head"><h1>' + escapeHtml(typeof t === "function" ? t("deliveryOrderTitle") : "DELIVERY ORDER") + "</h1>" +
    '<p class="do-cafe">' + escapeHtml(cafe) + "</p></header>" +
    '<div class="do-meta"><div><h4>' + escapeHtml(typeof t === "function" ? t("doNoLabel") : "No. DO:") + "</h4><p>" + escapeHtml(deliveryOrderNo(order)) + "</p></div>" +
    '<div class="do-meta-right"><h4>' + escapeHtml(typeof t === "function" ? t("doDeliverDate") : "Tarikh hantar") + "</h4><p>" + escapeHtml(dayDate) + "</p>" +
    (slotTxt ? '<p class="do-slot">' + escapeHtml(slotTxt) + "</p>" : "") + "</div></div>" +
    '<section class="do-recv"><h4>' + escapeHtml(typeof t === "function" ? t("doRecipient") : "Penerima") + "</h4>" + recv + "</section>" +
    '<table class="do-table"><thead><tr><th>' + escapeHtml(typeof t === "function" ? t("doItems") : "Item") + '</th><th class="num">' + escapeHtml(typeof t === "function" ? t("colQty") : "Qty") + "</th></tr></thead><tbody>" +
    (rows || '<tr><td colspan="2">—</td></tr>') + "</tbody></table>" +
    (note ? '<p class="do-note"><strong>' + escapeHtml(typeof t === "function" ? t("noteShort") : "Nota") + ":</strong> " + escapeHtml(note) + "</p>" : "") +
  "</div>";
}

/* Shared option sheet for customer menu and owner manual form.
   onConfirm(opts, note) is called when the user taps Add.
   Chip values are always stored in BM. */
/* "Penyediaan" chips for items with paid add-ons: base choice (default) + one chip per add-on. */
/* Optional add-on (item.addonOptional === true, e.g. Scramble Eggs on the grilled items): no "Biasa" chip,
   nothing selected by default, tapping the selected chip again clears it. Heading "Tambahan" / "Add-ons". */
function addonOptional(item) { return !!(item && item.addonOptional === true); }
function addonChipsHtml(item) {
  if (typeof hasAddons !== "function" || !hasAddons(item)) return "";
  if (addonOptional(item)) {
    return "<label>" + t("tambahan") + "</label><div class='chips' id='optAddon' data-optional='1'>" +
      itemAddons(item).map((a) => '<button type="button" class="chip" data-v="' + escapeHtml(a.key) + '">' +
        escapeHtml(addonLabel(a) + " +" + money(Number(a.price))) + "</button>").join("") + "</div>";
  }
  const base = item.category === "frozen" ? t("addonBaseFrozen") : t("addonBaseNone");
  return "<label>" + optionGroupLabel("prep") + "</label><div class='chips' id='optAddon'>" +
    '<button type="button" class="chip on" data-v="">' + escapeHtml(base) + "</button>" +
    itemAddons(item).map((a) => '<button type="button" class="chip" data-v="' + escapeHtml(a.key) + '">' +
      escapeHtml(addonLabel(a) + " +" + money(Number(a.price))) + "</button>").join("") + "</div>";
}
function pickedAddons() {
  const el = document.getElementById("optAddon");
  const a = el && el.querySelector(".chip.on");
  const k = a ? a.getAttribute("data-v") : "";
  return k ? [k] : [];
}

/* Generic multi-pick option groups (min/max picks per group, e.g. Baby Food: choose 3 vegetables). */
function optionGroupsChipsHtml(item) {
  if (typeof hasOptionGroups !== "function" || !hasOptionGroups(item)) return "";
  return itemOptionGroups(item).map((g) => {
    const title = optionGroupTitle(g);
    const chips = g.options.map((o) =>
      '<button type="button" class="chip" data-v="' + escapeHtml(o.key) + '" aria-pressed="false">' +
      escapeHtml(optionChoiceLabel(o)) + "</button>"
    ).join("");
    return '<div class="opt-group-head"><label>' + escapeHtml(title) + '</label>' +
      '<span class="opt-group-count" data-og-count="' + escapeHtml(g.key) + '">0/' + g.max + '</span></div>' +
      '<div class="chips opt-group-chips" data-og-key="' + escapeHtml(g.key) + '" data-og-min="' + g.min + '" data-og-max="' + g.max + '">' +
      chips + "</div>";
  }).join("");
}
function pickedOptionGroups(item) {
  const out = {};
  if (typeof hasOptionGroups !== "function" || !hasOptionGroups(item)) return out;
  itemOptionGroups(item).forEach((g) => {
    const el = document.querySelector('.opt-group-chips[data-og-key="' + g.key.replace(/"/g, '\"') + '"]');
    const picked = el ? Array.from(el.querySelectorAll(".chip.on")).map((c) => c.getAttribute("data-v")).filter(Boolean) : [];
    out[g.key] = picked;
  });
  return out;
}
function optionGroupsValid(item) {
  if (typeof hasOptionGroups !== "function" || !hasOptionGroups(item)) return true;
  return itemOptionGroups(item).every((g) => {
    const el = document.querySelector('.opt-group-chips[data-og-key="' + g.key.replace(/"/g, '\"') + '"]');
    const n = el ? el.querySelectorAll(".chip.on").length : 0;
    return n >= g.min && n <= g.max;
  });
}
function syncOptionGroupsUi() {
  const groups = document.querySelectorAll(".opt-group-chips");
  let allOk = true;
  groups.forEach((el) => {
    const key = el.getAttribute("data-og-key") || "";
    const min = parseInt(el.getAttribute("data-og-min") || "0", 10) || 0;
    const max = parseInt(el.getAttribute("data-og-max") || "0", 10) || 0;
    const chips = Array.from(el.querySelectorAll(".chip"));
    const onCount = chips.filter((c) => c.classList.contains("on")).length;
    const ok = onCount >= min && (max <= 0 || onCount <= max);
    if (!ok) allOk = false;
    const badge = document.querySelector('[data-og-count="' + key.replace(/"/g, '\"') + '"]');
    if (badge) {
      badge.textContent = onCount + "/" + max;
      badge.classList.toggle("is-ok", ok);
    }
    const full = max > 0 && onCount >= max;
    chips.forEach((c) => {
      const isOn = c.classList.contains("on");
      const block = full && !isOn;
      c.disabled = block;
      c.classList.toggle("is-disabled", block);
      c.setAttribute("aria-pressed", String(isOn));
    });
  });
  const btn = document.getElementById("confirmAdd");
  if (btn && groups.length) {
    btn.disabled = !allOk;
    btn.setAttribute("aria-disabled", String(!allOk));
  }
}

function openOptionsSheet(item, onConfirm) {
  if (!item) return;
  const s = (typeof S === "function") ? S() : CONFIG;
  const cook = (typeof cookOptionsFor === "function") ? cookOptionsFor(item) : null;
  const title = (typeof itemDisplayName === "function") ? itemDisplayName(item) : item.name;
  const titleEl = document.getElementById("optTitle");
  if (titleEl) titleEl.textContent = title;
  const optDesc = (typeof itemDisplayDesc === "function" ? itemDisplayDesc(item) : (item.desc || "")).trim();
  let html = '<p class="hint">' + (optDesc ? escapeHtml(optDesc) + " · " : "") + money(item.price) + "</p>";
  if (item.hasNB && s.options && s.options.nb) {
    html += "<label>" + ((typeof optionGroupLabel === "function") ? optionGroupLabel("nb") : "Nasi / Bubur") + "</label><div class='chips' id='optNB'>" +
      s.options.nb.keys.map((k, i) => '<button type="button" class="chip' + (i === 0 ? " on" : "") + '" data-v="' + escapeHtml(k) + '">' + escapeHtml(k) + "</button>").join("") + "</div>";
  }
  if (cook && cook.keys) {
    html += "<label>" + ((typeof optionGroupLabel === "function") ? optionGroupLabel("cook") : "Cara masak") + "</label><div class='chips' id='optCook'>" +
      cook.keys.map((k, i) => '<button type="button" class="chip' + (i === 0 ? " on" : "") + '" data-v="' + escapeHtml(k) + '">' + escapeHtml(k) + "</button>").join("") + "</div>";
  }
  if (item.hasSayur && s.options && s.options.sayur) {
    html += "<label>" + ((typeof optionGroupLabel === "function") ? optionGroupLabel("sayur") : "Sayur") + "</label><div class='chips' id='optSayur'>" +
      s.options.sayur.keys.map((k, i) => '<button type="button" class="chip' + (i === 0 ? " on" : "") + '" data-v="' + escapeHtml(k) + '">' + escapeHtml(k) + "</button>").join("") + "</div>";
  }
  html += optionGroupsChipsHtml(item);
  html += addonChipsHtml(item);
  if (!(typeof itemNoNote === "function" && itemNoNote(item))) html += "<label>" + ((typeof t === "function") ? t("note") : "Nota") + '</label><textarea class="field" id="optNote" rows="2"></textarea>';
  html += '<button type="button" class="btn-primary" id="confirmAdd" style="width:100%;margin-top:12px">' + ((typeof t === "function") ? t("add") : "Tambah") + "</button>";
  const body = document.getElementById("optBody");
  if (body) body.innerHTML = html;
  syncOptionGroupsUi();
  if (typeof openUiSheet === "function") openUiSheet("optSheet");

  /* Bind chip selection and confirm */
  if (body) {
    body.onclick = function (e) {
      const chip = e.target.closest(".chip");
      if (chip && chip.parentElement) {
        chip.parentElement.querySelectorAll(".chip").forEach((c) => c.classList.remove("on"));
        chip.classList.add("on");
      }
      if (e.target.id === "confirmAdd") {
        if (!optionGroupsValid(item)) return;
        const pick = (id) => { const el = document.getElementById(id); const a = el && el.querySelector(".chip.on"); return a ? a.getAttribute("data-v") : ""; };
        const opts = {};
        if (item.hasNB) opts.nb = pick("optNB") || (s.options.nb && s.options.nb.defaults) || "";
        if (item.hasCook) opts.cook = pick("optCook") || (cook && cook.defaults) || "";
        if (item.hasSayur) opts.sayur = pick("optSayur") || (s.options.sayur && s.options.sayur.defaults) || "";
        if (typeof hasOptionGroups === "function" && hasOptionGroups(item)) opts.picks = pickedOptionGroups(item);
        if (typeof hasAddons === "function" && hasAddons(item)) opts.addons = pickedAddons();
        const note = (typeof itemNoNote === "function" && itemNoNote(item)) ? "" : ((document.getElementById("optNote") || {}).value || "");
        if (typeof onConfirm === "function") onConfirm(opts, note);
        if (typeof closeUiSheets === "function") closeUiSheets();
      }
    };
  }
}

/* Optional add-on chips: toggle on/off. Capture phase so the sheet's single-select chip handler does not re-select it. */
if (typeof document !== "undefined") {
  document.addEventListener("click", function (e) {
    const chip = e.target && e.target.closest ? e.target.closest("#optAddon[data-optional] .chip") : null;
    if (!chip) return;
    const wasOn = chip.classList.contains("on");
    chip.parentElement.querySelectorAll(".chip").forEach((c) => c.classList.remove("on"));
    if (!wasOn) chip.classList.add("on");
    chip.setAttribute("aria-pressed", String(!wasOn));
    e.stopPropagation();
  }, true);
  /* Multi-pick option group chips: toggle on/off up to data-og-max, sync counter & Confirm button. */
  document.addEventListener("click", function (e) {
    const chip = e.target && e.target.closest ? e.target.closest(".opt-group-chips .chip") : null;
    if (!chip) return;
    const grp = chip.closest(".opt-group-chips");
    if (!grp) return;
    const max = parseInt(grp.getAttribute("data-og-max") || "0", 10) || 0;
    const wasOn = chip.classList.contains("on");
    if (wasOn) {
      chip.classList.remove("on");
    } else {
      const onCount = grp.querySelectorAll(".chip.on").length;
      if (max > 0 && onCount >= max) {
        e.stopPropagation();
        return;
      }
      chip.classList.add("on");
    }
    syncOptionGroupsUi();
    e.stopPropagation();
  }, true);
}
