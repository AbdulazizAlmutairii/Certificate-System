from flask_wtf import FlaskForm
from wtforms import StringField, SubmitField, FileField
from wtforms.validators import DataRequired

class CertificateForm(FlaskForm):
    employee_name = StringField("اسم الموظف", validators=[DataRequired()])
    course_title = StringField("عنوان الدورة", validators=[DataRequired()])
    issue_date = StringField("تاريخ الإصدار", validators=[DataRequired()])
    logo = FileField("شعار المعهد")
    submit = SubmitField("إنشاء شهادة")
