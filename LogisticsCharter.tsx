import React from "react";

const GREEN      = "#0D5C46";
const GOLD       = "#C89D3D";
const LIGHT_GOLD = "#E8C96F";
const BG         = "#FDFCF8";
const TEXT       = "#1A1A1A";
const FONT       = "'Cairo', sans-serif";

const LOGO_SRC = `${import.meta.env.BASE_URL}logo.png`;

const PREAMBLE = `بصفتك شريكاً لوجستياً معتمداً على منصة "يمن ضمان"، فإنك تنضم إلى شبكة الثقة الوطنية لخدمات الشحن والتوصيل. يُمثّل هذا الميثاق الإطار القانوني والمهني الذي يحكم العلاقة بين الشريك اللوجستي، المنصة، والتاجر والمستهلك معاً، لضمان أن تصل كل شحنة إلى صاحبها بأمان وشفافية.`;

const ARTICLES = [
  {
    title: "البند الأول: التزامات الشريك اللوجستي والمعايير المهنية",
    intro: "يلتزم الشريك اللوجستي بالآتي:",
    items: [
      {
        heading: "الدقة في التوصيل والالتزام بالمواعيد",
        body: "الالتزام الصارم بالمواعيد المتفق عليها مع التجار والمستهلكين، وإبلاغ الأطراف المعنية فور توقع أي تأخير مع ذكر سببه ومدته المتوقعة.",
      },
      {
        heading: "سلامة الشحنات والتعامل الاحترافي معها",
        body: "التعامل مع جميع الشحنات بعناية وأمانة تامة، وضمان وصولها بحالة سليمة، والالتزام بإجراءات الاستلام والتسليم الموثقة التي تحفظ حقوق جميع الأطراف.",
      },
      {
        heading: "الشفافية في التتبع والتوثيق",
        body: "توفير بيانات تتبع دقيقة وفي الوقت الفعلي، وحفظ سجلات التسليم الموقعة لمدة لا تقل عن ستة أشهر، وإتاحتها لمنصة يمن ضمان عند الطلب.",
      },
      {
        heading: "الامتثال للمعايير واللوائح",
        body: "ضمان توافق جميع العمليات اللوجستية مع القوانين النافذة ومعايير منصة يمن ضمان، بما يشمل سياسات التأمين على الشحنات ومتطلبات السلامة.",
      },
      {
        heading: "تعيين مسؤول الشكاوى المستقل",
        body: "يلتزم الشريك اللوجستي بتعيين شخص على مستوى إداري — مستقل تماماً عن فريق التشغيل الميداني — مخصص للتعامل مع الشكاوى عالية المستوى والنزاعات المتعلقة بالشحنات. يجب إخطار منصة يمن ضمان باسم هذا المسؤول وبيانات التواصل معه، وتحديثها فور أي تغيير.",
        isNew: true,
      },
      {
        heading: "عرض الخط الساخن لمنصة يمن ضمان",
        body: "يلتزم الشريك اللوجستي بطباعة رقم الخط الساخن لمنصة يمن ضمان بشكل بارز على جميع الفواتير، وبطاقات الشحن، والمنصات الرقمية (الموقع الإلكتروني، واتساب للأعمال، التطبيق، حسابات التواصل الاجتماعي)، بوصفه ضمانة للمستهلك والتاجر وعلامة على الانتماء لشبكة الثقة الوطنية.",
        isNew: true,
      },
    ],
  },
  {
    title: "البند الثاني: التفويض القانوني وآليات حل النزاعات",
    intro: 'بموجب هذا الميثاق، يمنح الشريك اللوجستي منصة "يمن ضمان" تفويضاً قانونياً بصفتها "وسيطاً محايداً" للقيام بالصلاحيات التالية:',
    items: [
      {
        heading: "التحقيق في حوادث الشحن",
        body: "تفويض المنصة في الاطلاع على سجلات التسليم وبيانات التتبع والوثائق ذات الصلة لغرض التحقيق في شكاوى التأخير أو الفقدان أو التلف، وإصدار تقرير فني محايد.",
      },
      {
        heading: "المرجعية الملزمة في النزاعات",
        body: "يقر الشريك اللوجستي بأن قرارات \"لجنة فض النزاعات\" في المنصة المتعلقة بنزاعات الشحن هي قرارات نهائية وملزمة للطرفين.",
      },
      {
        heading: "الإجراءات الاحترازية عند الإخفاق الجسيم",
        body: "في حال ثبوت إهمال جسيم أو فقدان متعمد للشحنات، يخول الشريك اللوجستي المنصة صلاحية تعليق العمليات المشتركة مؤقتاً حتى اتخاذ القرار النهائي من لجنة فض النزاعات، مع التزام المنصة بإجراء تحقيق شفاف خلال 72 ساعة من تاريخ الإحالة.",
      },
    ],
  },
];

export default function LogisticsCharter() {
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
              ميثاق الشريك اللوجستي
            </h1>
            <p style={{ color: LIGHT_GOLD, fontSize: 12, margin: 0 }}>
              منصة يمن ضمان — Yemen Daman Logistics Partner Charter (LPC) · الإصدار 1.0
            </p>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 860, margin: "0 auto", padding: "32px 24px 64px" }}>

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
              🚚
            </div>
            <h2 style={{ color: "#fff", fontSize: 26, fontWeight: 900, margin: "0 0 8px" }}>
              ميثاق الشريك اللوجستي
            </h2>
            <p style={{ color: LIGHT_GOLD, fontSize: 14, margin: "0 0 16px", letterSpacing: "0.05em" }}>
              LOGISTICS PARTNER CHARTER — YEMEN DAMAN TRUST INITIATIVE (YTI)
            </p>
            <div style={{ display: "flex", justifyContent: "center", gap: 8, flexWrap: "wrap" }}>
              {["وثيقة قانونية ملزمة", "معتمدة رقمياً", "إصدار 1.0", "للشركاء اللوجستيين فقط"].map((tag) => (
                <span key={tag} style={{
                  background: "rgba(200,157,61,0.2)", border: `1px solid ${GOLD}60`,
                  borderRadius: 20, padding: "4px 14px", color: LIGHT_GOLD, fontSize: 12, fontWeight: 700,
                }}>
                  {tag}
                </span>
              ))}
            </div>
          </div>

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

            {/* Articles */}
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
                  {article.items.map((item, ii) => (
                    <div key={ii} style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
                      <div style={{ width: 28, height: 28, borderRadius: "50%", flexShrink: 0,
                                     background: item.isNew ? "#B8860B" : GOLD,
                                     display: "flex", alignItems: "center", justifyContent: "center",
                                     color: "#fff", fontSize: 13, fontWeight: 900, marginTop: 2 }}>
                        {ii + 1}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                          <p style={{ color: GREEN, fontSize: 14, fontWeight: 800, margin: 0 }}>{item.heading}</p>
                          {item.isNew && (
                            <span style={{ fontSize: 10, fontWeight: 800, color: "#fff",
                                           background: "#B8860B", borderRadius: 6, padding: "2px 7px" }}>جديد</span>
                          )}
                        </div>
                        <p style={{ color: TEXT, fontSize: 13, lineHeight: "1.9", margin: 0 }}>{item.body}</p>
                      </div>
                    </div>
                  ))}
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
              <p style={{ color: TEXT, fontSize: 13, lineHeight: "2", margin: 0, paddingRight: 12 }}>
                تحتفظ المنصة بالحق في إنهاء شراكة الشريك اللوجستي في حال الإخلال المتكرر بمعايير التسليم، أو ثبوت التلاعب بالشحنات أو سجلات التتبع، أو الإخفاق المتكرر في التعاون مع إجراءات فض النزاعات، وذلك بعد منح الشريك فرصة كافية للتوضيح.
              </p>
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
                  ⚖️ يعتبر الضغط على زر "موافق" أو "تسجيل" بمثابة توقيع إلكتروني ملزم على هذا الميثاق، وإقرار بالقبول الكامل لكافة بنوده بما يشمل تعيين مسؤول الشكاوى المستقل وعرض الخط الساخن لمنصة يمن ضمان على الفواتير وجميع المنصات الرقمية.
                </p>
              </div>
            </section>

          </div>
        </div>

        <div style={{ textAlign: "center" }}>
          <p style={{ color: "#888", fontSize: 12 }}>
            منصة يمن ضمان © {new Date().getFullYear()} — المنصة الوطنية للثقة الرقمية والتجارة الإلكترونية
          </p>
          <p style={{ color: "#aaa", fontSize: 11, marginTop: 4 }}>
            Yemen Daman Trust Initiative (YTI) — Logistics Partner Charter v1.0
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
