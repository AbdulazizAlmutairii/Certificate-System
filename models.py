from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()

class Certificate(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    employee_name = db.Column(db.String(120), nullable=False)
    course_title = db.Column(db.String(200), nullable=False)
    issue_date = db.Column(db.String(50), nullable=False)
    logo_path = db.Column(db.String(200))
    pdf_path = db.Column(db.String(200))
