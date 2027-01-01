import React from "react";

const GREEN      = "#0D5C46";
const GOLD       = "#C89D3D";
const LIGHT_GOLD = "#E8C96F";
const BG         = "#FDFCF8";
const TEXT       = "#1A1A1A";
const FONT       = "'Cairo', sans-serif";

const LOGO_SRC = `${import.meta.env.BASE_URL}logo.png`;

const PREAMBLE = `بصفتك تاجراً معتمداً على منصة "يمن ضمان"، فإنك تنضم إلى منظومة رقمية تهدف إلى تعزيز الثقة والنزاهة في السوق الرقمي اليمني. يمثل هذا الميثاق العقد الأخلاقي والقانوني الذي يحكم العلاقة بين التاجر، المنصة، والمستهلك، لضمان بيئة عمل آمنة ومستدامة.`;

const ARTICLES = [
  {
    title: "البند الأول: التزامات التاجر والمعايير المهنية",
    intro: "يلتزم التاجر بالآتي:",
    items: [
      {
        heading: "الشفافية والصدق",
        body: "عرض مواصفات المنتجات والأسعار بدقة متناهية، والامتناع عن أي تضليل إعلاني.",
      },
      {
        heading: "صحة البيانات والتعاون في التقييم",
        body: "يلتزم التاجر بصحة ودقة كافة المعلومات والبيانات التي يقدمها للمنصة لأغراض التقييم. كما يتعهد بموافاة يمن ضمان بكافة البيانات والمعلومات المطلوبة التي تمكنها من الوصول المصرح للمعلومات والبيانات بما يضمن صحة وسلامة نتائج التقييم بمهنية واحترافية.",
      },
      {
        heading: "خدمة العملاء",
        body: "الالتزام بمعايير جودة عالية في التعامل مع العملاء، والرد على الاستفسارات وحل الشكاوى في الأوقات المحددة.",
      },
      {
        heading: "الامتثال للقوانين",
        body: "ضمان أن جميع الممارسات التجارية تتماشى مع القوانين النافذة واللوائح الخاصة بمنصة \"يمن ضمان\".",
      },
      {
        heading: "تعيين مسؤول الشكاوى المستقل",
        body: "يلتزم التاجر بتعيين شخص على مستوى إداري — مستقل تماماً عن فريق خدمة العملاء — مخصص للتعامل مع الشكاوى عالية المستوى والنزاعات التي تستدعي التصعيد. يجب إخطار منصة يمن ضمان باسم هذا المسؤول وبيانات التواصل معه، وتحديثها فور أي تغيير.",
      },
      {
        heading: "عرض الخط الساخن لمنصة يمن ضمان",
        body: "يلتزم التاجر بعرض رقم الخط الساخن لمنصة يمن ضمان بشكل بارز على صفحته الرئيسية، وجميع حساباته على منصات التواصل الاجتماعي (إنستغرام، واتساب للأعمال، تيك توك، وغيرها)، وذلك بوصفه ضمانة للمستهلك وعلامة على الالتزام بمعايير المنصة.",
      },
    ],
  },
  {
    title: "البند الثاني: التفويض القانوني وآلية حماية الحقوق",
    intro: 'بموجب هذا الميثاق، يمنح التاجر منصة "يمن ضمان" تفويضاً قانونياً بصفتها "وسيطاً مرجحاً" للقيام بالصلاحيات التالية:',
    items: [
      {
        heading: "التمثيل التشغيلي",
        body: "تفويض المنصة في التواصل مع شركات الشحن، مكاتب التوصيل، أو أي أطراف ثالثة لتمثيل التاجر في متابعة الشحنات وحل النزاعات اللوجستية لضمان وصول الحقوق لأصحابها.",
      },
      {
        heading: "المرجعية في النزاعات",
        body: "يقر التاجر بأن قرارات \"لجنة فض النزاعات\" في المنصة هي قرارات نهائية وملزمة فيما يخص حل النزاعات بين التاجر والعميل.",
      },
      {
        heading: "إجراءات حماية المستهلك",
        body: "في حال ثبوت مخالفة جسيمة (احتيال، غش تجاري متعمد، أو إخفاق غير مبرر في تسليم الحقوق)، يخول التاجر المنصة صلاحية إيقاف المبالغ أو الأرصدة الخاصة بالمعاملة محل النزاع من حسابه كإجراء احترازي مؤقت، وذلك لضمان إعادة الحقوق للمستهلك المتضرر، مع التزام المنصة بإجراء تحقيق شفاف وإصدار تقرير فني وقانوني قبل اتخاذ أي إجراء نهائي.",
      },
    ],
  },
];

export default function MerchantCharter() {
  return (
    <div dir="rtl" style={{ background: BG, minHeight: "100vh", fontFamily: FONT }}>

      {/* Sticky Header */}
      <div style={{
        position: "sticky", top: 0, zIndex: 50,
        background: `linear-gradient(160deg, #0a3d2e 0%, ${GREEN} 100%)`,
        boxShadow: "0 2px 12px rgba(13,92,70,0.3)",
      }}>
        <div style={{ maxWidth: 860, margin: "0 auto", padding: "16px 24px",
                      display: "flex", alignItems: "center", gap: 16 }}>
          <img src={LOGO_SRC} alt="يمن ضمان"
            style={{ width: 44, height: 44, objectFit: "contain", borderRadius: 10,
                     background: "rgba(255,255,255,0.1)" }}
            onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
          />
          <div>
            <h1 style={{ color: "#fff", fontSize: 18, fontWeight: 900, margin: 0, lineHeight: 1.2 }}>
              ميثاق التاجر المعتمد
            </h1>
            <p style={{ color: LIGHT_GOLD, fontSize: 12, margin: 0 }}>
              منصة يمن ضمان — Yemen Daman Trust Initiative (YTI) · الإصدار 1.1
            </p>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 860, margin: "0 auto", padding: "32px 24px 64px" }}>

        {/* Main card */}
        <div style={{
          borderRadius: 20, overflow: "hidden",
          boxShadow: "0 8px 40px rgba(13,92,70,0.12)",
          border: `2px solid ${GREEN}22`, background: "#fff", marginBottom: 32,
        }}>
          {/* Banner */}
          <div style={{
            background: `linear-gradient(135deg, #0a3d2e 0%, ${GREEN} 60%, #1a7a5e 100%)`,
            padding: "32px 40px", textAlign: "center", position: "relative",
          }}>
            <div style={{ position: "absolute", top: -20, right: -20, width: 120, height: 120,
                          borderRadius: "50%", background: "rgba(200,157,61,0.08)" }} />
            <div style={{ position: "absolute", bottom: -30, left: -30, width: 160, height: 160,
                          borderRadius: "50%", background: "rgba(200,157,61,0.06)" }} />
            <div style={{ width: 80, height: 80, borderRadius: "50%", margin: "0 auto 20px",
                          background: "rgba(200,157,61,0.15)", border: `3px solid ${GOLD}`,
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontSize: 36, position: "relative" }}>
              🏛️
            </div>
            <h2 style={{ color: "#fff", fontSize: 26, fontWeight: 900, margin: "0 0 8px" }}>
              ميثاق التاجر المعتمد
            </h2>
            <p style={{ color: LIGHT_GOLD, fontSize: 14, margin: "0 0 16px", letterSpacing: "0.05em" }}>
              MERCHANT TRUST CHARTER — YEMEN DAMAN TRUST INITIATIVE (YTI)
            </p>
            <div style={{ display: "flex", justifyContent: "center", gap: 8, flexWrap: "wrap" }}>
              {["وثيقة قانونية ملزمة", "معتمدة رقمياً", "إصدار 1.1", "محفوظة في السجل الوطني"].map((tag) => (
                <span key={tag} style={{
                  background: "rgba(200,157,61,0.2)", border: `1px solid ${GOLD}60`,
                  borderRadius: 20, padding: "4px 14px", color: LIGHT_GOLD, fontSize: 12, fontWeight: 700,
                }}>
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* Body */}
          <div style={{ padding: "32px 40px" }}>

            {/* Preamble */}
            <section style={{ marginBottom: 36 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: "#E8F4F0",
                              display: "flex", alignItems: "center", justifyContent: "center",
                              fontSize: 18, flexShrink: 0 }}>📜</div>
                <h3 style={{ color: GREEN, fontSize: 17, fontWeight: 900, margin: 0 }}>تمهيد</h3>
              </div>
              <div style={{ background: "#F0F7F4", borderRadius: 12, padding: "18px 20px",
                             borderRight: `4px solid ${GREEN}` }}>
                <p style={{ color: TEXT, fontSize: 14, lineHeight: "2", margin: 0 }}>{PREAMBLE}</p>
              </div>
            </section>

            <div style={{ height: 1, background: `linear-gradient(90deg, ${GREEN}30, ${GOLD}60, ${GREEN}30)`, marginBottom: 36 }} />

            {/* Articles 1 & 2 */}
            {ARTICLES.map((article, ai) => (
              <section key={ai} style={{ marginBottom: 36 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16,
                               paddingBottom: 12, borderBottom: `2px solid ${GOLD}40` }}>
                  <div style={{ width: 40, height: 40, borderRadius: 12,
                                 background: `linear-gradient(135deg, ${GREEN}, #1a7a5e)`,
                                 display: "flex", alignItems: "center", justifyContent: "center",
                                 color: "#fff", fontSize: 16, fontWeight: 900, flexShrink: 0 }}>
                    {ai + 1}
                  </div>
                  <h3 style={{ color: GREEN, fontSize: 16, fontWeight: 900, margin: 0 }}>{article.title}</h3>
                </div>
                {article.intro && (
                  <p style={{ color: "#555", fontSize: 13, marginBottom: 16, lineHeight: "1.8", paddingRight: 52 }}>
                    {article.intro}
                  </p>
                )}
                <div style={{ paddingRight: 12, display: "flex", flexDirection: "column", gap: 12 }}>
                  {article.items.map((item, ii) => {
                    const isNew = ai === 0 && ii >= 4;
                    return (
                      <div key={ii} style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
                        <div style={{ width: 28, height: 28, borderRadius: "50%", flexShrink: 0,
                                       background: isNew ? "#B8860B" : GOLD,
                                       display: "flex", alignItems: "center", justifyContent: "center",
                                       color: "#fff", fontSize: 13, fontWeight: 900, marginTop: 2 }}>
                          {ii + 1}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                            <p style={{ color: GREEN, fontSize: 14, fontWeight: 800, margin: 0 }}>{item.heading}</p>
                            {isNew && (
                              <span style={{ fontSize: 10, fontWeight: 800, color: "#fff",
                                             background: "#B8860B", borderRadius: 6, padding: "2px 7px" }}>
                                جديد
                              </span>
                            )}
                          </div>
                          <p style={{ color: TEXT, fontSize: 13, lineHeight: "1.9", margin: 0 }}>{item.body}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}

            {/* Article 3 — Termination */}
            <section style={{ marginBottom: 36 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16,
                             paddingBottom: 12, borderBottom: `2px solid ${GOLD}40` }}>
                <div style={{ width: 40, height: 40, borderRadius: 12,
                               background: `linear-gradient(135deg, ${GREEN}, #1a7a5e)`,
                               display: "flex", alignItems: "center", justifyContent: "center",
                               color: "#fff", fontSize: 16, fontWeight: 900, flexShrink: 0 }}>3</div>
                <h3 style={{ color: GREEN, fontSize: 16, fontWeight: 900, margin: 0 }}>البند الثالث: شروط الإنهاء</h3>
              </div>
              <div style={{ paddingRight: 12 }}>
                <p style={{ color: TEXT, fontSize: 13, lineHeight: "2", margin: 0 }}>
                  تحتفظ المنصة بالحق في سحب "ختم الاعتماد" أو إنهاء عضوية التاجر في حال الإخلال الجوهري بأي من بنود هذا الميثاق، أو ثبوت تقديم بيانات مضللة أثناء عملية التقييم، وذلك بعد منح التاجر فرصة كافية للتوضيح والدفاع عن موقفه.
                </p>
              </div>
            </section>

            <div style={{ height: 1, background: `linear-gradient(90deg, ${GREEN}30, ${GOLD}60, ${GREEN}30)`, marginBottom: 36 }} />

            {/* Article 4 — Acknowledgement */}
            <section>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16,
                             paddingBottom: 12, borderBottom: `2px solid ${GOLD}40` }}>
                <div style={{ width: 40, height: 40, borderRadius: 12,
                               background: `linear-gradient(135deg, ${GREEN}, #1a7a5e)`,
                               display: "flex", alignItems: "center", justifyContent: "center",
                               color: "#fff", fontSize: 16, fontWeight: 900, flexShrink: 0 }}>4</div>
                <h3 style={{ color: GREEN, fontSize: 16, fontWeight: 900, margin: 0 }}>البند الرابع: الإقرار والموافقة</h3>
              </div>
              <div style={{ background: "#FFFBEB", border: `1.5px solid ${GOLD}80`,
                             borderRadius: 12, padding: "18px 20px" }}>
                <p style={{ color: "#7A5500", fontSize: 14, lineHeight: "2", margin: 0, fontWeight: 600 }}>
                  ⚖️ يعتبر الضغط على زر "موافق" أو "تسجيل" بمثابة توقيع إلكتروني ملزم على هذا الميثاق، وإقرار بالقبول الكامل لكافة بنوده بما يشمل تعيين مسؤول الشكاوى المستقل وعرض الخط الساخن لمنصة يمن ضمان.
                </p>
              </div>
            </section>

          </div>
        </div>

        {/* Footer */}
        <div style={{ textAlign: "center" }}>
          <p style={{ color: "#888", fontSize: 12 }}>
            منصة يمن ضمان © {new Date().getFullYear()} — المنصة الوطنية للثقة الرقمية والتجارة الإلكترونية
          </p>
          <p style={{ color: "#aaa", fontSize: 11, marginTop: 4 }}>
            Yemen Daman Trust Initiative (YTI) — Certified Merchant Charter v1.1
          </p>
          <button
            onClick={() => window.print()}
            style={{ marginTop: 16, padding: "10px 28px", background: GREEN, color: "#fff",
                     border: "none", borderRadius: 10, fontSize: 13, fontWeight: 700,
                     fontFamily: FONT, cursor: "pointer" }}
          >
            🖨️ طباعة الميثاق
          </button>
        </div>
      </div>
    </div>
  );
}
