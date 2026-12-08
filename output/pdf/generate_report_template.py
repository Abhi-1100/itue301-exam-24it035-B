from pathlib import Path
from reportlab.lib import colors
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether

OUT = Path(__file__).with_name('[RollNo]_SetB_Report.pdf')
INK, TEAL, MUTED = HexColor('#17333b'), HexColor('#087f83'), HexColor('#657b81')
PALE, LINE = HexColor('#eaf4f3'), HexColor('#dce7e9')
styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name='Cover', parent=styles['Title'], fontName='Helvetica-Bold', fontSize=29, leading=34, textColor=INK, spaceAfter=8))
styles.add(ParagraphStyle(name='Sub', parent=styles['Normal'], fontSize=10, leading=14, textColor=MUTED, spaceAfter=6))
styles.add(ParagraphStyle(name='H', parent=styles['Heading2'], fontName='Helvetica-Bold', fontSize=15, leading=19, textColor=INK, spaceBefore=5, spaceAfter=6))
styles.add(ParagraphStyle(name='H3x', parent=styles['Heading3'], fontName='Helvetica-Bold', fontSize=10.5, leading=13, textColor=TEAL, spaceBefore=4, spaceAfter=3))
styles.add(ParagraphStyle(name='Bodyx', parent=styles['BodyText'], fontSize=9, leading=12, textColor=INK, spaceAfter=4))
styles.add(ParagraphStyle(name='Smallx', parent=styles['BodyText'], fontSize=8, leading=10, textColor=MUTED, spaceAfter=3))
styles.add(ParagraphStyle(name='Cell', parent=styles['BodyText'], fontSize=8, leading=10, textColor=INK))
styles.add(ParagraphStyle(name='CellW', parent=styles['BodyText'], fontName='Helvetica-Bold', fontSize=8, leading=10, textColor=colors.white))

def P(text, style='Bodyx'):
    return Paragraph(text, styles[style])

def table(rows, widths, header=True, heights=None):
    data = [[P(str(c), 'CellW' if header and i == 0 else 'Cell') for c in row] for i, row in enumerate(rows)]
    t = Table(data, colWidths=widths, rowHeights=heights, repeatRows=1 if header else 0)
    commands = [('BOX',(0,0),(-1,-1),.55,LINE),('INNERGRID',(0,0),(-1,-1),.35,LINE),('VALIGN',(0,0),(-1,-1),'MIDDLE'),('LEFTPADDING',(0,0),(-1,-1),6),('RIGHTPADDING',(0,0),(-1,-1),6),('TOPPADDING',(0,0),(-1,-1),5),('BOTTOMPADDING',(0,0),(-1,-1),5)]
    if header:
        commands.append(('BACKGROUND',(0,0),(-1,0),TEAL))
    t.setStyle(TableStyle(commands))
    return t

def footer(canvas, doc):
    canvas.saveState(); w, _ = A4
    canvas.setStrokeColor(LINE); canvas.line(20*mm, 15*mm, w-20*mm, 15*mm)
    canvas.setFont('Helvetica', 8); canvas.setFillColor(MUTED)
    canvas.drawString(20*mm, 10*mm, 'ITUE301 SET B | MediSlot | Report template')
    canvas.drawRightString(w-20*mm, 10*mm, str(doc.page)); canvas.restoreState()

doc = SimpleDocTemplate(str(OUT), pagesize=A4, rightMargin=20*mm, leftMargin=20*mm, topMargin=17*mm, bottomMargin=21*mm, title='MediSlot ITUE301 SET B Report Template', author='MediSlot practical report template')
s = [Spacer(1, 8*mm), P('MediSlot', 'Cover'), P('ITUE301 Advanced Web Development Frameworks - SET B', 'Sub')]
s += [table([['Student name','________________________________'],['Roll number','________________________________'],['Batch','________________________________'],['Submission date','________________________________']], [42*mm,115*mm], header=False, heights=[10*mm]*4), Spacer(1,5*mm), P('Report status','H'), P('Template prepared. This copy contains no fabricated screenshots, timings, database results or test claims. Complete the evidence checklist with captures from your own running project before submission.'), P('Project summary','H'), P('MediSlot is a clinic appointment booking application. Patients register, authenticate, choose an available doctor and slot, select an in-person or video visit, and manage their appointment history. Doctors advance a visit through its status workflow.'), P('Architecture','H3x'), P('React + Vite client -> Express REST API -> MongoDB via Mongoose. JWT protects patient and doctor routes. Node-cache stores the public doctor list; an in-process EventEmitter starts reminder work after booking.'), P('Implementation coverage','H3x')]
s += [table([['Task','Implementation area','Evidence to add'],['1','React pages, routing, AuthContext, protected routes, appointment card','Frontend screenshots'],['2','Fetch API, filters, cancellation, lazy DoctorPanel','Two builds and Network capture'],['3','Eight REST endpoints, JWT, middleware and JSON errors','Postman captures'],['4','Three Mongoose models, validation, indexes and seed data','Compass document and error response'],['5','60-second cache, invalidation and async reminder event','MISS/HIT and server log captures']], [13*mm,83*mm,61*mm]), PageBreak()]
s += [P('API and measured results','H'), P('Richardson Maturity Model: Level 2. The API uses resource-oriented URLs, HTTP methods, status codes and JSON representations. It has no hypermedia controls to guide clients through available actions, so it does not reach Level 3.'), P('Lazy-loading build comparison','H3x')]
s += [table([['Build','Main JS bundle','DoctorPanel chunk'],['Before lazy loading','276.99 kB','Included in main bundle'],['After lazy loading','276.58 kB','2.48 kB']], [44*mm,57*mm,56*mm]), Spacer(1,3*mm), P('Slow 3G browser observation: Not captured; use the checklist on page 3.'), P('Cache timing table (record three actual response times per row)','H3x')]
s += [table([['Request','1','2','3','Average'],['MISS','Not measured','Not measured','Not measured','Not measured'],['HIT','Not measured','Not measured','Not measured','Not measured']], [33*mm,28*mm,28*mm,28*mm,40*mm]), Spacer(1,3*mm), P('Performance interpretation: pending real MongoDB-backed request timings.'), P('Database error evidence','H3x'), P('No database error was captured because MongoDB was not reachable. Capture a real validation or duplicate-key response here.'), P('Local middleware smoke checks: missing and invalid JWT = 401; wrong roles = 403; unknown route = 404.'), P('Concurrency check: show two overlapping bookings for the same doctor, date and slot; record the winning response and duplicate-key conflict response.','Smallx'), P('Scaling analysis','H3x'), P('Three processes have separate node-cache values and in-process EventEmitter listeners. Use shared Redis caching with distributed invalidation and a message broker or durable queue. MongoDB atomic unique constraints protect concurrent bookings; stateless API instances share durable services.'), PageBreak()]
s += [P('Screenshot and runtime evidence checklist','H'), P('Place genuine screenshots in the empty frames after completing the local run. The empty frames are intentional placeholders.','Sub')]
evidence = [('1. MyAppointmentsPage','AppointmentCards plus status and visit-type filters.'),('2. Successful booking','Postman response with HTTP 201 and appointment number.'),('3. Duplicate booking','Postman response with HTTP 409 for an occupied doctor/date/time.'),('4. Lazy chunk build','Actual build output showing a separate DoctorPanel chunk.'),('5. Slow 3G network','DevTools Network: no doctor chunk on a normal page; chunk arrives on /doctor.'),('6. Cache headers','Postman response headers show X-Cache MISS and HIT.'),('7. Async reminder','Server log shows booking request completion before [REMINDER] done.'),('8. MongoDB Compass','Saved Appointment document with persisted fields.'),('9. Database error','Real validation or duplicate-key error and safe HTTP response.')]
for title, desc in evidence:
    s += [table([[f'<b>{title}</b><br/>{desc}','[ ] Captured<br/>Evidence file: __________________']], [107*mm,50*mm], header=False, heights=[19*mm]), Spacer(1,2*mm)]
s += [PageBreak(), P('Viva preparation','H'), P('Explain each answer in your own words and point to the related project file.','Sub')]
qa = [('What does AuthContext store?','The safe signed-in user, role and JWT. It persists the session in localStorage so reloads keep the user signed in.'),('Why are passwords select:false?','Mongoose leaves the password hash out of ordinary user queries, reducing accidental exposure.'),('Where is the fee calculated?','The client calculates a preview during render. The API independently computes the stored fee using the doctor fee and visit type.'),('How are concurrent bookings blocked?','A clash query returns a clear conflict for ordinary cases. The unique partial compound MongoDB index is the atomic guard if requests race.'),('How does doctor caching work?','The first list request reads MongoDB and stores the result for 60 seconds. Availability updates invalidate the key so the next read is a MISS.'),('Why does reminder work not delay booking?','After saving, the controller sends HTTP 201 and emits an event for a listener that simulates a two-second reminder delay.'),('Why is DoctorPanel a separate chunk?','React.lazy defers importing that page until its route is visited. Suspense displays the doctor-tools loading message while it loads.')]
for q,a in qa:
    s += [KeepTogether([P(q,'H3x'),P(a)])]
s += [P('Demonstration sequence','H'), P('1. Start MongoDB and the backend; seed doctors and sign in as a patient.<br/>2. Register, book available slots, show fee calculation, filters, cancellation and rebooking.<br/>3. Use Postman to show authentication, role checks, status progression, duplicate conflicts and cache invalidation.<br/>4. Show server logs for response-before-reminder and the MongoDB document in Compass.<br/>5. Sign in as a doctor, update a status, and show the DoctorPanel chunk loading in DevTools.'), P('Final verification record','H'), P('Backend checks passed: ______ of ______ &nbsp;&nbsp; Frontend checks passed: ______ of ______<br/>Builds completed: ______ &nbsp;&nbsp; Cache measurements recorded: ______<br/>Open issues or unavailable evidence: _________________________________________________________________')]
doc.build(s, onFirstPage=footer, onLaterPages=footer)
print(OUT)
