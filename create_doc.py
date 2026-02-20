"""
Script to create a professional Arabic RTL Word document describing
the Al-Fayd Commercial Complex management system with screenshots.
"""
from docx import Document
from docx.shared import Inches, Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
import os

# Screenshot paths
BRAIN = r"C:\Users\2025\.gemini\antigravity\brain\8a5346b6-afeb-4faa-bef4-3ba269346abb"
SCREENSHOTS = {
    "dashboard": os.path.join(BRAIN, "dashboard_verification_1771549688716.png"),
    "pos": os.path.join(BRAIN, "pos_cart_added_1771549737132.png"),
    "inventory": os.path.join(BRAIN, "page_inventory_1771552735978.png"),
}

# Use earlier screenshots if available, fallback to first available
for key in ["dashboard", "pos", "inventory"]:
    if not os.path.exists(SCREENSHOTS[key]):
        # Try to find any matching screenshot
        for f in os.listdir(BRAIN):
            if f.startswith(f"page_{key}") and f.endswith(".png"):
                SCREENSHOTS[key] = os.path.join(BRAIN, f)
                break

OUTPUT = r"C:\Users\2025\Desktop\عرض_نظام_مجمع_الفيض_التجاري.docx"

def set_rtl_paragraph(paragraph):
    """Set paragraph to RTL direction."""
    pPr = paragraph._p.get_or_add_pPr()
    bidi = OxmlElement('w:bidi')
    bidi.set(qn('w:val'), '1')
    pPr.append(bidi)
    jc = OxmlElement('w:jc')
    jc.set(qn('w:val'), 'right')
    pPr.append(jc)

def set_rtl_run(run):
    """Set run to RTL direction."""
    rPr = run._r.get_or_add_rPr()
    rtl = OxmlElement('w:rtl')
    rtl.set(qn('w:val'), '1')
    rPr.append(rtl)

def add_rtl_heading(doc, text, level=1, color=None):
    """Add an RTL heading."""
    heading = doc.add_heading(level=level)
    set_rtl_paragraph(heading)
    heading.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run = heading.add_run(text)
    set_rtl_run(run)
    run.font.name = 'Arial'
    if color:
        run.font.color.rgb = color
    return heading

def add_rtl_paragraph(doc, text, bold=False, size=12, color=None, align='right'):
    """Add an RTL paragraph."""
    p = doc.add_paragraph()
    set_rtl_paragraph(p)
    if align == 'center':
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    elif align == 'right':
        p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run = p.add_run(text)
    set_rtl_run(run)
    run.font.name = 'Arial'
    run.font.size = Pt(size)
    run.bold = bold
    if color:
        run.font.color.rgb = color
    return p

def add_screenshot(doc, path, caption, width=6.0):
    """Add a screenshot with caption."""
    if os.path.exists(path):
        # Add image centered
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run()
        run.add_picture(path, width=Inches(width))
        
        # Caption
        cap = doc.add_paragraph()
        cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
        set_rtl_paragraph(cap)
        r = cap.add_run(caption)
        set_rtl_run(r)
        r.font.name = 'Arial'
        r.font.size = Pt(10)
        r.font.color.rgb = RGBColor(100, 100, 100)
        r.italic = True
    else:
        add_rtl_paragraph(doc, f"[لقطة شاشة: {caption}]", size=10, color=RGBColor(150, 150, 150))

def add_separator(doc):
    """Add a horizontal line separator."""
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run("━" * 60)
    run.font.size = Pt(8)
    run.font.color.rgb = RGBColor(200, 200, 200)

def create_document():
    doc = Document()
    
    # Set default RTL direction for document
    sectPr = doc.sections[0]._sectPr
    bidi = OxmlElement('w:bidi')
    bidi.set(qn('w:val'), '1')
    
    # Set page margins
    for section in doc.sections:
        section.top_margin = Cm(2)
        section.bottom_margin = Cm(2)
        section.left_margin = Cm(2.5)
        section.right_margin = Cm(2.5)

    # ==================== COVER PAGE ====================
    # Add spacing before title
    for _ in range(4):
        doc.add_paragraph()
    
    # Title
    title = doc.add_paragraph()
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = title.add_run("مجمع الفيض التجاري")
    set_rtl_run(run)
    run.font.name = 'Arial'
    run.font.size = Pt(36)
    run.bold = True
    run.font.color.rgb = RGBColor(26, 35, 126)  # Navy
    
    # Subtitle
    sub = doc.add_paragraph()
    sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = sub.add_run("نظام الإدارة المتكامل")
    set_rtl_run(run)
    run.font.name = 'Arial'
    run.font.size = Pt(24)
    run.font.color.rgb = RGBColor(76, 175, 80)  # Green

    # Description line
    desc = doc.add_paragraph()
    desc.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = desc.add_run("حلول ذكية لإدارة المبيعات والمخزون والمشتريات")
    set_rtl_run(run)
    run.font.name = 'Arial'
    run.font.size = Pt(14)
    run.font.color.rgb = RGBColor(100, 100, 100)

    doc.add_paragraph()
    doc.add_paragraph()
    
    # Version info
    ver = doc.add_paragraph()
    ver.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = ver.add_run("الإصدار 1.0  |  2025")
    set_rtl_run(run)
    run.font.name = 'Arial'
    run.font.size = Pt(12)
    run.font.color.rgb = RGBColor(150, 150, 150)
    
    # Page break
    doc.add_page_break()
    
    # ==================== TABLE OF CONTENTS ====================
    add_rtl_heading(doc, "فهرس المحتويات", level=1, color=RGBColor(26, 35, 126))
    add_separator(doc)
    
    toc_items = [
        "١. نبذة عن النظام",
        "٢. لوحة التحكم الرئيسية",
        "٣. نظام نقطة البيع (POS)",
        "٤. إدارة المخزن",
        "٥. إدارة الموردين",
        "٦. إدارة المشتريات",
        "٧. نظام التقارير",
        "٨. المميزات التقنية",
        "٩. معلومات التواصل",
    ]
    for item in toc_items:
        add_rtl_paragraph(doc, item, size=14)
    
    doc.add_page_break()
    
    # ==================== SECTION 1: ABOUT ====================
    add_rtl_heading(doc, "١. نبذة عن النظام", level=1, color=RGBColor(26, 35, 126))
    add_separator(doc)
    
    add_rtl_paragraph(doc, 
        "نظام مجمع الفيض التجاري هو نظام إدارة متكامل مصمم خصيصاً لإدارة المجمعات التجارية والمحلات. "
        "يوفر النظام حلولاً شاملة لإدارة المبيعات والمخزون والمشتريات والتقارير المالية، "
        "مع واجهة مستخدم عربية احترافية تعمل من اليمين إلى اليسار.",
        size=13)
    
    add_rtl_paragraph(doc, "أهم مميزات النظام:", bold=True, size=14, color=RGBColor(26, 35, 126))
    
    features = [
        "✅ واجهة مستخدم عربية كاملة من اليمين إلى اليسار (RTL)",
        "✅ نظام نقطة بيع متقدم مع دعم مسح الباركود",
        "✅ إدارة مخزون ذكية مع تنبيهات نقص المخزون",
        "✅ إدارة الموردين وطلبات الشراء",
        "✅ تقارير مبيعات يومية وشهرية وسنوية",
        "✅ إصدار فواتير بصيغة PDF",
        "✅ توليد وطباعة الباركود للمنتجات",
        "✅ تصدير التقارير بصيغة PDF و CSV",
        "✅ يعمل على الكمبيوتر والهاتف المحمول",
        "✅ تصميم عصري واحترافي",
    ]
    for feat in features:
        add_rtl_paragraph(doc, feat, size=12)
    
    doc.add_page_break()
    
    # ==================== SECTION 2: DASHBOARD ====================
    add_rtl_heading(doc, "٢. لوحة التحكم الرئيسية", level=1, color=RGBColor(26, 35, 126))
    add_separator(doc)
    
    add_rtl_paragraph(doc,
        "لوحة التحكم هي الصفحة الرئيسية للنظام، وتوفر نظرة شاملة وسريعة على أداء المجمع التجاري. "
        "تعرض اللوحة مجموعة من الإحصائيات والرسوم البيانية التفاعلية التي تساعد في اتخاذ القرارات.",
        size=13)
    
    add_rtl_paragraph(doc, "تتضمن لوحة التحكم:", bold=True, size=13)
    
    dashboard_features = [
        "📊 بطاقات إحصائية: مبيعات اليوم، مبيعات الشهر، إجمالي المنتجات، تنبيهات نقص المخزون",
        "📈 رسم بياني لمبيعات آخر 7 أيام",
        "🏆 أكثر المنتجات مبيعاً",
        "📦 توزيع الفئات حسب الكمية",
        "💰 ملخص الأرباح",
        "⚠️ جدول تنبيهات نقص المخزون",
    ]
    for feat in dashboard_features:
        add_rtl_paragraph(doc, feat, size=12)
    
    doc.add_paragraph()
    add_screenshot(doc, SCREENSHOTS["dashboard"], "شكل (١): لوحة التحكم الرئيسية - عرض الإحصائيات والرسوم البيانية")
    
    doc.add_page_break()
    
    # ==================== SECTION 3: POS ====================
    add_rtl_heading(doc, "٣. نظام نقطة البيع (POS)", level=1, color=RGBColor(26, 35, 126))
    add_separator(doc)
    
    add_rtl_paragraph(doc,
        "نظام نقطة البيع هو قلب العمليات اليومية في المجمع التجاري. يتيح للموظفين إجراء عمليات البيع "
        "بسرعة وكفاءة عالية من خلال مسح الباركود أو الاختيار السريع للمنتجات.",
        size=13)
    
    add_rtl_paragraph(doc, "مميزات نقطة البيع:", bold=True, size=13)
    
    pos_features = [
        "🔍 مسح الباركود بالماسح الضوئي أو إدخال الرقم يدوياً",
        "🛒 سلة مشتريات ذكية مع تحكم بالكميات (زيادة / نقصان / حذف)",
        "🔥 أزرار منتجات سريعة للمنتجات الأكثر مبيعاً",
        "💳 اختيار طريقة الدفع: نقدي / بطاقة / آجل",
        "👤 إدخال اسم الزبون (اختياري)",
        "🧾 إصدار فاتورة PDF تلقائياً عند إتمام البيع",
        "🔊 تنبيه صوتي عند مسح المنتج بنجاح أو عدم العثور عليه",
        "📱 يعمل على الكمبيوتر والهاتف المحمول",
    ]
    for feat in pos_features:
        add_rtl_paragraph(doc, feat, size=12)
    
    doc.add_paragraph()
    add_screenshot(doc, SCREENSHOTS["pos"], "شكل (٢): نظام نقطة البيع - عرض سلة المشتريات والمنتجات السريعة")
    
    doc.add_page_break()
    
    # ==================== SECTION 4: INVENTORY ====================
    add_rtl_heading(doc, "٤. إدارة المخزن", level=1, color=RGBColor(26, 35, 126))
    add_separator(doc)
    
    add_rtl_paragraph(doc,
        "نظام إدارة المخزن يتيح لك متابعة جميع المنتجات في مجمعك التجاري بشكل دقيق ومنظم. "
        "يمكنك إضافة منتجات جديدة، تعديل الأسعار والكميات، وتوليد باركود للمنتجات التي لا تحمل باركود أصلي.",
        size=13)
    
    add_rtl_paragraph(doc, "مميزات إدارة المخزن:", bold=True, size=13)
    
    inv_features = [
        "📦 عرض جميع المنتجات مع التفاصيل (الاسم، السعر، الكمية، الفئة)",
        "🔍 بحث سريع عن المنتجات بالاسم أو الباركود",
        "📂 تصنيف المنتجات حسب الفئات (أجهزة منزلية، إلكترونيات، أثاث...)",
        "➕ إضافة منتجات جديدة مع جميع التفاصيل",
        "✏️ تعديل بيانات المنتجات الحالية",
        "🏷️ توليد باركود تلقائي وطباعته",
        "📊 مؤشرات مستوى المخزون (عالي / متوسط / منخفض) بألوان مميزة",
        "🔢 تتبع الأرقام التسلسلية للأجهزة الإلكترونية",
    ]
    for feat in inv_features:
        add_rtl_paragraph(doc, feat, size=12)
    
    doc.add_paragraph()
    add_screenshot(doc, SCREENSHOTS["inventory"], "شكل (٣): إدارة المخزن - عرض المنتجات مع مؤشرات المخزون")
    
    doc.add_page_break()
    
    # ==================== SECTION 5: SUPPLIERS ====================
    add_rtl_heading(doc, "٥. إدارة الموردين", level=1, color=RGBColor(26, 35, 126))
    add_separator(doc)
    
    add_rtl_paragraph(doc,
        "يتيح قسم إدارة الموردين تسجيل ومتابعة جميع الموردين الذين تتعامل معهم. "
        "يمكنك إضافة بيانات المورد وربطها بطلبات الشراء لتسهيل العمليات التجارية.",
        size=13)
    
    add_rtl_paragraph(doc, "مميزات إدارة الموردين:", bold=True, size=13)
    
    sup_features = [
        "🏭 عرض الموردين على شكل بطاقات احترافية",
        "📞 حفظ بيانات التواصل (الاسم، الهاتف، العنوان)",
        "🔍 بحث سريع عن الموردين",
        "➕ إضافة موردين جدد",
        "✏️ تعديل بيانات الموردين",
        "🗑️ حذف الموردين",
        "🔗 ربط الموردين بطلبات الشراء تلقائياً",
    ]
    for feat in sup_features:
        add_rtl_paragraph(doc, feat, size=12)
    
    doc.add_page_break()
    
    # ==================== SECTION 6: PURCHASES ====================
    add_rtl_heading(doc, "٦. إدارة المشتريات", level=1, color=RGBColor(26, 35, 126))
    add_separator(doc)
    
    add_rtl_paragraph(doc,
        "نظام إدارة المشتريات يتيح لك إنشاء طلبات شراء من الموردين وتسجيل جميع التفاصيل المالية. "
        "عند تأكيد طلب الشراء، يتم تحديث المخزون تلقائياً بالكميات المشتراة.",
        size=13)
    
    add_rtl_paragraph(doc, "مميزات إدارة المشتريات:", bold=True, size=13)
    
    pur_features = [
        "📋 إنشاء طلبات شراء جديدة",
        "🏭 اختيار المورد من القائمة",
        "📦 إضافة عدة منتجات في طلب واحد",
        "💰 تحديد سعر التكلفة والكمية لكل منتج",
        "🔄 تحديث المخزون تلقائياً عند تأكيد الطلب",
        "📊 حساب إجمالي مبلغ الطلب تلقائياً",
        "📜 عرض سجل جميع المشتريات السابقة",
        "🗑️ إمكانية حذف طلبات الشراء",
    ]
    for feat in pur_features:
        add_rtl_paragraph(doc, feat, size=12)
    
    doc.add_page_break()
    
    # ==================== SECTION 7: REPORTS ====================
    add_rtl_heading(doc, "٧. نظام التقارير", level=1, color=RGBColor(26, 35, 126))
    add_separator(doc)
    
    add_rtl_paragraph(doc,
        "نظام التقارير يوفر رؤية تحليلية شاملة لأداء المجمع التجاري. "
        "يمكنك الاطلاع على تقارير المبيعات وتقارير المخزون بفترات زمنية مختلفة، "
        "وتصدير البيانات بصيغ متعددة.",
        size=13)
    
    add_rtl_paragraph(doc, "تقارير المبيعات:", bold=True, size=13, color=RGBColor(76, 175, 80))
    
    sales_report = [
        "📊 تقارير يومية / شهرية / سنوية",
        "💰 إجمالي الإيرادات والأرباح",
        "📈 عدد المعاملات ومتوسط قيمة الفاتورة",
        "🏆 أكثر المنتجات مبيعاً مع تفاصيل الأرباح",
        "📉 رسوم بيانية لاتجاهات المبيعات والأرباح",
        "📜 سجل المبيعات الأخيرة مع التفاصيل",
    ]
    for feat in sales_report:
        add_rtl_paragraph(doc, feat, size=12)
    
    add_rtl_paragraph(doc, "تقارير المخزون:", bold=True, size=13, color=RGBColor(76, 175, 80))
    
    inv_report = [
        "📦 القيمة السوقية الإجمالية للمخزون",
        "💵 قيمة التكلفة الإجمالية",
        "💰 الربح المحتمل من المخزون الحالي",
        "📊 جدول تفصيلي بجميع المنتجات مع الكميات والأسعار",
        "📈 رسم بياني لتوزيع المخزون حسب الفئات",
    ]
    for feat in inv_report:
        add_rtl_paragraph(doc, feat, size=12)
    
    add_rtl_paragraph(doc, "خيارات التصدير:", bold=True, size=13, color=RGBColor(76, 175, 80))
    add_rtl_paragraph(doc, "📄 تصدير بصيغة PDF - مستند احترافي جاهز للطباعة", size=12)
    add_rtl_paragraph(doc, "📊 تصدير بصيغة CSV - ملف بيانات يمكن فتحه في Excel", size=12)
    
    doc.add_page_break()
    
    # ==================== SECTION 8: TECHNICAL ====================
    add_rtl_heading(doc, "٨. المميزات التقنية", level=1, color=RGBColor(26, 35, 126))
    add_separator(doc)
    
    # Create a table for technical specs
    table = doc.add_table(rows=9, cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.style = 'Light Grid Accent 1'
    
    specs = [
        ("الواجهة", "واجهة ويب حديثة تعمل على جميع المتصفحات"),
        ("اللغة", "عربية بالكامل مع دعم RTL"),
        ("التوافق", "كمبيوتر، تابلت، هاتف محمول (تصميم متجاوب)"),
        ("التقنيات", "React + TypeScript + Vite"),
        ("الرسوم البيانية", "Recharts (رسوم بيانية تفاعلية)"),
        ("الفواتير", "jsPDF (إنشاء فواتير PDF)"),
        ("الباركود", "JsBarcode (توليد وطباعة الباركود)"),
        ("الخط", "Cairo (خط عربي احترافي من Google Fonts)"),
        ("الأمان", "بيانات محلية محمية على الجهاز"),
    ]
    
    for i, (key, val) in enumerate(specs):
        # Right column (key)
        cell0 = table.cell(i, 1)
        p = cell0.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        run = p.add_run(key)
        run.bold = True
        run.font.name = 'Arial'
        run.font.size = Pt(11)
        
        # Left column (value)
        cell1 = table.cell(i, 0)
        p = cell1.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        run = p.add_run(val)
        run.font.name = 'Arial'
        run.font.size = Pt(11)
    
    doc.add_page_break()
    
    # ==================== SECTION 9: CONTACT ====================
    add_rtl_heading(doc, "٩. معلومات التواصل", level=1, color=RGBColor(26, 35, 126))
    add_separator(doc)
    
    for _ in range(2):
        doc.add_paragraph()
    
    contact_title = doc.add_paragraph()
    contact_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = contact_title.add_run("مجمع الفيض التجاري")
    set_rtl_run(run)
    run.font.name = 'Arial'
    run.font.size = Pt(22)
    run.bold = True
    run.font.color.rgb = RGBColor(26, 35, 126)
    
    add_rtl_paragraph(doc, "نظام الإدارة المتكامل - الإصدار 1.0", size=14, align='center')
    
    doc.add_paragraph()
    
    add_rtl_paragraph(doc, "للاستفسارات والدعم الفني:", bold=True, size=14, align='center')
    add_rtl_paragraph(doc, "📧 البريد الإلكتروني: info@alfayd.com", size=13, align='center')
    add_rtl_paragraph(doc, "📱 الهاتف: +964 XXXX XXXX", size=13, align='center')
    
    doc.add_paragraph()
    doc.add_paragraph()
    
    footer = doc.add_paragraph()
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = footer.add_run("© 2025 مجمع الفيض التجاري - جميع الحقوق محفوظة")
    set_rtl_run(run)
    run.font.name = 'Arial'
    run.font.size = Pt(10)
    run.font.color.rgb = RGBColor(150, 150, 150)
    
    # Save
    doc.save(OUTPUT)
    print(f"✅ تم إنشاء الملف بنجاح: {OUTPUT}")

if __name__ == "__main__":
    create_document()
