import type { HelpContent } from "../topics";

// Yardım mətnləri (az). **Düymənin adı** = qalın, [[mod+k]] = klaviş.
// Düymə adları ekrandakı ilə eyni olmalıdır (locales/az.json).
const az: HelpContent = {
  start: {
    summary:
      "Menyu, axtarış və yardım — sistemdə yolunuzu tez tapmaq üçün əsas vərdişlər.",
    keywords: "başlanğıc menyu naviqasiya axtarış qısayol tema dil profil bildiriş",
    sections: {
      layout: {
        title: "Ekranın quruluşu",
        points: [
          "Solda **yan menyu** var: orada yalnız rolunuza açıq olan bölmələr görünür. Menyunu [[[]] ilə yığıb aça bilərsiniz.",
          "Yuxarı zolaqda axtarış, qısayollar, görünüş (tema), dil, bildirişlər və hesab menyusu yerləşir.",
          "Yan menyunu özünüzə uyğunlaşdıra bilərsiniz. Ayarlar hesabınızda saxlanılır, ona görə başqa kompüterdə də eyni qalır.",
        ],
      },
      find: {
        title: "Pasiyenti və səhifəni tez tapmaq",
        steps: [
          "[[mod+k]] basın və ya yuxarıdakı axtarış sahəsinə klikləyin.",
          "Pasiyentin adını, MRN-ni, FİN-i və ya telefonunu yazın (ən azı 2 simvol). Səhifə və əmr adları da axtarılır.",
          "Oxlarla nəticəni seçib [[enter]] basın.",
        ],
        note: {
          tone: "info",
          text: "Səhifələrə klaviaturadan da keçmək olar: əvvəlcə G, sonra hərf. Məsələn, [[g p]] Pasiyentləri, [[g a]] Qəbulları açır. Bütün qısayollar [[?]] pəncərəsindədir.",
        },
      },
      help: {
        title: "Bu yardımdan istifadə",
        points: [
          "[[f1]] və ya yuxarıdakı sual işarəsi bu paneli açır. Panel olduğunuz səhifənin mövzusu ilə açılır.",
          "Panel açıq olanda səhifədə işləməyə davam edə bilərsiniz. Başqa səhifəyə keçəndə mövzu da dəyişir.",
          "Yuxarıdakı axtarışa düymənin və ya işin adını yazın, məsələn: “ödəniş”, “ləğv”, “allergiya”.",
        ],
      },
    },
    tips: [
      "Formanı yarımçıq bağlasanız, yazdıqlarınız qaralama kimi saxlanılır. Eyni formanı yenidən açanda bərpa olunur.",
      "Səhifədəki axtarış sahəsinə keçmək üçün [[/]] basın.",
    ],
  },

  today: {
    summary:
      "Həkimin iş günü bir ekranda: kim gözləyir, növbəti kimdir və günün cədvəli necədir.",
    keywords: "mənim günüm növbə gözləyən həkim vizit başla",
    sections: {
      queue: {
        title: "Ekranı necə oxumalı",
        points: [
          "Yuxarıdakı rəqəmlər günün qəbullarını, gözləyənləri, tamamlananları və gəlməyənləri göstərir.",
          "**İndi gözləyənlər**: qeydiyyatdan keçmiş pasiyentlər. Hər birinin yanında neçə dəqiqədir gözlədiyi yazılır.",
          "**Növbəti pasiyent**: cədvəldə sırada duran qəbul.",
          "**Günün cədvəli**: bütün qəbullar vaxt sırası ilə və statusları ilə.",
        ],
      },
      visit: {
        title: "Vizitə başlamaq",
        steps: [
          "Qeydiyyat pasiyenti **Gəldi** kimi qeyd etməlidir. Bundan əvvəl vizitə başlamaq olmur.",
          "Pasiyentin sətrində **Vizitə başla** basın. Vizit səhifəsi açılır.",
          "Səhifədən çıxsanız da vizit açıq qalır. **Vizitə davam et** ilə ona qayıdın.",
        ],
        note: {
          tone: "info",
          text: "Vizitə yalnız qəbulun öz həkimi başlaya bilər. Digər istifadəçilər viziti yalnız baxış rejimində açır.",
        },
      },
      statuses: {
        title: "Qəbul statusları",
        points: [
          "**Planlaşdırılıb**: qəbul yazılıb, pasiyent hələ gəlməyib.",
          "**Qeydiyyatdan keçib**: pasiyent gəlib və gözləyir.",
          "**Davam edir**: vizit başlayıb.",
          "**Tamamlanıb**: vizit bağlanıb.",
          "**Ləğv edilib** və **Gəlməyib**: qəbul bitəndən 60 dəqiqə sonra pasiyent hələ gəlməyibsə, sistem “Gəlməyib” statusunu özü qoyur.",
        ],
      },
    },
    tips: [
      "Bu ekran canlı yenilənir: qeydiyyat pasiyenti qəbul edəndə o, dərhal gözləyənlər siyahısına düşür.",
    ],
  },

  encounter: {
    summary:
      "Vizit zamanı lazım olan hər şey bu səhifədədir: qeydlər, vital göstəricilər, diaqnozlar, reseptlər, analizlər və bədən xəritəsi.",
    keywords:
      "vizit qeyd şikayət müayinə plan vital təzyiq nəbz diaqnoz icd analiz bədən xəritəsi bağla",
    sections: {
      notes: {
        title: "Vizit qeydləri",
        points: [
          "**Əsas şikayət**, **Müayinə nəticələri** və **Müalicə planı** yazdıqca avtomatik saxlanılır. “Saxlanıldı” yazısı bunu təsdiqləyir.",
          "**Əsas şikayət** vacibdir: o yazılmayınca vizit bağlanmır.",
          "**Təkrar qəbul** üçün hazır müddətlərdən birini seçin (1 həftə, 2 həftə, 1 ay, 3 ay) və ya gün sayını yazın.",
        ],
        note: {
          tone: "info",
          text: "Sağ sütunda gəlmə səbəbi, xroniki xəstəliklər, əvvəlki vizitlər və pasiyentin faylları görünür.",
        },
      },
      vitals: {
        title: "Vital göstəricilər",
        steps: [
          "**Vital göstəricilər** kartında **Qeyd et** basın.",
          "Ölçdüyünüz dəyərləri yazın; hamısını doldurmaq vacib deyil. Çəki və boy yazılanda BMI avtomatik hesablanır.",
          "Saxlayın. Normadan kənar dəyərlər rəng, işarə və “Normadan kənar” və ya “Kritik” yazısı ilə göstərilir.",
        ],
        points: [
          "Bir vizitdə bir neçə ölçmə ola bilər. Kart sonuncu ölçməni və əvvəlkindən fərqi göstərir.",
          "Vital göstəriciləri həkim də, tibb bacısı da qeyd edə bilər.",
        ],
      },
      diagnoses: {
        title: "Diaqnozlar",
        steps: [
          "Axtarışa ICD-10 kodunu və ya diaqnozun adını yazıb siyahıdan seçin. **Tez-tez istifadə etdikləriniz** yuxarıda çıxır.",
          "İlk diaqnoz **Əsas** olur. Başqasını əsas etmək üçün onun yanında **Əsas et** basın.",
          "Kateqoriya kodu (məs. J45) seçilmir, onun daha dəqiq kodlarından birini seçin.",
        ],
        points: [
          "Kataloqda olmayan diaqnozu kodsuz əlavə edə bilərsiniz. O, sərbəst mətn kimi qalır, amma əsas diaqnoz ola bilməz.",
          "Pasiyentin xroniki xəstəliyini sağ sütundan **Bu vizitə əlavə et** ilə bir kliklə diaqnozlara keçirin.",
        ],
      },
      bodyMap: {
        title: "Bədən xəritəsi",
        steps: [
          "Modelin üstündə ağrının, yaranın və ya travmanın yerinə klikləyin.",
          "Növü və şiddəti seçin. Ağrı üçün 0–10 şkalasını da qeyd edin, istəsəniz qeyd yazın və **Yadda saxla** basın.",
          "Modeli siçanla fırladın. 3D işləməsə, 2D görünüşə keçin.",
        ],
        points: [
          "Cüt bölgələrdə (qol, diz və s.) sol və ya sağ tərəfi seçmək vacibdir.",
          "Qeydin yerini dəyişmək olmur: qeydi silib yenisini əlavə edin.",
          "Pasiyentin bütün bədən qeydləri profilin **Tibbi tarixçə** bölməsində toplanır. Təkrar şikayət olunan yerlər “Təkrarlanır” kimi işarələnir.",
        ],
      },
      lab: {
        title: "Analiz sifarişi",
        steps: [
          "**Analizlər** kartında **Analiz sifariş et** basın.",
          "Testləri seçin, lazım olsa analizin səbəbini yazın.",
          "Prioriteti seçin. **Təcili** sifarişlər növbənin yuxarısına düşür və tibb bacılarına təcili bildiriş gedir.",
        ],
        points: [
          "Nəticə hazır olanda sizə bildiriş gəlir. Normadan kənar nəticə barədə bildiriş təcili gəlir.",
          "Vizit bağlansa da, nəticələr bu kartda görünür.",
        ],
      },
      close: {
        title: "Viziti bağlamaq",
        steps: [
          "**Viziti bağla** basın, yoxlama siyahısı açılacaq.",
          "Siyahıdakı hər bənd “hazırdır” olmalıdır: əsas şikayət yazılıb, əsas diaqnoz seçilib.",
          "Təsdiqləyin. Vizit bağlanır və qəbul “Tamamlanıb” statusu alır.",
        ],
        note: {
          tone: "warning",
          text: "Bağlanmış viziti dəyişmək olmur. Vizit bağlananda mühasibat üçün avtomatik faktura qaralaması yaranır.",
        },
      },
    },
    tips: [
      "Viziti yalnız onun həkimi dəyişə bilər. Başqaları səhifəni baxış rejimində görür.",
      "Diaqnozun yanındakı göz düyməsi orqanı 3D modeldə göstərir. Pasiyentə izah edərkən bu rahatdır.",
    ],
  },

  prescriptions: {
    summary:
      "Dərmanı kataloqdan seçmək, dozanı yazmaq və allergiya xəbərdarlıqlarını düzgün idarə etmək.",
    keywords: "resept dərman doza tezlik allergiya xəbərdarlıq çap ləğv",
    sections: {
      write: {
        title: "Resept yazmaq",
        steps: [
          "Vizit səhifəsində **Reseptlər** kartında **Resept yaz** basın.",
          "Dərmanın adını və ya brendini yazıb siyahıdan seçin. **Tez-tez yazdıqlarınız** yuxarıda çıxır.",
          "Hər dərman üçün dozanı, qəbul tezliyini (məs. gündə 2 dəfə) və gün sayını doldurun.",
          "**Resepti saxla** basın.",
        ],
        points: [
          "Kataloqda olmayan dərmanı yazdığınız kimi əlavə edə bilərsiniz. Bu halda dozanı tam özünüz doldurursunuz.",
          "Pəncərənin yuxarısında pasiyentin dərman allergiyaları göstərilir.",
        ],
      },
      allergy: {
        title: "Allergiya xəbərdarlığı",
        intro:
          "Seçdiyiniz dərmanın adı və ya qrupu (məs. penisilinlər) pasiyentin allergiyasına uyğun gəlirsə, saxlamazdan əvvəl xəbərdarlıq çıxır.",
        steps: [
          "Xəbərdarlıqda hansı allergiyaya və nəyə görə uyğun gəldiyini oxuyun.",
          "Dərmanı dəyişmək üçün **Resepti dəyiş** basın.",
          "Resepti bilərəkdən saxlamaq lazımdırsa, **Riski bilirəm və pasiyentlə müzakirə etmişəm** qutusunu işarələyin və **Yenə də saxla** basın.",
        ],
        note: {
          tone: "warning",
          text: "Belə resept “Allergiya xəbərdarlığı təsdiqlənib” işarəsi ilə saxlanılır və tarixçədə qalır.",
        },
      },
      print: {
        title: "Çap və ləğv",
        points: [
          "Reseptin yanında **Çap et** basın. İmza və möhür yeri olan forma çap olunur.",
          "Səhv yazılmış resepti **Resepti ləğv et** ilə ləğv edin. Resept silinmir, “Ləğv edilib” kimi qalır.",
          "Pasiyentin davam edən reseptləri profilin **Tibbi tarixçə** bölməsində, “Hazırda qəbul edir” siyahısındadır.",
        ],
      },
    },
    tips: [
      "Allergiya yoxlaması pasiyentin profilindəki qeydlərə əsaslanır. Yeni öyrəndiyiniz allergiyanı əvvəlcə profilə əlavə edin.",
    ],
  },

  labQueue: {
    summary:
      "Şöbənin analiz sifarişləri lövhədədir: nümunəni götürün, nəticəni yazın, sistem onu həkimə göndərir.",
    keywords:
      "laboratoriya analiz nümunə nəticə növbə lövhə tibb bacısı hesabat analizator",
    sections: {
      board: {
        title: "Lövhə",
        points: [
          "Üç sütun var: **Nümunə gözləyir**, **Nəticə gözləyir** və **Bu gün tamamlanan**.",
          "Təcili sifarişlər hər sütunun yuxarısında durur və “Təcili” kimi işarələnir.",
          "Lövhə canlı yenilənir, səhifəni yeniləmək lazım deyil. Yuxarıdan şöbəni dəyişə bilərsiniz.",
        ],
      },
      collect: {
        title: "Nümunə götürmək",
        steps: [
          "Pasiyentdən nümunəni götürün.",
          "Kartda **Nümunə götürüldü** basın. Sifariş ikinci sütuna keçir.",
        ],
        note: {
          tone: "info",
          text: "İki nəfər eyni kartı eyni anda dəyişsə, sistem bunu tutur: lövhə yenilənir və sizə xəbər verilir.",
        },
      },
      result: {
        title: "Nəticəni yazmaq",
        steps: [
          "Kartda **Nəticəni yaz** basın.",
          "Hər göstəricinin dəyərini yazın. Vahid və norma yanında görünür.",
          "Normadan çıxan dəyərlərə görə sistem “Normadan kənar” işarəsini təklif edir. Yoxlayın, lazım olsa dəyişin.",
          "Həkim üçün şərh yazın və **Nəticəni saxla** basın.",
        ],
        note: {
          tone: "warning",
          text: "Saxlayanda həkimə bildiriş gedir. Normadan kənar nəticə barədə bildiriş təcili gedir.",
        },
      },
      report: {
        title: "Analizator hesabatı",
        points: [
          "Nəticə pəncərəsində analizatorun PDF-ini və ya şəklini sürükləyib atın.",
          "Tamamlanmış sifarişdə **Bax** ilə hesabatı sonradan əlavə edə, dəyişə və ya çıxara bilərsiniz.",
          "Hesabatı həkim vizit səhifəsində, həmçinin pasiyentin **Sənədlər** bölməsində görür.",
        ],
      },
    },
  },

  patients: {
    summary:
      "Pasiyenti axtarmaq, qeydiyyata almaq və eyni pasiyentin təkrar qeydinin qarşısını almaq.",
    keywords: "pasiyent qeydiyyat axtarış mrn fin telefon dublikat bənzər deaktiv",
    sections: {
      search: {
        title: "Axtarış",
        points: [
          "Qeydiyyatdan **əvvəl** həmişə axtarın: ad, MRN, FİN və ya telefonla.",
          "Axtarış sahəsinə keçmək üçün [[/]] basın.",
          "Standart olaraq aktiv qeydlər göstərilir. Deaktiv qeydləri görmək üçün status filtrini dəyişin.",
          "Sətrə klikləyəndə pasiyentin profili açılır.",
        ],
      },
      register: {
        title: "Yeni pasiyent",
        steps: [
          "**Pasiyenti qeydiyyata al** basın və ya [[n]].",
          "Şəxsi məlumatları və əlaqəni doldurun, lazım olsa təcili əlaqə şəxsini də əlavə edin.",
          "**Qeydiyyata al** basın. MRN avtomatik verilir və profil açılır.",
        ],
      },
      duplicates: {
        title: "Təkrar qeydlərin qarşısını almaq",
        intro:
          "Eyni pasiyentin iki qeydi olsa, tibbi tarixçəsi iki yerə bölünür. Sistem buna iki yolla mane olur:",
        points: [
          "Ad və doğum tarixi yazdıqca **Bənzər pasiyentlər** siyahısı çıxır. Pasiyentinizi orada görsəniz, **Aç** ilə onun qeydinə keçin.",
          "FİN təkrarlana bilməz. Yazdığınız FİN başqa qeydə aiddirsə, forma həmin pasiyenti göstərir və **Bu qeydi aç** təklif edir.",
        ],
      },
      deactivate: {
        title: "Deaktiv etmək",
        points: [
          "Pasiyent qeydi silinmir, **Qeydi deaktiv et** ilə arxivə keçir.",
          "Deaktiv pasiyenti redaktə etmək və qəbula yazmaq olmur. Onu **Qeydi aktivləşdir** ilə geri qaytarın.",
        ],
        note: {
          tone: "warning",
          text: "Qeyd deaktiv ediləndə pasiyentin gələcək qəbulları avtomatik ləğv olunur.",
        },
      },
    },
  },

  patientProfile: {
    summary:
      "Pasiyent haqqında hər şey bir yerdədir: klinik xülasə, qəbullar, tibbi tarixçə, fakturalar və sənədlər.",
    keywords: "profil allergiya xroniki xəstəlik tibbi tarixçə sənəd fayl yüklə qrafik",
    sections: {
      header: {
        title: "Səhifənin yuxarısı",
        points: [
          "Yuxarıda pasiyentin kimliyi görünür: ad, MRN, yaş, cins və əlaqə məlumatları.",
          "Qırmızı **allergiya zolağı** həmişə görünür və bağlanmır. Resept yazmazdan əvvəl ona baxın.",
          "Bölmələr arasında tablarla keçin. Hansı tabların görünməsi rolunuzdan asılıdır.",
        ],
      },
      clinical: {
        title: "Allergiya və xroniki xəstəlik",
        steps: [
          "**Klinik xülasə** tabında **Allergiyalar** və ya **Xroniki xəstəliklər** kartında **Əlavə et** basın.",
          "Allergiya üçün allergeni, növünü (dərman, qida və s.) və dərəcəsini seçin. Xəstəlik üçün adını və istəsəniz ICD-10 kodunu yazın.",
          "Saxlayın. Allergiya dərhal yuxarıdakı zolaqda görünür və resept yoxlamasında nəzərə alınır.",
        ],
        note: {
          tone: "info",
          text: "Dərman allergiyasının adını dəqiq yazın: resept xəbərdarlığı dərmanın həm adını, həm də qrupunu yoxlayır.",
        },
      },
      medical: {
        title: "Tibbi tarixçə",
        points: [
          "Bütün vizitlər diaqnozları ilə birlikdə və hazırda qəbul edilən dərmanlar.",
          "Vital göstəricilərin və analiz nəticələrinin dinamikası qrafiklərdə göstərilir.",
          "Bədən xəritəsində əvvəlki vizitlərdə qeyd olunan yerlər görünür. Təkrarlananlar ayrıca işarələnir.",
        ],
      },
      documents: {
        title: "Sənədlər",
        steps: [
          "**Sənədlər** tabında faylları yükləmə sahəsinə sürükləyin və ya klikləyib seçin.",
          "İstəsəniz təsvir yazın, məsələn: “X klinikasından göndəriş məktubu”.",
        ],
        points: [
          "Fayla klikləyəndə önizləmə açılır. Orada şəkli böyütmək, döndərmək və faylı endirmək olar.",
          "Laboratoriya hesabatları da burada görünür; onları filtrlə ayırmaq olar.",
          "Fayl yalnız aktiv pasiyentə yüklənə bilər.",
        ],
      },
    },
  },

  appointments: {
    summary:
      "Pasiyenti həkimin boş vaxtına yazmaq, təqvimlə işləmək, qəbulun vaxtını dəyişmək və ləğv etmək.",
    keywords:
      "qəbul yazmaq təqvim slot boş vaxt həkim köçür ləğv check-in gəldi gün həftə siyahı",
    sections: {
      book: {
        title: "Qəbula yazmaq",
        steps: [
          "**Qəbula yaz** basın və ya [[n]].",
          "Pasiyenti ad, MRN, FİN və ya telefonla tapın.",
          "Şöbəni və həkimi, sonra günü seçin.",
          "Boş vaxtlardan birini seçin (səhər, günorta, axşam) və qəbulun növünü göstərin.",
          "**Yaz** basın.",
        ],
        points: [
          "Qəbula ən çox 90 gün irəliyə yazmaq olar.",
          "Bəzi vaxtları seçmək olmur: vaxt artıq keçib, başqası tərəfindən tutulub və ya pasiyentin həmin vaxt başqa qəbulu var.",
        ],
        note: {
          tone: "info",
          text: "Həkim həmin gün məzuniyyətdə, istirahətdə və ya təlimdədirsə, səbəb yazılır. Başqa gün və ya başqa həkim seçin.",
        },
      },
      views: {
        title: "Görünüşlər",
        points: [
          "**Siyahı**: axtarış və filtrlərlə bütün qəbullar.",
          "**Gün**: həmin gün işləyən bütün həkimlər yan-yana.",
          "**Həftə**: bir həkimin yeddi günü. Həkimi yuxarıdan seçin.",
          "Görünüşlər arasında [[l]] [[d]] [[w]], günlər arasında [[arrowleft]] [[arrowright]] ilə keçin. [[t]] bu günə qaytarır.",
        ],
      },
      calendar: {
        title: "Təqvimlə işləmək",
        steps: [
          "Təqvimdə boş xanaya klikləyin. Yazılış pəncərəsi həmin həkim və vaxt seçilmiş halda açılır.",
          "Mövcud qəbulu başqa vaxta və ya başqa həkimə köçürmək üçün onu sürükləyib buraxın.",
          "Açılan pəncərədə yeni vaxtı yoxlayıb təsdiqləyin.",
        ],
        points: [
          "Qəbula klikləyəndə onun təfərrüatları açılır.",
          "Ləğv olunmuş qəbulları görmək üçün **Ləğv olunanları göstər** seçin.",
        ],
      },
      change: {
        title: "Dəyişmək və ləğv etmək",
        points: [
          "**Vaxtı dəyiş**: həmin pasiyent üçün yeni boş vaxt seçin. Köhnə vaxt pəncərədə görünür.",
          "**Redaktə et**: səbəbi, qeydləri və qəbulun növünü dəyişin.",
          "**Qəbulu ləğv et**: səbəb yazmaq vacibdir. Ləğv olunan qəbul siyahıda qalır.",
        ],
        note: {
          tone: "warning",
          text: "Ləğvi geri qaytarmaq olmur. Lazım olsa, yeni qəbul yazın.",
        },
      },
      checkIn: {
        title: "Pasiyent gələndə",
        steps: [
          "Pasiyent gələndə qəbulu açın.",
          "**Gəldi** basın. Pasiyent həkimin “Mənim günüm” ekranında gözləyənlər siyahısına düşür.",
        ],
        note: {
          tone: "info",
          text: "Pasiyenti yalnız qəbulun öz günü “gəldi” kimi qeyd etmək olar.",
        },
      },
      statuses: {
        title: "Statuslar",
        points: [
          "**Planlaşdırılıb** → **Qeydiyyatdan keçib** → **Davam edir** → **Tamamlanıb**.",
          "**Ləğv edilib**: qəbulu kimsə səbəb yazaraq ləğv edib.",
          "**Gəlməyib**: qəbul bitəndən 60 dəqiqə sonra pasiyent hələ qeydiyyatdan keçməyibsə, sistem bu statusu özü qoyur.",
          "Statusların rəngi hər yerdə eynidir və həmişə adı ilə yanaşı göstərilir.",
        ],
      },
    },
  },

  invoices: {
    summary:
      "Bağlanan vizitlərdən yaranan fakturaları yoxlamaq, təsdiqləmək və ödəniş qəbul etmək.",
    keywords:
      "faktura hesab ödəniş nağd kart köçürmə bölünmüş qəbz endirim təsdiq qaralama gecikən",
    sections: {
      flow: {
        title: "Fakturanın yolu",
        steps: [
          "Həkim viziti bağlayır və avtomatik **Qaralama** yaranır: qəbul və sifariş edilən analizlər, qiymət siyahısındakı qiymətlərlə.",
          "Mühasib fakturanı yoxlayıb təsdiqləyir. Faktura donur və 14 günlük ödəmə müddəti başlayır.",
          "Ödənişlər qəbul edilir: faktura əvvəlcə **Qismən ödənilib**, sonra **Ödənilib** olur.",
        ],
        note: {
          tone: "info",
          text: "Son tarixi keçmiş fakturalar **Gecikən** tabında toplanır.",
        },
      },
      draft: {
        title: "Qaralamanı yoxlamaq",
        points: [
          "Qaralamada **Qiymət siyahısından xidmət əlavə edin** sahəsi ilə xidmət əlavə etmək, sayı dəyişmək, sətri silmək və endirim yazmaq olar.",
          "Endirim aralıq cəmdən çox ola bilməz. Bir xidmətdən ən çox 99 ədəd yazmaq olar.",
        ],
      },
      issue: {
        title: "Təsdiqləmək",
        steps: [
          "Fakturanı açıb sətirləri yoxlayın.",
          "**Fakturanı təsdiqlə** basın və cəmi təsdiqləyin.",
        ],
        note: {
          tone: "warning",
          text: "Təsdiqlənmiş fakturanı dəyişmək olmur. Ödəniş yalnız təsdiqdən sonra qəbul edilir.",
        },
      },
      pay: {
        title: "Ödəniş qəbul etmək",
        steps: [
          "Təsdiqlənmiş fakturada **Ödəniş qəbul et** basın.",
          "Məbləği yazın. Qalıqdan az yazsanız, ödəniş qismən olur.",
          "Üsulu seçin: nağd, kart və ya bank köçürməsi. Kart və köçürmə üçün istəsəniz çekin və ya köçürmənin nömrəsini yazın.",
          "Təsdiqləyin.",
        ],
        points: [
          "Faktura tam ödənəndə qəbz pasiyentin e-poçtuna göndərilir. **Qəbzi çap et** ilə qəbzi çap da edə bilərsiniz.",
        ],
      },
      split: {
        title: "Bölünmüş ödəniş",
        intro: "Pasiyent məbləğin bir hissəsini kartla, bir hissəsini nağd ödəyirsə:",
        steps: [
          "Ödəniş pəncərəsində **Bölünmüş ödəniş** açarını yandırın.",
          "Hər sətirdə üsulu və məbləği yazın. Siz dəyişməyincə son sətir avtomatik qalan məbləği götürür.",
          "Lazım olsa **Üsul əlavə et** basın. Ən çox 3 üsul seçmək olar, hər biri yalnız bir dəfə.",
          "Aşağıdakı **Cəmi** qalıqdan çox olmamalıdır. Sonra təsdiqləyin.",
        ],
      },
      cancel: {
        title: "Ləğv etmək",
        points: [
          "Səhv fakturanı **Fakturanı ləğv et** ilə ləğv edin. Səbəb yazmaq vacibdir. Faktura siyahıda “Ləğv edilib” kimi qalır.",
          "Ödənişi olan fakturanı ləğv etmək olmur.",
        ],
      },
    },
  },

  prices: {
    summary:
      "Qəbulların, analizlərin və digər xidmətlərin qiymətləri. Avtomatik fakturalar qiymətləri buradan götürür.",
    keywords: "qiymət xidmət kod konsultasiya analiz söndür yandır azn",
    sections: {
      list: {
        title: "Siyahı",
        points: [
          "Qiymətlər AZN ilədir. Kateqoriya və status filtrləri var.",
          "**Ümumi** işarəli qiymət (məs. CONSULT-DEFAULT) şöbənin öz qiyməti olmayanda istifadə olunur və onu söndürmək olmur.",
          "Öz konsultasiya qiyməti olmayan şöbələr yuxarıda xəbərdarlıqla göstərilir.",
        ],
      },
      edit: {
        title: "Qiyməti dəyişmək",
        steps: ["Qiymətin üstünə klikləyin, yeni məbləği yazıb təsdiqləyin."],
        points: [
          "Xidməti **Söndür** ilə yeni fakturalardan çıxarın. Köhnə fakturalarda o qalır.",
        ],
        note: {
          tone: "info",
          text: "Yeni qiymət yalnız yeni fakturalara tətbiq olunur. Mövcud fakturalar yarandıqları qiyməti saxlayır.",
        },
      },
      add: {
        title: "Yeni xidmət",
        steps: [
          "**Xidmət əlavə et** basın.",
          "Kodu yazın: latın böyük hərfləri, rəqəmlər və tire. Kodun əvvəli kateqoriyanı təyin edir: CONSULT-, FOLLOWUP-, CHECKUP- qəbuldur, LAB- analizdir, qalanları digər xidmətdir.",
          "Adı və qiyməti yazıb saxlayın.",
        ],
        note: {
          tone: "warning",
          text: "Kodu sonradan dəyişmək olmur, çünki fakturalar ona istinad edir.",
        },
      },
    },
  },

  staff: {
    summary: "Həmkarların siyahısı, yeni əməkdaş dəvəti və hesabların idarəsi.",
    keywords: "əməkdaş işçi dəvət rol hesab deaktiv şöbə vəzifə həkim",
    sections: {
      directory: {
        title: "Həmkarlar siyahısı",
        points: [
          "Hər kəs həmkarlarının şöbəsini, rolunu, vəzifəsini və əlaqə məlumatlarını görür.",
          "Sətrə klikləyəndə əməkdaşın səhifəsi açılır: iş profili, həkimlər üçün isə həftəlik qrafik və istirahət günləri.",
        ],
      },
      invite: {
        title: "Əməkdaş dəvət etmək",
        steps: [
          "**Əməkdaş dəvət et** basın və ya [[n]].",
          "Adı, e-poçtu və rolu yazın. İstəsəniz şöbəni və vəzifəni də seçin.",
          "**Dəvət göndər** basın. Əməkdaşa 72 saat etibarlı link gedir. O, şifrə təyin edəndə hesab aktivləşir.",
        ],
        points: [
          "Linkin vaxtı keçibsə, sətrin menyusundan **Dəvəti yenidən göndər** seçin. Köhnə link artıq işləməyəcək.",
        ],
      },
      manage: {
        title: "Hesabı idarə etmək",
        points: [
          "**İş profilini redaktə et**: şöbə, vəzifə, ixtisas və lisenziya.",
          "**Hesabı redaktə et**: ad və rol. Yeni rol 15 dəqiqə ərzində tətbiq olunur.",
          "**Hesabı deaktiv et**: girişi bloklayır və əməkdaşı bütün cihazlardan çıxarır. Tarixçə qalır.",
        ],
        note: {
          tone: "info",
          text: "Öz rolunuzu dəyişə və öz hesabınızı deaktiv edə bilməzsiniz.",
        },
      },
    },
  },

  schedules: {
    summary:
      "Həkimin həftəlik iş saatları və işdə olmadığı günlər. Qəbul yazılışı bunlara əsaslanır.",
    keywords: "qrafik iş saatı həftə məzuniyyət xəstəlik istirahət təlim slot",
    sections: {
      week: {
        title: "Həftəlik qrafik",
        steps: [
          "Əməkdaşın səhifəsində **Qrafiki redaktə et** basın.",
          "Hər gün üçün başlama və bitmə saatını seçin və ya günü **İstirahət günü** edin.",
          "Eyni saatları bütün günlərə vermək üçün **Bu saatları bütün iş günlərinə tətbiq et** basın.",
          "Saxlayın.",
        ],
        points: [
          "İş saatları tam qəbullara bölünməlidir. Bölünmürsə, gün qırmızı rənglə göstərilir.",
          "Həftənin cəmi (iş günləri, saatlar və qəbul sayı) ayrıca göstərilir.",
        ],
      },
      timeOff: {
        title: "İstirahət günləri",
        steps: [
          "**İstirahət əlavə et** basın.",
          "Növü seçin: məzuniyyət, xəstəlik, istirahət günü və ya təlim.",
          "İlk və son günü seçin (hər iki gün daxildir) və saxlayın.",
        ],
        points: ["Bir-biri ilə üst-üstə düşən dövrləri əlavə etmək olmur."],
        note: {
          tone: "warning",
          text: "Bu günlərə yeni qəbul yazılmır. Artıq yazılmış qəbullar isə avtomatik köçürülmür, onları yoxlayıb özünüz köçürün.",
        },
      },
    },
  },

  permissions: {
    summary:
      "Hansı rolun nə edə biləcəyini idarə etmək. Dəyişiklik saxlananda dərhal hamıya tətbiq olunur.",
    keywords: "icazə rol hüquq giriş admin matris",
    sections: {
      matrix: {
        title: "Cədvəl",
        points: [
          "Sətirlərdə icazələr, sütunlarda rollar var. İcazələr bölmələr üzrə qruplaşdırılıb.",
          "Xanaya klikləyəndə rola icazə verilir və ya geri alınır. Bölmə başlığındakı açar bölmənin bütün icazələrini birdən dəyişir.",
          "Lazım olan icazəni axtarışla tez tapın.",
        ],
      },
      save: {
        title: "Yadda saxlamaq",
        steps: [
          "Etdiyiniz dəyişikliklər əvvəlcə “dəyişdirilib” kimi işarələnir.",
          "Aşağıdakı zolaqda **Yadda saxla** basın və ya **Ləğv et** ilə hamısını geri qaytarın.",
        ],
        note: {
          tone: "warning",
          text: "Saxlananda dəyişiklik həmin rolun bütün istifadəçilərinə dərhal çatır: menyular və düymələr yenilənir. Yadda saxlamadan səhifədən çıxsanız, dəyişikliklər itir.",
        },
      },
    },
  },
};

export default az;
