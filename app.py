import os
import pandas as pd
import re
from flask import Flask, render_template, request, redirect, url_for, send_from_directory, jsonify
from werkzeug.utils import secure_filename
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import black, blue
from models import db, Certificate
from forms import CertificateForm
from config import Config

# مكتبات دعم العربية
import arabic_reshaper
from bidi.algorithm import get_display

app = Flask(__name__)
app.config.from_object(Config)
db.init_app(app)

# تسجيل الخطوط مع معالجة الأخطاء
def register_fonts():
    try:
        # خط عربي - تأكد من وجود الملف
        arabic_font_path = os.path.join("fonts", "GE_Dinar_One_Medium.ttf")
        if os.path.exists(arabic_font_path):
            pdfmetrics.registerFont(TTFont("Arabic", arabic_font_path))
        else:
            print(f"تحذير: لم يتم العثور على الخط العربي: {arabic_font_path}")
            
        # خط إنجليزي - تأكد من وجود الملف
        english_font_path = os.path.join("fonts", "calibri.ttf")
        if os.path.exists(english_font_path):
            pdfmetrics.registerFont(TTFont("English", english_font_path))
        else:
            print(f"تحذير: لم يتم العثور على الخط الإنجليزي: {english_font_path}")
            
    except Exception as e:
        print(f"خطأ في تسجيل الخطوط: {e}")

register_fonts()

with app.app_context():
    db.create_all()
    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)
    os.makedirs(app.config["CERT_FOLDER"], exist_ok=True)

def is_arabic(text):
    """فحص محسّن لتحديد النص العربي"""
    if not text or not isinstance(text, str):
        return False
    
    # البحث عن أحرف عربية
    arabic_pattern = re.compile(r'[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFE70-\uFEFF]')
    arabic_chars = len(arabic_pattern.findall(text))
    
    # البحث عن أحرف إنجليزية
    english_pattern = re.compile(r'[a-zA-Z]')
    english_chars = len(english_pattern.findall(text))
    
    # إذا كان هناك أحرف عربية أكثر من الإنجليزية
    return arabic_chars > english_chars

def format_text_for_pdf(text, is_arabic_text=None):
    """تنسيق النص للـ PDF مع دعم محسّن للعربية"""
    if not text:
        return "", "English"
    
    text = str(text).strip()
    
    if is_arabic_text is None:
        is_arabic_text = is_arabic(text)
    
    if is_arabic_text:
        try:
            # إعادة تشكيل النص العربي
            reshaped_text = arabic_reshaper.reshape(text)
            # ترتيب النص من اليمين إلى اليسار
            bidi_text = get_display(reshaped_text)
            return bidi_text, "Arabic"
        except Exception as e:
            print(f"خطأ في تنسيق النص العربي: {e}")
            return text, "Arabic"
    else:
        return text, "English"

def get_available_font(preferred_font):
    """الحصول على خط متاح"""
    try:
        # تجربة الخط المفضل
        canvas_test = canvas.Canvas("test.pdf")
        canvas_test.setFont(preferred_font, 12)
        return preferred_font
    except:
        # العودة للخط الافتراضي
        if preferred_font == "Arabic":
            return "Helvetica"  # خط افتراضي يدعم Unicode جزئياً
        else:
            return "Helvetica"

def draw_text_with_alignment(canvas_obj, text, x, y, font_name, font_size, is_arabic_text=False):
    """رسم النص مع محاذاة صحيحة"""
    try:
        available_font = get_available_font(font_name)
        canvas_obj.setFont(available_font, font_size)
        canvas_obj.setFillColor(black)
        
        if is_arabic_text and font_name == "Arabic":
            # للنص العربي - محاذاة من اليمين
            text_width = canvas_obj.stringWidth(text, available_font, font_size)
            canvas_obj.drawString(x - text_width/2, y, text)
        else:
            # للنص الإنجليزي - محاذاة عادية
            canvas_obj.drawCentredString(x, y, text)
    except Exception as e:
        print(f"خطأ في رسم النص: {e}")
        # العودة للخط الافتراضي
        canvas_obj.setFont("Helvetica", font_size)
        canvas_obj.drawCentredString(x, y, text)

def generate_pdf(cert: Certificate, logo_x=None, logo_y=None):
    """إنشاء PDF مع دعم محسّن للعربية والإنجليزية"""
    pdf_path = os.path.join(app.config["CERT_FOLDER"], f"certificate_{cert.id}.pdf")
    c = canvas.Canvas(pdf_path, pagesize=landscape(A4))
    width, height = landscape(A4)

    # الخلفية
    try:
        bg_path = "certificate_bg.png"
        if os.path.exists(bg_path):
            bg = ImageReader(bg_path)
            c.drawImage(bg, 0, 0, width, height)
        else:
            # خلفية بديلة
            c.setFillColor(blue)
            c.rect(0, 0, width, height, fill=True, stroke=False)
            c.setFillColor(black)
    except Exception as e:
        print(f"خطأ في تحميل الخلفية: {e}")
        # خلفية بسيطة
        c.setFillColor("lightblue")
        c.rect(0, 0, width, height, fill=True)

    # الشعار - الموضع الأصلي مع تعديل بسيط
    if cert.logo_path and os.path.exists(cert.logo_path):
        try:
            logo_width = 100
            logo_height = None
            # الموضع الأصلي مع إمكانية التخصيص
            if logo_x is None: 
                logo_x = width - logo_width - 60  # الموضع الأصلي
            if logo_y is None: 
                logo_y = height - 160  # الموضع الأصلي
            c.drawImage(cert.logo_path, logo_x, logo_y, 
                       width=logo_width, height=logo_height, 
                       preserveAspectRatio=True)
        except Exception as e:
            print(f"خطأ في تحميل الشعار: {e}")



    # اسم الموظف
    employee_text, employee_font = format_text_for_pdf(cert.employee_name)
    draw_text_with_alignment(c, employee_text, width/2, height/2 + 50, 
                           employee_font, 28, is_arabic(cert.employee_name))

    # عنوان الدورة
    course_text = cert.course_title
    if is_arabic(cert.employee_name):  # استخدام لغة الاسم لتحديد لغة الشهادة
        course_text = f"شارك في دورة: {course_text}"
    else:
        course_text = f"Participated in Course: {course_text}"
    
    formatted_course, course_font = format_text_for_pdf(course_text)
    draw_text_with_alignment(c, formatted_course, width/2, height/2, 
                           course_font, 20, is_arabic(course_text))

    # التاريخ
    date_text = cert.issue_date
    if is_arabic(cert.employee_name):
        date_text = f"التاريخ: {date_text}"
    else:
        date_text = f"Date: {date_text}"
    
    formatted_date, date_font = format_text_for_pdf(date_text)
    draw_text_with_alignment(c, formatted_date, width/2, height/2 - 40, 
                           date_font, 16, is_arabic(date_text))

   

    c.save()
    return pdf_path

def read_csv_flexible(file):
    """قراءة CSV مرنة مع دعم ترميزات وفواصل متعددة"""
    encodings = ['utf-8', 'utf-8-sig', 'cp1256', 'windows-1256', 'iso-8859-6', 'latin1']
    separators = [',', ';', '\t', '|']
    
    for encoding in encodings:
        for separator in separators:
            try:
                file.seek(0)
                df = pd.read_csv(file, encoding=encoding, sep=separator)
                
                # تنظيف الأعمدة
                df.columns = df.columns.str.strip().str.replace('\ufeff', '').str.replace('\"', '')
                
                # فحص وجود الأعمدة المطلوبة
                if len(df.columns) >= 3:
                    print(f"نجح قراءة CSV بترميز {encoding} وفاصل '{separator}'")
                    return df, None
                    
            except Exception as e:
                continue
    
    return None, "لا يمكن قراءة ملف CSV. تأكد من صيغة الملف والترميز."

# صفحة إدخال شهادة فردية
@app.route("/", methods=["GET", "POST"])
def index():
    form = CertificateForm()
    if form.validate_on_submit():
        logo_path = None
        if form.logo.data:
            filename = secure_filename(form.logo.data.filename)
            logo_path = os.path.join(app.config["UPLOAD_FOLDER"], filename)
            form.logo.data.save(logo_path)

        cert = Certificate(
            employee_name=form.employee_name.data.strip(),
            course_title=form.course_title.data.strip(),
            issue_date=form.issue_date.data,
            logo_path=logo_path,
        )
        db.session.add(cert)
        db.session.commit()
        
        try:
            cert.pdf_path = generate_pdf(cert)
            db.session.commit()
        except Exception as e:
            print(f"خطأ في إنشاء PDF: {e}")
            
        return redirect(url_for("list_certificates"))
    return render_template("index.html", form=form)

# صفحة رفع CSV مع شعار موحد
@app.route("/upload", methods=["GET", "POST"])
def upload():
    if request.method == "POST":
        file = request.files.get("file")
        logo_file = request.files.get("logo")
        
        if not file or not file.filename.endswith(".csv"):
            return "خطأ: يرجى رفع ملف CSV صحيح", 400
        
        # معالجة الشعار
        logo_path = None
        if logo_file and logo_file.filename:
            filename = secure_filename(logo_file.filename)
            logo_path = os.path.join(app.config["UPLOAD_FOLDER"], filename)
            logo_file.save(logo_path)

        # قراءة CSV
        df, error = read_csv_flexible(file)
        if error:
            return f"خطأ: {error}", 500

        # فحص الأعمدة المطلوبة
        required_columns = ['employee_name', 'course_title', 'issue_date']
        df_columns_lower = [col.lower().strip() for col in df.columns]
        
        # محاولة مطابقة الأعمدة
        column_mapping = {}
        for req_col in required_columns:
            found = False
            for df_col in df.columns:
                if req_col.lower() in df_col.lower().strip():
                    column_mapping[req_col] = df_col
                    found = True
                    break
            if not found:
                # البحث عن ترجمات عربية
                arabic_mappings = {
                    'employee_name': ['اسم الموظف', 'الاسم', 'اسم', 'name'],
                    'course_title': ['عنوان الدورة', 'الدورة', 'عنوان', 'course', 'title'],
                    'issue_date': ['تاريخ الإصدار', 'التاريخ', 'تاريخ', 'date']
                }
                
                for df_col in df.columns:
                    for arabic_term in arabic_mappings[req_col]:
                        if arabic_term in df_col.strip():
                            column_mapping[req_col] = df_col
                            found = True
                            break
                    if found:
                        break
        
        missing = [col for col in required_columns if col not in column_mapping]
        if missing:
            return f"""خطأ: الأعمدة المفقودة: {missing}<br>
                     الأعمدة الموجودة: {df.columns.tolist()}<br>
                     <br>الأعمدة المطلوبة:
                     <ul>
                     <li>employee_name أو اسم الموظف</li>
                     <li>course_title أو عنوان الدورة</li>
                     <li>issue_date أو التاريخ</li>
                     </ul>""", 400

        # إنشاء الشهادات
        success_count = 0
        error_count = 0
        
        for index, row in df.iterrows():
            try:
                cert = Certificate(
                    employee_name=str(row[column_mapping['employee_name']]).strip(),
                    course_title=str(row[column_mapping['course_title']]).strip(),
                    issue_date=str(row[column_mapping['issue_date']]).strip(),
                    logo_path=logo_path
                )
                db.session.add(cert)
                db.session.commit()
                
                try:
                    cert.pdf_path = generate_pdf(cert)
                    db.session.commit()
                    success_count += 1
                except Exception as e:
                    print(f"خطأ في إنشاء PDF للشهادة {cert.id}: {e}")
                    error_count += 1
                    
            except Exception as e:
                print(f"خطأ في إنشاء الشهادة للصف {index}: {e}")
                error_count += 1
        
        if success_count > 0:
            message = f"تم إنشاء {success_count} شهادة بنجاح"
            if error_count > 0:
                message += f" مع {error_count} خطأ"
            return redirect(url_for("list_certificates"))
        else:
            return f"خطأ: فشل في إنشاء جميع الشهادات ({error_count} أخطاء)", 500
            
    return render_template("upload.html")

# عرض جميع الشهادات
@app.route("/certificates")
def list_certificates():
    q = request.args.get("q", "")
    certs = Certificate.query
    if q:
        certs = certs.filter(
            db.or_(
                Certificate.employee_name.contains(q),
                Certificate.course_title.contains(q)
            )
        )
    certs = certs.order_by(Certificate.id.desc()).all()
    return render_template("list.html", certificates=certs)

# تحميل الشهادة
@app.route("/download/<int:cert_id>")
def download(cert_id):
    cert = Certificate.query.get_or_404(cert_id)
    if not cert.pdf_path or not os.path.exists(cert.pdf_path):
        try:
            cert.pdf_path = generate_pdf(cert)
            db.session.commit()
        except Exception as e:
            return f"خطأ في إنشاء PDF: {e}", 500
            
    return send_from_directory(
        app.config["CERT_FOLDER"], 
        os.path.basename(cert.pdf_path), 
        as_attachment=True,
        download_name=f"certificate_{cert.employee_name}_{cert.id}.pdf"
    )

# إعادة إنشاء PDF
@app.route("/regenerate/<int:cert_id>")
def regenerate_pdf(cert_id):
    cert = Certificate.query.get_or_404(cert_id)
    try:
        cert.pdf_path = generate_pdf(cert)
        db.session.commit()
        return redirect(url_for("list_certificates"))
    except Exception as e:
        return f"خطأ في إعادة إنشاء PDF: {e}", 500

# API للشهادة
@app.route("/api/certificate/<int:cert_id>")
def api_certificate(cert_id):
    cert = Certificate.query.get_or_404(cert_id)
    return jsonify({
        "id": cert.id,
        "employee_name": cert.employee_name,
        "course_title": cert.course_title,
        "issue_date": cert.issue_date,
        "pdf_url": url_for("download", cert_id=cert.id, _external=True),
        "is_arabic": is_arabic(cert.employee_name)
    })


if __name__ == "__main__":
    app.run(debug=True)