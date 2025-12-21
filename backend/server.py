# server.py
# эндпоинты
# POST /api/register           - Регистрация нового пользователя
# POST /api/login              - Авторизация пользователя
# POST /api/upload-document    - Форматирование документа по ГОСТу
# POST /api/templates          - Загрузка шаблона в БД
# GET  /api/templates          - Получение списка шаблонов пользователя
# DELETE /api/templates/{id}   - Удаление шаблона
# GET  /health                 - Проверка работоспособности сервера
test=False #True - форматирование работает без аутентификации
from fastapi import FastAPI, UploadFile, File, HTTPException, Depends
from fastapi.responses import StreamingResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware
import database  # Импорт нашего модуля для работы с БД
from pydantic import BaseModel
from typing import Optional, List
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import uvicorn
import tempfile
import uuid
import shutil
import time
from datetime import datetime
from pathlib import Path
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
import re
from docx.enum.section import WD_SECTION
from urllib.parse import quote

app = FastAPI()

security = HTTPBearer()

# Модели Pydantic
class UserRegister(BaseModel):
    username: str
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class TemplateInfo(BaseModel):
    id: int
    name: str
    uploaded_at: str
    size: int

# Инициализация базы данных при старте
database.init_db()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# создаем временную директорию для файлов
TEMP_DIR = Path(tempfile.gettempdir()) / "doc_processor"
TEMP_DIR.mkdir(exist_ok=True)
TEMPLATES_DIR = Path("user_templates")
TEMPLATES_DIR.mkdir(exist_ok=True)

# Простая аутентификация по токену
async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    # Получает текущего пользователя из JWT токена
    token = credentials.credentials
    user = database.verify_token(token)
    
    if not user:
        print ("get_current_user: нет юзера")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверные учетные данные или токен истек"
        )
    
    # Конвертируем Row в dict
    return dict(user)

@app.post("/api/register")
async def register(user_data: UserRegister):
    existing_user = database.get_user_by_username(user_data.username)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Пользователь с таким именем уже существует"
        )
    
    # Создаем пользователя
    user_id = database.create_user(user_data.username, user_data.password)
    
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Ошибка при создании пользователя"
        )
    
    return {
        "status": "success",
        "message": "Пользователь успешно зарегистрирован",
        "user_id": user_id
    }

@app.post("/api/login")
async def login(user_data: UserLogin):
    user = database.authenticate_user(user_data.username, user_data.password)
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверное имя пользователя или пароль"
        )
    
    # Создаем JWT токен
    token = database.create_access_token({"sub": user_data.username})
    
    return {
        "status": "success",
        "access_token": token,
        "token_type": "bearer",
        "user_id": user["id"],
        "username": user["username"]
    }

@app.post("/api/templates")
async def upload_template(
    template: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    # Загрузка шаблона в базу данных
    if not template.filename.lower().endswith('.docx'):
        raise HTTPException(400, "Шаблон должен быть в формате .docx")
    
    # Читаем содержимое файла
    content = await template.read()
    
    # Сохраняем шаблон в БД
    template_id = database.save_template(
        user_id=current_user["id"],
        name=template.filename,
        content=content
    )
    
    return {
        "status": "success",
        "template_id": template_id,
        "filename": template.filename,
        "size": len(content)
    }

@app.get("/api/templates", response_model=List[TemplateInfo])
async def get_user_templates(current_user: dict = Depends(get_current_user)):
    # Получение списка шаблонов пользователя
    templates = database.get_user_templates(current_user["id"])
    
    result = []
    for template in templates:
        result.append({
            "id": template["id"],
            "name": template["name"],
            "uploaded_at": template["uploaded_at"],
            "size": len(template["content"])
        })
    
    return result

@app.delete("/api/templates/{template_id}")
async def delete_template(
    template_id: int,
    current_user: dict = Depends(get_current_user)
):
    # Удаление шаблона
    success = database.delete_template(template_id, current_user["id"])
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Шаблон не найден или у вас нет прав для его удаления"
        )
    
    return {"status": "success", "message": "Шаблон удален"}

@app.post("/api/upload-document")
async def upload_document(
    document: UploadFile = File(...),
    template: UploadFile = File(...),
    current_user: Optional[dict] = Depends(get_current_user) if not test else None
):
    if test:
        current_user = {
            "id": 0,
            "username": "anonymous_user",
            "created_at": datetime.now().isoformat()
        }
    
    # обрабатывает запрос от фронтенда:
    # принимает два файла: document и template, ничего не делает с template
    # применяет шаблон к документу по госту
    # возвращает отформатированный документ как blob
    print(f"upload_document: Получен запрос на форматирование от пользователя {current_user['username']}")
    print(f"upload_document: Документ: {document.filename} ({document.content_type})")
    print(f"upload_document: Шаблон: {template.filename} ({template.content_type})")

    # проверяем, что файлы есть
    if not document:
        raise HTTPException(400, "document required")

    # проверяем формат документа (должен быть .docx)
    if not document.filename.lower().endswith('.docx'):
        raise HTTPException(400, ".docx format required")

    # создаем уникальную папку для этой сессии
    session_id = str(uuid.uuid4())[:8]
    session_dir = TEMP_DIR / session_id
    session_dir.mkdir(exist_ok=True)
    start_time = time.time()

    try:
        # сохраняем полученные файлы
        original_doc_path = await save_file(document, session_dir, "original")
        template_path = await save_file(template, session_dir, "template")

        print(f"upload_document: Файлы сохранены в: {session_dir}")

        # сохраняем шаблон в БД
        template_content = await template.read()
        template_id = database.save_template(
            user_id=current_user["id"],
            name=template.filename,
            content=template_content
        )
        # Возвращаем указатель файла в начало для дальнейшей обработки
        await template.seek(0)
        
        print(f"upload_document: Шаблон сохранен в БД (ID: {template_id})")

        # применяем форматирование
        formatted_doc_path = apply_formatting(
            original_doc_path,
            template_path,
            session_dir
        )

        # читаем отформатированный документ
        with open(formatted_doc_path, 'rb') as f:
            file_content = f.read()
        processing_time = time.time() - start_time

        print(f"Документ обработан за {processing_time:.2f} секунд. Размер: {len(file_content)} байт")

        filename = f"processed_{document.filename}"
        encoded_filename = quote(filename)  # Кодирует кириллицу в %D0%BC%D0%BE...

        # возвращаем документ
        return StreamingResponse(
            open(formatted_doc_path, "rb"),
            media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            headers={
                "Content-Disposition": f"attachment; filename*=UTF-8''{encoded_filename}"
            }
        )
        
        return response

    except Exception as e:
        print(f"Ошибка обработки: {str(e)}")
        # очищаем временные файлы при ошибке
        if 'session_dir' in locals() and session_dir.exists():
            shutil.rmtree(session_dir, ignore_errors=True)
        raise HTTPException(500, f"document error: {str(e)}")

async def save_file(upload_file: UploadFile, session_dir: Path, prefix: str) -> Path:
    # сохраняет загруженный файл на диск
    safe_filename = f"{prefix}_{upload_file.filename}"
    file_path = session_dir / safe_filename

    content = await upload_file.read()
    with open(file_path, 'wb') as f:
        f.write(content)

    print(f"save_file: Сохранен файл: {file_path.name} ({len(content)} байт)")
    return file_path

def apply_formatting(
    doc_path: Path,
    template_path: Path,
    session_dir: Path,
) -> Path:
    # применяет форматирование по ГОСТу 
    
    print(f"apply_formatting: начинаем форматирование")

    result_filename = f"formatted_gost_{doc_path.stem}.docx"
    result_path = session_dir / result_filename

    try:
        doc = Document(doc_path)

        print("apply_formatting: настраиваем параметры страницы...")
        setup_page_settings(doc)

        print("apply_formatting: применяем стили к тексту...")
        apply_styles_to_paragraphs(doc)

        print("apply_formatting: форматируем заголовки...")
        process_headings(doc)

        print("apply_formatting: форматируем таблицы...")
        format_tables(doc)

        print("apply_formatting: форматируем рисунки...")
        format_images_and_captions(doc)

        print("apply_formatting: добавляем колонтитулы...")
        add_headers_footers(doc)

        doc.save(result_path)

        print(f"apply_formatting: готово, файл: {result_path.name}")
        return result_path

    except Exception as e:
        print(f"apply_formatting: ошибка при форматировании: {str(e)}")
        return doc_path

def setup_page_settings(doc):
    for section in doc.sections:
        section.page_width = Cm(21)
        section.page_height = Cm(29.7)

        section.left_margin = Cm(3.0)
        section.right_margin = Cm(1.0)
        section.top_margin = Cm(2.0)
        section.bottom_margin = Cm(2.0)

def apply_styles_to_paragraphs(doc):
    for paragraph in doc.paragraphs:
        if not paragraph.text.strip():
            continue

        for run in paragraph.runs:
            run.font.name = 'Times New Roman'
            run.font.size = Pt(14)
            run.font.bold = False
            run.font.italic = False

        paragraph_format = paragraph.paragraph_format
        paragraph_format.line_spacing_rule = WD_LINE_SPACING.ONE_POINT_FIVE
        paragraph_format.first_line_indent = Cm(1.25)
        paragraph.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        paragraph_format.left_indent = Cm(0)
        paragraph_format.right_indent = Cm(0)
        paragraph_format.space_after = Pt(0)
        paragraph_format.space_before = Pt(0)

def process_headings(doc):
    for paragraph in doc.paragraphs:
        text = paragraph.text.strip()
        
        if not text:
            continue

        if is_paragraph_list_item(paragraph):
            continue
        
        text_lower = text.lower()
        # 1=заголовки разделов (начинаются с цифры и точки с пробелом)
        if (text_lower.startswith(('введение', 'заключение', 'глава', 'раздел')) or
            re.match(r'^\d+\.\s+', text)):  # "1. бла-бла-бла"
            print(f"process_headings: раздел: {text}")
            format_as_heading(paragraph, level=1)
        
        # 2=заголовки подразделов (цифры.цифра)
        elif re.match(r'^\d+\.\d+', text):  # "1.1. бла-бла-бла"
            print(f"process_headings: подраздел: {text}")
            format_as_heading(paragraph, level=2)
        
        # 3. Пункты (начинаются с цифры) или другие заголовки
        elif re.match(r'^\d+[\)]', text):  # "1) бла-бла-бла"
            print(f"process_headings: пункт: {text}")
            format_as_heading(paragraph, level=3)

def is_paragraph_list_item(paragraph):
    p_element = paragraph._element
    pPr = p_element.get_or_add_pPr()
    numPr = pPr.get_or_add_numPr()
    return numPr.numId is not None or numPr.ilvl is not None

def format_as_heading(paragraph, level=1):
    paragraph.style = None
    
    if level == 1:
        font_size = Pt(16)
        alignment = WD_ALIGN_PARAGRAPH.CENTER
        spacing_before = Pt(18)
        spacing_after = Pt(12)
    elif level == 2:
        font_size = Pt(14)
        alignment = WD_ALIGN_PARAGRAPH.CENTER
        spacing_before = Pt(12)
        spacing_after = Pt(6)
    else:
        font_size = Pt(14)
        alignment = WD_ALIGN_PARAGRAPH.LEFT
        spacing_before = Pt(6)
        spacing_after = Pt(6)
    
    if paragraph.runs:
        full_text = paragraph.text
        
        for run in paragraph.runs:
            r = run._element
            r.getparent().remove(r)
        
        run = paragraph.add_run(full_text)
        run.font.name = 'Times New Roman'
        run.font.size = font_size
        run.font.bold = True
        run.font.color.rgb = RGBColor(0, 0, 0)
    
    paragraph.alignment = alignment
    paragraph_format = paragraph.paragraph_format
    paragraph_format.left_indent = Cm(0)
    paragraph_format.right_indent = Cm(0)
    paragraph_format.first_line_indent = Cm(0)
    paragraph_format.space_before = spacing_before
    paragraph_format.space_after = spacing_after
    paragraph_format.line_spacing_rule = WD_LINE_SPACING.SINGLE
    
    print(f"format_as_heading: заголовок '{paragraph.text[:30]}...' | выравнивание: {paragraph.alignment} | уровень: {level}")

def format_tables(doc):
    for table in doc.tables:
        for row in table.rows:
            for cell in row.cells:
                for paragraph in cell.paragraphs:
                    for run in paragraph.runs:
                        run.font.name = 'Times New Roman'
                        run.font.size = Pt(12)

        for row in table.rows:
            for cell in row.cells:
                if cell.paragraphs and cell.paragraphs[0].runs:
                    cell.paragraphs[0].runs[0].font.bold = False

def format_images_and_captions(doc):
    for paragraph in doc.paragraphs:
        text = paragraph.text.lower().strip()
        if re.match(r'^рисунок\s+\d+', text) or text.startswith('рис.') or 'рисунок' in text:
            for run in paragraph.runs:
                run.font.name = 'Times New Roman'
                run.font.size = Pt(14)
                run.font.italic = False

            paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
            paragraph.paragraph_format.space_before = Pt(6)
            paragraph.paragraph_format.space_after = Pt(6)

def add_headers_footers(doc):
    from docx.oxml import OxmlElement
    from docx.oxml.ns import qn
    
    for section in doc.sections:
        footer = section.footer
        
        # очищаем существующие параграфы
        for paragraph in footer.paragraphs:
            p = paragraph._element
            p.getparent().remove(p)
        
        # создаем новый параграф
        footer_paragraph = footer.add_paragraph()
        footer_paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
        
        # добавляем поле номера страницы
        run = footer_paragraph.add_run()
        fldChar1 = OxmlElement('w:fldChar')
        fldChar1.set(qn('w:fldCharType'), 'begin')
        
        instrText = OxmlElement('w:instrText')
        instrText.text = "PAGE"
        
        fldChar2 = OxmlElement('w:fldChar')
        fldChar2.set(qn('w:fldCharType'), 'end')
        
        run._r.append(fldChar1)
        run._r.append(instrText)
        run._r.append(fldChar2)
        
        run.font.name = 'Times New Roman'
        run.font.size = Pt(10)

@app.get("/health")
async def health_check():
    # проверка связи
    try:
        # Проверяем соединение с БД
        test_user = database.get_user_by_username("test")
        db_status = "connected"
    except Exception as e:
        db_status = f"error: {str(e)}"

    return {
        "status": "ok",
        "service": "Document Processor",
        "database": db_status,
        "timestamp": datetime.now().isoformat(),
        "temp_dir": str(TEMP_DIR),
        "temp_files_count": len(list(TEMP_DIR.glob("*"))) if TEMP_DIR.exists() else 0
    }

@app.on_event("shutdown")
async def shutdown_event():
    print("очищаем временные файлы...")
    if TEMP_DIR.exists():
        shutil.rmtree(TEMP_DIR, ignore_errors=True)
        print(f"временная директория очищена")

if __name__ == "__main__":
    print("Запуск сервера обработки документов...")
    print(f"Временная директория: {TEMP_DIR}")
    print("\nОжидание запросов...")

    uvicorn.run(
        "server:app",
        host="127.0.0.1",
        port=8000,
        reload=True,
        log_level="info"
    )