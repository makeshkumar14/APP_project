from flask import Flask, render_template, request, jsonify, session, redirect, url_for, send_file
import os
import uuid
import json
import sqlite3
from datetime import datetime
import PyPDF2
import docx
import re
import random
from werkzeug.utils import secure_filename
import io
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from reportlab.lib.units import inch

app = Flask(__name__)
app.secret_key = 'your-secret-key-here'

# Configuration
UPLOAD_FOLDER = 'uploads'
ALLOWED_EXTENSIONS = {'pdf', 'docx', 'txt'}
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size

# Ensure upload directory exists
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Database setup
def init_db():
    conn = sqlite3.connect('notes2quiz.db')
    cursor = conn.cursor()
    
    # Users table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            username TEXT PRIMARY KEY,
            password TEXT NOT NULL
        )
    ''')
    
    # Quiz history table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS quiz_history (
            id TEXT PRIMARY KEY,
            username TEXT NOT NULL,
            timestamp INTEGER NOT NULL,
            score INTEGER NOT NULL,
            total_questions INTEGER NOT NULL,
            questions_snapshot TEXT NOT NULL,
            selected_answers TEXT NOT NULL,
            FOREIGN KEY (username) REFERENCES users (username)
        )
    ''')
    
    conn.commit()
    conn.close()

# Initialize database on startup
init_db()

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def extract_text_from_pdf(file_path):
    """Extract text from PDF file"""
    text = ""
    try:
        with open(file_path, 'rb') as file:
            pdf_reader = PyPDF2.PdfReader(file)
            for page in pdf_reader.pages:
                text += page.extract_text() + "\n"
    except Exception as e:
        print(f"Error extracting PDF: {e}")
    return text

def extract_text_from_docx(file_path):
    """Extract text from DOCX file"""
    try:
        doc = docx.Document(file_path)
        text = ""
        for paragraph in doc.paragraphs:
            text += paragraph.text + "\n"
        return text
    except Exception as e:
        print(f"Error extracting DOCX: {e}")
        return ""

def extract_text_from_txt(file_path):
    """Extract text from TXT file"""
    try:
        with open(file_path, 'r', encoding='utf-8') as file:
            return file.read()
    except Exception as e:
        print(f"Error extracting TXT: {e}")
        return ""

def extract_text_from_files(file_paths):
    """Extract text from multiple files"""
    all_text = []
    for file_path in file_paths:
        if file_path.endswith('.pdf'):
            text = extract_text_from_pdf(file_path)
        elif file_path.endswith('.docx'):
            text = extract_text_from_docx(file_path)
        elif file_path.endswith('.txt'):
            text = extract_text_from_txt(file_path)
        else:
            continue
        
        if text.strip():
            all_text.append(text.strip())
    
    return '\n\n'.join(all_text)

def split_into_sentences(text):
    """Split text into sentences"""
    sentences = re.split(r'[.!?]+\s+', text)
    return [s.strip() for s in sentences if len(s.strip()) > 20]

def extract_keywords(sentence):
    """Extract keywords from a sentence"""
    stop_words = {
        'the', 'a', 'an', 'and', 'or', 'but', 'if', 'then', 'else', 'when', 'where', 
        'how', 'what', 'why', 'to', 'of', 'in', 'on', 'for', 'with', 'by', 'as', 
        'at', 'from', 'that', 'this', 'these', 'those', 'is', 'are', 'was', 'were', 
        'be', 'been', 'being', 'it', 'its', 'their', 'there', 'we', 'you', 'they', 
        'he', 'she', 'i'
    }
    
    words = re.findall(r'\b[a-zA-Z]+\b', sentence.lower())
    return [word for word in words if len(word) > 3 and word not in stop_words]

def pick_random(items, n):
    """Pick n random items from list"""
    return random.sample(items, min(n, len(items)))

def most_salient_keyword(keywords):
    """Find the most salient keyword"""
    if not keywords:
        return None
    # Prefer longer words, break ties alphabetically
    return sorted(keywords, key=lambda x: (-len(x), x))[0]

def create_cloze_question(sentence, vocabulary_pool):
    """Create a fill-in-the-blank question"""
    keywords = extract_keywords(sentence)
    keyword = most_salient_keyword(keywords)
    if not keyword:
        return None
    
    blanked = re.sub(re.escape(keyword), '____', sentence, flags=re.IGNORECASE)
    distractors = pick_random([w for w in vocabulary_pool if w != keyword], 3)
    choices = distractors + [keyword]
    random.shuffle(choices)
    answer_index = choices.index(keyword)
    
    return {
        'id': str(uuid.uuid4()),
        'question': f'Fill in the blank: {blanked}',
        'choices': choices,
        'answer_index': answer_index
    }

def create_fact_question(sentence, vocabulary_pool):
    """Create a fact-based multiple choice question"""
    keywords = extract_keywords(sentence)
    keyword = most_salient_keyword(keywords)
    if not keyword:
        return None
    
    distractors = pick_random([w for w in vocabulary_pool if w != keyword], 3)
    
    def make_variant(term):
        return re.sub(re.escape(keyword), term, sentence, flags=re.IGNORECASE)
    
    distractor_sentences = [make_variant(term) for term in distractors]
    choices = distractor_sentences + [sentence]
    random.shuffle(choices)
    answer_index = choices.index(sentence)
    
    return {
        'id': str(uuid.uuid4()),
        'question': 'Which statement is most accurate according to the notes?',
        'choices': choices,
        'answer_index': answer_index
    }

def create_term_fit_question(vocabulary_pool):
    """Create a term-fitting question"""
    if len(vocabulary_pool) < 4:
        return None
    
    term = random.choice(vocabulary_pool)
    distractors = pick_random([w for w in vocabulary_pool if w != term], 3)
    choices = distractors + [term]
    random.shuffle(choices)
    answer_index = choices.index(term)
    
    return {
        'id': str(uuid.uuid4()),
        'question': 'Which term best fits the topic discussed?',
        'choices': choices,
        'answer_index': answer_index
    }

def generate_quiz(text, num_questions=8, difficulty='medium'):
    """Generate quiz questions from text"""
    sentences = split_into_sentences(text)
    all_keywords = []
    for sentence in sentences:
        all_keywords.extend(extract_keywords(sentence))
    unique_keywords = list(set(all_keywords))
    
    questions = []
    used_questions = set()
    
    # Weight sentences by difficulty
    scored_sentences = [(s, len(s)) for s in sentences]
    scored_sentences.sort(key=lambda x: x[1])
    
    easy_bucket = [s for s, _ in scored_sentences[:len(scored_sentences)//3]]
    medium_bucket = [s for s, _ in scored_sentences[len(scored_sentences)//3:2*len(scored_sentences)//3]]
    hard_bucket = [s for s, _ in scored_sentences[2*len(scored_sentences)//3:]]
    
    source = easy_bucket if difficulty == 'easy' else hard_bucket if difficulty == 'hard' else medium_bucket
    
    # Generate cloze questions
    for sentence in source:
        if len(questions) >= num_questions:
            break
        question = create_cloze_question(sentence, unique_keywords)
        if question and question['question'] not in used_questions:
            used_questions.add(question['question'])
            questions.append(question)
    
    # Generate fact questions
    for sentence in source:
        if len(questions) >= num_questions:
            break
        question = create_fact_question(sentence, unique_keywords)
        if question and question['question'] not in used_questions:
            used_questions.add(question['question'])
            questions.append(question)
    
    # Generate term fit questions
    while len(questions) < num_questions:
        question = create_term_fit_question(unique_keywords)
        if not question:
            break
        if question['question'] not in used_questions:
            used_questions.add(question['question'])
            questions.append(question)
    
    return questions

# Routes
@app.route('/')
def index():
    if 'username' not in session:
        return render_template('login.html')
    return render_template('home.html')

@app.route('/login', methods=['POST'])
def login():
    username = request.form['username']
    password = request.form['password']
    
    conn = sqlite3.connect('notes2quiz.db')
    cursor = conn.cursor()
    
    # Check if user exists
    cursor.execute('SELECT * FROM users WHERE username = ?', (username,))
    user = cursor.fetchone()
    
    if not user:
        # Create new user
        cursor.execute('INSERT INTO users (username, password) VALUES (?, ?)', (username, password))
        conn.commit()
    
    session['username'] = username
    conn.close()
    
    return redirect(url_for('index'))

@app.route('/logout')
def logout():
    session.pop('username', None)
    return redirect(url_for('index'))

@app.route('/upload', methods=['POST'])
def upload_files():
    if 'files' not in request.files:
        return jsonify({'error': 'No files uploaded'}), 400
    
    files = request.files.getlist('files')
    if not files or all(f.filename == '' for f in files):
        return jsonify({'error': 'No files selected'}), 400
    
    file_paths = []
    for file in files:
        if file and allowed_file(file.filename):
            filename = secure_filename(file.filename)
            unique_filename = f"{uuid.uuid4()}_{filename}"
            file_path = os.path.join(app.config['UPLOAD_FOLDER'], unique_filename)
            file.save(file_path)
            file_paths.append(file_path)
    
    if not file_paths:
        return jsonify({'error': 'No valid files uploaded'}), 400
    
    try:
        extracted_text = extract_text_from_files(file_paths)
        if len(extracted_text.strip()) < 40:
            return jsonify({'error': 'Insufficient text extracted'}), 400
        
        return jsonify({'text': extracted_text, 'success': True})
    except Exception as e:
        return jsonify({'error': f'Error processing files: {str(e)}'}), 500

@app.route('/generate_quiz', methods=['POST'])
def generate_quiz_route():
    data = request.json
    text = data.get('text', '')
    num_questions = data.get('num_questions', 12)
    difficulty = data.get('difficulty', 'medium')
    
    if len(text.strip()) < 40:
        return jsonify({'error': 'Insufficient text for quiz generation'}), 400
    
    try:
        questions = generate_quiz(text, num_questions, difficulty)
        return jsonify({'questions': questions})
    except Exception as e:
        return jsonify({'error': f'Error generating quiz: {str(e)}'}), 500

@app.route('/save_quiz_result', methods=['POST'])
def save_quiz_result():
    if 'username' not in session:
        return jsonify({'error': 'Not logged in'}), 401
    
    data = request.json
    score = data.get('score', 0)
    total_questions = data.get('total_questions', 0)
    questions_snapshot = data.get('questions_snapshot', [])
    selected_answers = data.get('selected_answers', {})
    
    quiz_id = str(uuid.uuid4())
    timestamp = int(datetime.now().timestamp() * 1000)
    
    conn = sqlite3.connect('notes2quiz.db')
    cursor = conn.cursor()
    
    cursor.execute('''
        INSERT INTO quiz_history 
        (id, username, timestamp, score, total_questions, questions_snapshot, selected_answers)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ''', (quiz_id, session['username'], timestamp, score, total_questions, 
          json.dumps(questions_snapshot), json.dumps(selected_answers)))
    
    conn.commit()
    conn.close()
    
    return jsonify({'success': True, 'quiz_id': quiz_id})

@app.route('/get_quiz_history')
def get_quiz_history():
    if 'username' not in session:
        return jsonify({'error': 'Not logged in'}), 401
    
    conn = sqlite3.connect('notes2quiz.db')
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT id, timestamp, score, total_questions, questions_snapshot, selected_answers
        FROM quiz_history 
        WHERE username = ? 
        ORDER BY timestamp DESC
    ''', (session['username'],))
    
    history = []
    for row in cursor.fetchall():
        history.append({
            'id': row[0],
            'timestamp': row[1],
            'score': row[2],
            'total_questions': row[3],
            'questions_snapshot': json.loads(row[4]),
            'selected_answers': json.loads(row[5])
        })
    
    conn.close()
    return jsonify({'history': history})

@app.route('/download_results/<format>')
def download_results(format):
    if 'username' not in session:
        return redirect(url_for('index'))
    
    # This would need to be implemented based on your specific requirements
    # For now, return a simple text file
    if format == 'txt':
        output = io.StringIO()
        output.write("Quiz Results\n")
        output.write("============\n\n")
        # Add more content based on session data
        output.seek(0)
        
        return send_file(
            io.BytesIO(output.getvalue().encode()),
            as_attachment=True,
            download_name='quiz_results.txt',
            mimetype='text/plain'
        )
    
    return jsonify({'error': 'Invalid format'}), 400

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)

