"""Rebuild the architecture Word document (python-docx + matplotlib)."""
from pathlib import Path
import re
import os
os.environ.setdefault("MPLCONFIGDIR", "/tmp/chieng-matplotlib")
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch
from docx import Document
from docx.shared import Inches, Pt, Cm, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

ROOT = Path(__file__).resolve().parents[1]
FOLDER = ROOT / 'docs/current'
SOURCE = FOLDER / 'kien-truc-he-thong.md'
OUTPUT = FOLDER / 'Kien-truc-he-thong-ChiEng-hien-tai.docx'

fig, ax = plt.subplots(figsize=(11, 6.0))
fig.patch.set_facecolor('#f6f8fb')
ax.set(xlim=(0, 11), ylim=(0, 6)); ax.axis('off')

def box(x, y, w, h, title, detail, color='#17364d'):
    ax.add_patch(FancyBboxPatch((x,y),w,h,boxstyle='round,pad=0.05,rounding_size=0.10',facecolor=color,edgecolor='none'))
    ax.text(x+w/2,y+h*.65,title,ha='center',va='center',fontsize=11,weight='bold',color='white')
    ax.text(x+w/2,y+h*.28,detail,ha='center',va='center',fontsize=8.5,color='white')

def arrow(a,b,label='',dashed=False):
    ax.annotate('',xy=b,xytext=a,arrowprops={'arrowstyle':'->','color':'#516a7c','lw':1.7,'linestyle':'--' if dashed else '-'})
    if label: ax.text((a[0]+b[0])/2+.08,(a[1]+b[1])/2+.08,label,fontsize=8,color='#314554')

box(.2,4.4,3.1,1.1,'TRÌNH DUYỆT','Vite / ES modules · lesson domains')
box(.2,2.8,3.1,1.0,'DỮ LIỆU TRÊN THIẾT BỊ','localStorage · IndexedDB · SW cache','#226b66')
box(.2,1.15,3.1,1.0,'PITCH WEB WORKER','Phân tích audio cục bộ','#226b66')
box(4.15,4.4,2.6,1.1,'FASTIFY API','Identity · learning · CMS · privacy')
box(4.15,2.8,2.6,1.0,'POSTGRESQL','PGlite local / pg server','#226b66')
box(4.15,1.15,2.6,1.0,'REDIS','Rate limit dùng chung','#226b66')
box(7.65,4.4,3.1,1.1,'SMTP / AI PROVIDER','Adapter tùy cấu hình','#7c6542')
box(7.65,2.8,3.1,1.0,'S3 / CDN','Upload quarantine · publisher','#7c6542')
box(7.65,1.15,3.1,1.0,'CI / VẬN HÀNH','Tests · build · k6 · backup','#516a7c')
arrow((3.35,4.95),(4.1,4.95),'HTTP')
arrow((1.75,4.35),(1.75,3.85))
ax.plot([3.35,3.65,3.65],[4.55,4.55,1.65],color='#516a7c',lw=1.7)
arrow((3.65,1.65),(3.35,1.65))
arrow((5.45,4.35),(5.45,3.85))
ax.plot([6.8,7.15,7.15],[4.65,4.65,1.65],color='#516a7c',lw=1.7)
arrow((7.15,1.65),(6.8,1.65))
arrow((6.8,4.95),(7.6,4.95),dashed=True); arrow((6.8,4.5),(7.65,3.35),dashed=True)
ax.text(.2,.35,'Nét đứt: tích hợp ngoài đã có adapter, chưa xác minh dịch vụ thật.\nSơ đồ thể hiện thành phần code, không khẳng định topology production đã triển khai.',fontsize=9,color='#314554')
fig.savefig(FOLDER/'architecture.png',dpi=180,bbox_inches='tight');plt.close(fig)

doc=Document()
sec=doc.sections[0]
sec.page_width=Cm(21);sec.page_height=Cm(29.7)
sec.top_margin=Cm(1.8);sec.bottom_margin=Cm(1.8);sec.left_margin=Cm(1.8);sec.right_margin=Cm(1.8)
sec.header_distance=Cm(.7);sec.footer_distance=Cm(.7)
for name in ['Normal','Body Text','List Bullet','List Number']:
    style=doc.styles[name];style.font.name='Calibri';style.font.size=Pt(10.5)
    style.paragraph_format.space_after=Pt(6)
    style.paragraph_format.line_spacing=1.12
for name,size in [('Title',26),('Heading 1',19),('Heading 2',13)]:
    style=doc.styles[name];style.font.name='Calibri';style.font.size=Pt(size)
    style.font.color.rgb=RGBColor.from_string('17364D')
    style.paragraph_format.keep_with_next=True
header=sec.header.paragraphs[0];header.text='CHIENG  /  TÀI LIỆU KIẾN TRÚC HIỆN TẠI'
header.style='Caption';header.runs[0].font.color.rgb=RGBColor.from_string('516A7C')
footer=sec.footer.paragraphs[0];footer.alignment=2
footer.add_run('ChiEng · 1.0  |  Trang ')
field=OxmlElement('w:fldSimple');field.set(qn('w:instr'),'PAGE');footer._p.append(field)
doc.core_properties.title='Kiến trúc hệ thống hiện tại — ChiEng'
doc.core_properties.subject='Cấu hình, runtime, dữ liệu, bảo mật và giới hạn triển khai'
doc.core_properties.author='ChiEng project'

lines=SOURCE.read_text().splitlines();i=0;first=True
while i<len(lines):
    line=lines[i].strip()
    if not line:i+=1;continue
    if line=='<!-- pagebreak -->':doc.add_page_break();i+=1;continue
    if line.startswith('!['):
        doc.add_picture(str(FOLDER/'architecture.png'),width=Cm(17.1))
        caption=doc.add_paragraph('Hình 1. Thành phần hệ thống và các tích hợp tùy chọn.',style='Caption')
        caption.alignment=1;i+=1;continue
    if line.startswith('```'):
        i+=1;code=[]
        while i<len(lines) and not lines[i].startswith('```'):code.append(lines[i]);i+=1
        p=doc.add_paragraph();p.paragraph_format.space_before=Pt(5)
        for j,text in enumerate(code):
            r=p.add_run(('\n' if j else '')+text);r.font.name='Consolas';r.font.size=Pt(9)
        shade=OxmlElement('w:shd');shade.set(qn('w:fill'),'EEF3F6');p._p.get_or_add_pPr().append(shade)
        i+=1;continue
    if line.startswith('|'):
        rows=[]
        while i<len(lines) and lines[i].strip().startswith('|'):
            cells=[c.strip() for c in lines[i].strip().strip('|').split('|')]
            if not all(re.fullmatch(r'[:\- ]+',c) for c in cells):rows.append(cells)
            i+=1
        table=doc.add_table(rows=0,cols=len(rows[0]));table.style='Light Shading Accent 1'
        for j,row in enumerate(rows):
            cells=table.add_row().cells
            for k,value in enumerate(row):
                cells[k].text=value
                for p in cells[k].paragraphs:
                    p.paragraph_format.space_after=Pt(4);p.paragraph_format.space_before=Pt(3)
                    for r in p.runs:r.font.size=Pt(9);r.bold=(j==0)
            props=table.rows[-1]._tr.get_or_add_trPr();props.append(OxmlElement('w:cantSplit'))
            if j==0:
                props.append(OxmlElement('w:tblHeader'))
        doc.add_paragraph().paragraph_format.space_after=Pt(1)
        continue
    if line.startswith('# '):
        doc.add_paragraph(line[2:],style='Title' if first else 'Heading 1');first=False
    elif line.startswith('## '):doc.add_paragraph(line[3:],style='Heading 2')
    else:doc.add_paragraph(line)
    i+=1

doc.save(OUTPUT)
# Read back the delivered Word package, including table content and embedded figure.
check=Document(OUTPUT)
text='\n'.join(p.text for p in check.paragraphs)+'\n'+'\n'.join(c.text for t in check.tables for r in t.rows for c in r.cells)
assert '12. Kiểm thử, vận hành và giới hạn' in text
assert all(name in text for name in ['DATABASE_URL','REDIS_URL','AI_DAILY_QUOTA','S3_FORCE_PATH_STYLE'])
assert len(check.inline_shapes)==1
assert len(check.tables)>=10
print(f'Word verified: {OUTPUT.name}; {len(check.paragraphs)} paragraphs; {len(check.tables)} tables; {len(text)} characters; {OUTPUT.stat().st_size} bytes')
