# database.py
import sqlite3
import jwt
from datetime import datetime, timedelta
from contextlib import contextmanager
from passlib.context import CryptContext

# Конфигурация
DB_PATH = "doc_processor.db"
SECRET_KEY = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

@contextmanager
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()

def init_db():
    # Инициализация базы данных
    with get_db() as conn:
        cursor = conn.cursor()
        
        # Таблица пользователей
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # Таблица шаблонов
        # cursor.execute('''
        #     CREATE TABLE IF NOT EXISTS templates (
        #         id INTEGER PRIMARY KEY AUTOINCREMENT,
        #         user_id INTEGER NOT NULL,
        #         name TEXT NOT NULL,
        #         content BLOB NOT NULL,
        #         uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        #         FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        #     )
        # ''')
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS templates (
                user_id INTEGER NOT NULL,
                name TEXT NOT NULL,
                content BLOB NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users (id)
            )
        ''')
        
        conn.commit()

def get_user_by_username(username: str):
    # Получение пользователя по имени
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM users WHERE username = ?", (username,))
        return cursor.fetchone()

def create_user(username: str, password: str) -> int:
    # Создание нового пользователя
    password_hash = pwd_context.hash(password)
    
    with get_db() as conn:
        cursor = conn.cursor()
        try:
            cursor.execute(
                "INSERT INTO users (username, password_hash) VALUES (?, ?)",
                (username, password_hash)
            )
            conn.commit()
            return cursor.lastrowid
        except sqlite3.IntegrityError:
            return None

def authenticate_user(username: str, password: str):
    # Аутентификация пользователя
    user = get_user_by_username(username)
    
    if not user:
        return None
    
    if not pwd_context.verify(password, user["password_hash"]):
        return None
    
    return dict(user)

def create_access_token(data: dict):
    # Создание JWT токена
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def verify_token(token: str):
    # Верификация JWT токена
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username = payload.get("sub")
        if username is None:
            return None
        
        return get_user_by_username(username)
    except jwt.ExpiredSignatureError:
        return None
    except jwt.JWTError:
        return None

def save_template(user_id: int, name: str, content: bytes) -> int:
    # Сохранение шаблона в базу данных
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO templates (user_id, name, content) VALUES (?, ?, ?)",
            (user_id, name, content)
        )
        conn.commit()
        return cursor.lastrowid

def get_user_templates(user_id: int):
    # Получение всех шаблонов пользователя
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT * FROM templates WHERE user_id = ? ORDER BY uploaded_at DESC",
            (user_id,)
        )
        return cursor.fetchall()

def delete_template(template_id: int, user_id: int) -> bool:
    # Удаление шаблона
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(
            "DELETE FROM templates WHERE id = ? AND user_id = ?",
            (template_id, user_id)
        )
        conn.commit()
        return cursor.rowcount > 0