from pathlib import Path
from xml.sax.saxutils import escape

from docx import Document
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_TAB_ALIGNMENT
from docx.shared import Inches, Pt, RGBColor, Cm
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

from reportlab.lib import colors
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether

ROOT = Path(__file__).resolve().parents[2]
DOCX_OUT = ROOT / 'output' / 'docx' / '24IT035_SetB_Report.docx'
PDF_OUT = ROOT / 'output' / 'pdf' / '24IT035_SetB_Report.pdf'
STUDENT = 'Abhi Kakadiya'
ROLL = '24IT035'
BATCH = 'IT-1 B1'
SUBMISSION_DATE = '12/8/2026'

INK = '17333B'
TEAL = '087F83'
MUTED = '657B81'
LINE = 'DCE7E9'
PALE = 'EAF4F3'

PAGES = [
    {
        'title': 'MediSlot',
        'subtitle': 'ITUE301 Advanced Web Development Frameworks - SET B',
        'status': ('The application and backend were reviewed against all five tasks. MongoDB-backed API checks verified registration, login, booking, conflict handling, cancellation, status progression, cache invalidation and asynchronous reminders. A status-transition defect found during the first integration run was fixed and regression-checked. Browser interactions and manual Postman/Compass screenshots remain pending; no evidence is fabricated.'),
        'summary': ('MediSlot is a clinic appointment booking application. Patients register, sign in, choose an available doctor and slot, select an in-person or video visit, and manage their appointment history. Doctors advance a visit through its status workflow.'),
        'architecture': ('React + Vite client -> Express REST API -> MongoDB via Mongoose. JWT protects patient and doctor routes. Node-cache stores the public doctor list; a shared in-process EventEmitter starts reminder work after booking.'),
        'coverage': [
            ['Task', 'Implementation and verified result', 'Remaining evidence'],
            ['1', 'React pages, components, routing, AuthContext, filters and booking form; desktop and mobile login screenshots exist.', 'Full browser interaction checks.'],
            ['2', 'Fetch API code, lazy DoctorPanel and two measured production builds; a separate 2.48 kB chunk is present.', 'Slow 3G Network-panel capture.'],
            ['3', 'All eight REST route patterns, JWT, role checks, logging and safe errors exercised by HTTP checks.', 'Postman screenshots.'],
            ['4', 'MongoDB connected; schemas, validation, booking, cancellation and concurrent conflict checks exercised.', 'Seed execution and Compass screenshot.'],
            ['5', 'X-Cache headers, MISS/HIT invalidation and response-before-reminder timing verified.', 'Postman/server-console screenshots.'],
        ],
    },
    {
        'heading': 'API and measured results',
        'rmm': ('Richardson Maturity Model: Level 2. The API uses resource-oriented URLs, HTTP methods, status codes and JSON representations. It has no hypermedia controls that guide clients through available actions, so it does not reach Level 3.'),
        'builds': [
            ['Build', 'Main JS bundle', 'DoctorPanel chunk'],
            ['Before lazy loading', '276.99 kB', 'Included in main bundle'],
            ['After lazy loading', '276.58 kB', '2.48 kB'],
        ],
        'cache': [
            ['Request', '1', '2', '3', 'Average'],
            ['MISS', '44.83 ms', '44.00 ms', '51.26 ms', '46.70 ms'],
            ['HIT', '4.92 ms', '5.23 ms', '3.27 ms', '4.47 ms'],
        ],
        'results': [
            'MongoDB connection succeeded; the configured database name was test. npm start connected and served GET /api/v1/doctors with HTTP 200 and three doctors on a temporary port.',
            'Patient registration ignored a supplied doctor role, returned no password hash, and login returned a one-hour JWT. Duplicate registration returned 409; schema and cast errors returned safe 400 responses.',
            'Booking returned 201 with a server-calculated fee. Duplicate active and concurrent same-slot bookings returned 409; the concurrent pair produced one 201 and one 409. An unavailable doctor returned 400.',
            'Owner cancellation succeeded; a non-owner received 403; a cancelled slot could be booked again. Skipped transitions returned 400; the forward sequence succeeded. Cancelled-to-booked now returns 400 after the targeted fix.',
            'Cache headers were MISS then HIT; each doctor update invalidated the entry. The six HTTP timings are shown above and were collected with Node fetch, not Postman.',
            'Booking response time was 207.77 ms in one run. The request-finish log preceded the reminder completion log, which followed after the two-second delay.',
        ],
        'scaling': ('With three backend instances, each node-cache has a different doctor-list copy, so updates can leave stale values on the other two; use Redis or another shared distributed cache. An in-process EventEmitter reaches only listeners in its own process; use a shared broker or durable queue. Keep the unique MongoDB slot constraint as the atomic guard against booking races, and keep API instances stateless.'),
    },
    {
        'heading': 'Evidence and remaining captures',
        'evidence': [
            ['Evidence item', 'Verified status'],
            ['MyAppointmentsPage with cards and both filters', 'Not captured; browser interaction check pending.'],
            ['Successful appointment response (201)', 'Verified by API integration; screenshot not captured.'],
            ['Duplicate booking response (409)', 'Verified, including concurrent race; screenshot not captured.'],
            ['Separate DoctorPanel build chunk', 'Captured in output/build/after-lazy.txt.'],
            ['Slow 3G Network panel', 'Not verified; browser interaction tooling did not render the login page.'],
            ['X-Cache MISS/HIT and invalidation', 'Verified by response headers; screenshot not captured.'],
            ['Response log before reminder completion', 'Verified in server output; screenshot not captured.'],
            ['Saved Appointment in MongoDB Compass', 'Not captured.'],
            ['Validation/duplicate-key response', '400 validation and 409 duplicate cases verified; screenshot not captured.'],
        ],
    },
    {
        'heading': 'Viva preparation',
        'qa': [
            ('What does AuthContext store?', 'The safe signed-in user, role and JWT. It persists the session in localStorage so reloads keep the user signed in.'),
            ('Why are passwords select:false?', 'Mongoose leaves the password hash out of ordinary user queries, reducing accidental exposure.'),
            ('Where is the fee calculated?', 'The client calculates a preview during render. The API independently computes the stored fee from the doctor fee and visit type.'),
            ('How are concurrent bookings blocked?', 'A clash query returns a clear conflict for ordinary cases. A unique partial compound MongoDB index is the atomic guard if requests race.'),
            ('How does doctor caching work?', 'The first doctors request reads MongoDB and stores the result for 60 seconds. Availability updates invalidate the key so the next read is a MISS.'),
            ('Why does reminder work not delay booking?', 'After saving, the controller sends HTTP 201 and emits an event for a listener that simulates a two-second delay.'),
            ('Why is DoctorPanel a separate chunk?', 'React.lazy defers importing that page until its route is visited. Suspense displays the doctor-tools loading message while it loads.'),
        ],
        'demo': [
            '1. Start MongoDB, seed doctors and start the backend and frontend.',
            '2. Register a patient, book an available slot, then show the fee, filters, cancellation and rebooking.',
            '3. Use Postman to show authentication, role checks, status progression, duplicate conflicts and cache invalidation.',
            '4. Show response-before-reminder logs and a saved Appointment document in Compass.',
            '5. Sign in as a doctor, update a status and show the DoctorPanel chunk in DevTools.',
        ],
        'final': ('Backend API: 28 of 29 integration assertions passed before the one status-rule fix; the corrected regression and valid forward sequence passed in focused checks. Frontend production build: passed; source review completed, browser interactions remain unverified. Two builds captured. Three cache MISS and three HIT timings captured. Open items: full browser interaction/Slow 3G run, seed execution and Postman/Compass screenshots.'),
    },
]

def set_cell_shading(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:fill'), fill)
    tc_pr.append(shd)

def set_cell_margins(cell, top=80, start=90, bottom=80, end=90):
    tc = cell._tc
    tc_pr = tc.get_or_add_tcPr()
    margins = tc_pr.first_child_found_in('w:tcMar')
    if margins is None:
        margins = OxmlElement('w:tcMar')
        tc_pr.append(margins)
    for edge, value in [('top',top),('start',start),('bottom',bottom),('end',end)]:
        node = margins.find(qn('w:'+edge))
        if node is None:
            node = OxmlElement('w:'+edge)
            margins.append(node)
        node.set(qn('w:w'), str(value))
        node.set(qn('w:type'), 'dxa')

def set_table_borders(table):
    tbl_pr = table._tbl.tblPr
    borders = OxmlElement('w:tblBorders')
    for edge in ('top','left','bottom','right','insideH','insideV'):
        element = OxmlElement('w:'+edge)
        element.set(qn('w:val'),'single')
        element.set(qn('w:sz'),'4')
        element.set(qn('w:color'),LINE)
        borders.append(element)
    tbl_pr.append(borders)

def format_cell(cell, text, header=False, first=False):
    cell.text = str(text)
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
    set_cell_margins(cell)
    if header:
        set_cell_shading(cell, TEAL)
    elif first:
        set_cell_shading(cell, PALE)
    for p in cell.paragraphs:
        p.paragraph_format.space_after = Pt(0)
        p.paragraph_format.line_spacing = 1.0
        for run in p.runs:
            run.font.name = 'Arial'
            run.font.size = Pt(8)
            run.font.color.rgb = RGBColor.from_string('FFFFFF' if header else INK)
            if header or first:
                run.font.bold = True

def add_table(doc, rows, widths, header=False, first_col=False):
    table = doc.add_table(rows=len(rows), cols=len(widths))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    set_table_borders(table)
    for row_i, values in enumerate(rows):
        for col_i, value in enumerate(values):
            cell = table.cell(row_i,col_i)
            cell.width = Inches(widths[col_i])
            format_cell(cell,value,header=header and row_i==0,first=first_col and col_i==0 and not(header and row_i==0))
    for col_i,width in enumerate(widths):
        for cell in table.columns[col_i].cells:
            cell.width = Inches(width)
    return table

def add_heading(doc, text, level=1):
    p = doc.add_paragraph(style='Heading 1' if level==1 else 'Heading 2')
    p.paragraph_format.keep_with_next = True
    p.add_run(text)
    return p

def add_body(doc, text, bold_lead=None):
    p=doc.add_paragraph(style='Normal')
    if bold_lead and text.startswith(bold_lead):
        p.add_run(bold_lead).bold=True
        p.add_run(text[len(bold_lead):])
    else:
        p.add_run(text)
    return p

def add_page_field(paragraph):
    run=paragraph.add_run()
    begin=OxmlElement('w:fldChar'); begin.set(qn('w:fldCharType'),'begin')
    instr=OxmlElement('w:instrText'); instr.set(qn('xml:space'),'preserve'); instr.text=' PAGE '
    separate=OxmlElement('w:fldChar'); separate.set(qn('w:fldCharType'),'separate')
    text=OxmlElement('w:t'); text.text='1'
    end=OxmlElement('w:fldChar'); end.set(qn('w:fldCharType'),'end')
    for node in (begin,instr,separate,text,end): run._r.append(node)

def build_docx():
    doc=Document()
    sec=doc.sections[0]
    sec.page_width=Cm(21.0); sec.page_height=Cm(29.7)
    sec.left_margin=Cm(2.0); sec.right_margin=Cm(2.0); sec.top_margin=Cm(1.7); sec.bottom_margin=Cm(2.1)
    normal=doc.styles['Normal']; normal.font.name='Arial'; normal.font.size=Pt(9.2); normal.font.color.rgb=RGBColor.from_string(INK)
    normal._element.rPr.rFonts.set(qn('w:eastAsia'),'Arial')
    normal.paragraph_format.space_after=Pt(4); normal.paragraph_format.line_spacing=1.04
    for name,size,color in [('Heading 1',15,INK),('Heading 2',10.5,TEAL)]:
        st=doc.styles[name]; st.font.name='Arial'; st.font.size=Pt(size); st.font.bold=True; st.font.color.rgb=RGBColor.from_string(color)
        st._element.rPr.rFonts.set(qn('w:eastAsia'),'Arial'); st.paragraph_format.space_before=Pt(5); st.paragraph_format.space_after=Pt(4)
    footer=sec.footer.paragraphs[0]
    footer.paragraph_format.space_before=Pt(4); footer.paragraph_format.space_after=Pt(0)
    footer.paragraph_format.tab_stops.add_tab_stop(Inches(6.65),WD_TAB_ALIGNMENT.RIGHT)
    run=footer.add_run('ITUE301 SET B | MediSlot | Verification report\t'); run.font.name='Arial'; run.font.size=Pt(8); run.font.color.rgb=RGBColor.from_string(MUTED)
    add_page_field(footer)
    props=doc.core_properties; props.title='MediSlot ITUE301 SET B Report'; props.author=STUDENT; props.subject='Clinic appointment booking system'; props.keywords='ITUE301, MediSlot, SET B'

    title=doc.add_paragraph(); title.alignment=WD_ALIGN_PARAGRAPH.CENTER; title.paragraph_format.space_before=Pt(8); title.paragraph_format.space_after=Pt(3)
    run=title.add_run('MediSlot'); run.font.name='Arial'; run.font.size=Pt(28); run.font.bold=True; run.font.color.rgb=RGBColor.from_string(INK)
    subtitle=doc.add_paragraph(); subtitle.alignment=WD_ALIGN_PARAGRAPH.CENTER; subtitle.paragraph_format.space_after=Pt(10)
    run=subtitle.add_run('ITUE301 Advanced Web Development Frameworks - SET B'); run.font.name='Arial'; run.font.size=Pt(10); run.font.color.rgb=RGBColor.from_string(MUTED)
    add_table(doc,[['Student name',STUDENT],['Roll number',ROLL],['Batch',BATCH],['Submission date',SUBMISSION_DATE]],[1.55,4.95],first_col=True)
    add_heading(doc,'Report status')
    add_body(doc,PAGES[0]['status'])
    add_heading(doc,'Project summary')
    add_body(doc,PAGES[0]['summary'])
    add_heading(doc,'Architecture',2); add_body(doc,PAGES[0]['architecture'])
    add_heading(doc,'Implementation coverage',2)
    add_table(doc,PAGES[0]['coverage'],[0.45,3.65,2.4],header=True)

    doc.add_page_break()
    add_heading(doc,PAGES[1]['heading'])
    add_body(doc,PAGES[1]['rmm'])
    add_heading(doc,'Lazy-loading build comparison',2); add_table(doc,PAGES[1]['builds'],[1.7,2.2,2.6],header=True)
    add_body(doc,'Slow 3G browser observation: not verified. The build confirms a separate chunk, but the browser Network-panel run remains pending.')
    add_heading(doc,'Cache timing table',2); add_table(doc,PAGES[1]['cache'],[1.35,1.05,1.05,1.05,2.0],header=True)
    add_body(doc,'The three MISS and HIT values were measured around HTTP requests with a Node fetch harness. Each availability update invalidated the cache; response headers confirmed MISS followed by HIT. These results are environment-specific and are not Postman measurements.')
    add_heading(doc,'Database-backed API checks',2)
    for item in PAGES[1]['results']: add_body(doc,item)
    add_heading(doc,'Scaling analysis',2); add_body(doc,PAGES[1]['scaling'])

    doc.add_page_break()
    add_heading(doc,PAGES[2]['heading'])
    add_body(doc,'Only real observations are reported. Items marked not captured still need practical screenshots before final submission.')
    add_table(doc,PAGES[2]['evidence'],[3.15,3.35],header=True)

    doc.add_page_break()
    add_heading(doc,PAGES[3]['heading'])
    add_body(doc,'Explain each answer in your own words and point to the related project file.')
    for q,a in PAGES[3]['qa']:
        p=doc.add_paragraph(style='Heading 2'); p.paragraph_format.keep_with_next=True; p.add_run(q)
        add_body(doc,a)
    add_heading(doc,'Demonstration sequence')
    for item in PAGES[3]['demo']: add_body(doc,item)
    add_heading(doc,'Final verification record')
    add_body(doc,PAGES[3]['final'])
    DOCX_OUT.parent.mkdir(parents=True,exist_ok=True)
    doc.save(DOCX_OUT)

def pdf_build():
    ink,teal,muted=HexColor('#'+INK),HexColor('#'+TEAL),HexColor('#'+MUTED)
    pale,line=HexColor('#'+PALE),HexColor('#'+LINE)
    styles=getSampleStyleSheet()
    styles.add(ParagraphStyle(name='Cover2',parent=styles['Title'],fontName='Helvetica-Bold',fontSize=29,leading=34,textColor=ink,spaceAfter=8,alignment=1))
    styles.add(ParagraphStyle(name='Sub2',parent=styles['Normal'],fontSize=10,leading=14,textColor=muted,spaceAfter=6))
    styles.add(ParagraphStyle(name='H2x',parent=styles['Heading2'],fontName='Helvetica-Bold',fontSize=15,leading=19,textColor=ink,spaceBefore=5,spaceAfter=6))
    styles.add(ParagraphStyle(name='H3y',parent=styles['Heading3'],fontName='Helvetica-Bold',fontSize=10.5,leading=13,textColor=teal,spaceBefore=4,spaceAfter=3))
    styles.add(ParagraphStyle(name='Body2',parent=styles['BodyText'],fontSize=8.5,leading=11,textColor=ink,spaceAfter=4))
    styles.add(ParagraphStyle(name='Cell2',parent=styles['BodyText'],fontSize=7.7,leading=9.4,textColor=ink))
    styles.add(ParagraphStyle(name='CellHead2',parent=styles['BodyText'],fontName='Helvetica-Bold',fontSize=7.7,leading=9.4,textColor=colors.white))
    def para(txt,style='Body2'):
        return Paragraph(escape(str(txt)).replace('\n','<br/>'),styles[style])
    def tab(rows,widths,header=True):
        data=[]
        for ri,row in enumerate(rows): data.append([para(c,'CellHead2' if header and ri==0 else 'Cell2') for c in row])
        t=Table(data,colWidths=widths,repeatRows=1 if header else 0)
        cmds=[('BOX',(0,0),(-1,-1),.5,line),('INNERGRID',(0,0),(-1,-1),.35,line),('VALIGN',(0,0),(-1,-1),'MIDDLE'),('LEFTPADDING',(0,0),(-1,-1),5),('RIGHTPADDING',(0,0),(-1,-1),5),('TOPPADDING',(0,0),(-1,-1),4),('BOTTOMPADDING',(0,0),(-1,-1),4)]
        if header: cmds.append(('BACKGROUND',(0,0),(-1,0),teal))
        t.setStyle(TableStyle(cmds)); return t
    def footer(canvas,doc):
        canvas.saveState(); w,_=A4; canvas.setStrokeColor(line); canvas.line(20*mm,15*mm,w-20*mm,15*mm); canvas.setFont('Helvetica',8); canvas.setFillColor(muted); canvas.drawString(20*mm,10*mm,'ITUE301 SET B | MediSlot | Verification report'); canvas.drawRightString(w-20*mm,10*mm,str(doc.page)); canvas.restoreState()
    story=[Spacer(1,6*mm),para('MediSlot','Cover2'),para(PAGES[0]['subtitle'],'Sub2'),tab([['Student name',STUDENT],['Roll number',ROLL],['Batch',BATCH],['Submission date',SUBMISSION_DATE]],[42*mm,115*mm],False),Spacer(1,4*mm),para('Report status','H2x'),para(PAGES[0]['status']),para('Project summary','H2x'),para(PAGES[0]['summary']),para('Architecture','H3y'),para(PAGES[0]['architecture']),para('Implementation coverage','H3y'),tab(PAGES[0]['coverage'],[13*mm,90*mm,54*mm]),PageBreak()]
    story += [para(PAGES[1]['heading'],'H2x'),para(PAGES[1]['rmm']),para('Lazy-loading build comparison','H3y'),tab(PAGES[1]['builds'],[43*mm,55*mm,59*mm]),Spacer(1,2*mm),para('Slow 3G browser observation: not verified. The build confirms a separate chunk, but the browser Network-panel run remains pending.'),para('Cache timing table','H3y'),tab(PAGES[1]['cache'],[32*mm,26*mm,26*mm,26*mm,47*mm]),Spacer(1,2*mm),para('The three MISS and HIT values were measured around HTTP requests with a Node fetch harness. Each availability update invalidated the cache; response headers confirmed MISS followed by HIT. These results are environment-specific and are not Postman measurements.'),para('Database-backed API checks','H3y')]
    for item in PAGES[1]['results']: story.append(para(item))
    story += [para('Scaling analysis','H3y'),para(PAGES[1]['scaling']),PageBreak(),para(PAGES[2]['heading'],'H2x'),para('Only real observations are reported. Items marked not captured still need practical screenshots before final submission.'),tab(PAGES[2]['evidence'],[80*mm,75*mm]),PageBreak(),para(PAGES[3]['heading'],'H2x'),para('Explain each answer in your own words and point to the related project file.','Sub2')]
    for q,a in PAGES[3]['qa']: story.append(KeepTogether([para(q,'H3y'),para(a)]))
    story += [para('Demonstration sequence','H2x')]
    for item in PAGES[3]['demo']: story.append(para(item))
    story += [para('Final verification record','H2x'),para(PAGES[3]['final'])]
    PDF_OUT.parent.mkdir(parents=True,exist_ok=True)
    pdf=SimpleDocTemplate(str(PDF_OUT),pagesize=A4,rightMargin=20*mm,leftMargin=20*mm,topMargin=17*mm,bottomMargin=21*mm,title='MediSlot ITUE301 SET B Verification Report',author=STUDENT)
    pdf.build(story,onFirstPage=footer,onLaterPages=footer)

if __name__=='__main__':
    build_docx()
    pdf_build()
    print(DOCX_OUT)
    print(PDF_OUT)
