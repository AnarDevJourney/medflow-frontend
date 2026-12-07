import type { HelpTours } from "../topics";

// Bələdçi turların mətnləri (az). Hər addım ekranda bir sahəni göstərir.
const az: HelpTours = {
  start: {
    sidebar: {
      title: "Yan menyu",
      text: "Bütün bölmələr buradadır. Görünən bölmələr rolunuzdan asılıdır. Menyunu [ düyməsi ilə yığıb aça bilərsiniz.",
    },
    search: {
      title: "Hər şeyi tapın",
      text: "Pasiyenti adı, MRN, FİN və ya telefonu ilə tapın, səhifəyə keçin və ya əmr verin. Qısayolu: Ctrl K.",
    },
    help: {
      title: "Yardım həmişə yanınızdadır",
      text: "Bölmənin necə işlədiyini unutsanız, bura basın və ya F1 düyməsini sıxın. Olduğunuz səhifənin izahı açılır.",
    },
    notifications: {
      title: "Bildirişlər",
      text: "Analiz nəticələri, qeydiyyat və sizə aid digər yeniliklər burada görünür. Təcili olanlar ayrıca işarələnir.",
    },
    account: {
      title: "Hesabınız",
      text: "Profil, şifrə, görünüş ayarları və çıxış bu menyudadır.",
    },
  },
  appointments: {
    views: {
      title: "Görünüşü seçin",
      text: "Siyahı axtarış və filtrlər üçün, Gün bütün həkimləri yan-yana, Həftə isə bir həkimin həftəsini göstərir.",
    },
    book: {
      title: "Qəbula yazmaq",
      text: "Pasiyenti, həkimi və boş vaxtı seçmək üçün bura basın. Qısayolu: N.",
    },
    calendar: {
      title: "Təqvim",
      text: "Boş xanaya klikləyəndə həmin vaxta yazılış açılır. Qəbulu başqa vaxta köçürmək üçün onu sürükləyin.",
    },
    search: {
      title: "Axtarış",
      text: "Qəbulu pasiyentin adı və ya MRN ilə tapın. Yanındakı filtrlər dövrü, şöbəni, həkimi və statusu daraldır.",
    },
  },
  encounter: {
    allergies: {
      title: "Allergiyalar",
      text: "Pasiyentin allergiyaları həmişə yuxarıda görünür. Resept yazmazdan əvvəl bura baxın.",
    },
    notes: {
      title: "Vizit qeydləri",
      text: "Şikayəti, müayinəni və planı yazın; hər şey avtomatik saxlanılır. Əsas şikayət olmadan vizit bağlanmır.",
    },
    vitals: {
      title: "Vital göstəricilər",
      text: "Təzyiq, nəbz, temperatur və s. Normadan kənar dəyərlər rəng və yazı ilə işarələnir.",
    },
    bodyMap: {
      title: "Bədən xəritəsi",
      text: "Ağrının və ya travmanın yerini modelin üstündə işarələyin. Pasiyentin tarixçəsində bu yerlər toplanır.",
    },
    diagnoses: {
      title: "Diaqnozlar",
      text: "ICD-10 kodunu və ya adını yazıb seçin. Əsas diaqnoz olmadan vizit bağlanmır.",
    },
    prescriptions: {
      title: "Reseptlər",
      text: "Dərmanı kataloqdan seçin. Pasiyentin allergiyasına uyğun gələn dərman olsa, sistem xəbərdarlıq edir.",
    },
    lab: {
      title: "Analizlər",
      text: "Testləri sifariş edin. Nəticə hazır olanda bildiriş gəlir və nəticə burada görünür.",
    },
    close: {
      title: "Viziti bağlamaq",
      text: "Hər şey hazır olanda viziti bağlayın. Bundan sonra vizit dəyişmir və faktura qaralaması yaranır.",
    },
  },
  labQueue: {
    department: {
      title: "Şöbə",
      text: "Lövhə seçilən şöbənin sifarişlərini göstərir və canlı yenilənir.",
    },
    ordered: {
      title: "Nümunə gözləyir",
      text: "Yeni sifarişlər buraya düşür, təcililər yuxarıda olur. Nümunəni götürəndə kartda “Nümunə götürüldü” basın.",
    },
    collected: {
      title: "Nəticə gözləyir",
      text: "Burada dəyərləri yazırsınız. Normadan kənar nəticə barədə həkimə təcili bildiriş gedir.",
    },
    done: {
      title: "Bu gün tamamlanan",
      text: "Həkimə göndərilmiş nəticələr. Hesabatı sonradan “Bax” ilə əlavə edə bilərsiniz.",
    },
  },
  patients: {
    search: {
      title: "Əvvəlcə axtarın",
      text: "Qeydiyyatdan əvvəl pasiyenti ad, MRN, FİN və ya telefonla axtarın. Belə təkrar qeydlərin qarşısı alınır.",
    },
    register: {
      title: "Yeni pasiyent",
      text: "Pasiyent tapılmadısa, onu buradan qeydiyyata alın. MRN avtomatik verilir. Qısayolu: N.",
    },
  },
  patientProfile: {
    allergies: {
      title: "Allergiya zolağı",
      text: "Pasiyentin allergiyaları həmişə görünür və bu zolaq bağlanmır.",
    },
    hero: {
      title: "Pasiyentin kimliyi",
      text: "Ad, MRN, yaş, cins və əlaqə məlumatları. Redaktə və qəbula yazmaq düymələri də buradadır.",
    },
    tabs: {
      title: "Bölmələr",
      text: "Klinik xülasə, qəbullar, tibbi tarixçə, fakturalar və sənədlər. Görünən tablar rolunuzdan asılıdır.",
    },
  },
  invoices: {
    tabs: {
      title: "Statuslar",
      text: "Qaralamalar yoxlanılmalıdır, Ödəniləcək tabında ödəniş gözləyənlər, Gecikən tabında isə son tarixi keçənlər var.",
    },
    search: {
      title: "Axtarış",
      text: "Fakturanı nömrəsi, pasiyentin adı və ya MRN ilə tapın. Sətrə klikləyəndə faktura açılır.",
    },
  },
};

export default az;
