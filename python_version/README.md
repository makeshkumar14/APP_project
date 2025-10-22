# Notes2Quiz - Python Flask Version

A smart web application that generates practice quizzes from uploaded notes. This Python version uses Flask for the backend and server-side rendering for the frontend.

## Features

- **File Upload**: Support for PDF, DOCX, and TXT files
- **Text Extraction**: Automatic text extraction from uploaded documents
- **Quiz Generation**: AI-powered quiz generation with multiple question types
- **User Management**: Simple user authentication and session management
- **Quiz History**: Track quiz attempts and scores
- **Responsive Design**: Modern, mobile-friendly interface
- **Multiple Difficulty Levels**: Easy, Medium, and Hard quiz generation

## Technology Stack

- **Backend**: Python Flask
- **Database**: SQLite
- **Text Processing**: PyPDF2, python-docx
- **PDF Generation**: ReportLab
- **Frontend**: HTML5, CSS3, JavaScript
- **Templates**: Jinja2

## Installation

### Prerequisites

- Python 3.8 or higher
- pip (Python package installer)

### Setup

1. **Clone or download the project files**

2. **Navigate to the python_version directory**
   ```bash
   cd python_version
   ```

3. **Create a virtual environment (recommended)**
   ```bash
   python -m venv venv
   
   # On Windows
   venv\Scripts\activate
   
   # On macOS/Linux
   source venv/bin/activate
   ```

4. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

5. **Run the application**
   ```bash
   python app.py
   ```

6. **Open your browser and navigate to**
   ```
   http://localhost:5000
   ```

## Usage

1. **Login**: Enter a username and password to create/login to your account
2. **Upload Files**: Drag and drop or click to upload PDF, DOCX, or TXT files
3. **Configure Quiz**: Set the number of questions and difficulty level
4. **Generate Quiz**: Click "Generate Quiz" to create questions from your notes
5. **Take Quiz**: Answer the generated questions
6. **View Results**: See your score and review answers
7. **Download Results**: Export your results as TXT or PDF

## Project Structure

```
python_version/
├── app.py                 # Main Flask application
├── requirements.txt       # Python dependencies
├── templates/            # HTML templates
│   ├── base.html        # Base template with CSS
│   ├── login.html       # Login page
│   └── home.html        # Main application page
└── uploads/             # File upload directory (created automatically)
```

## API Endpoints

- `GET /` - Home page (redirects to login if not authenticated)
- `POST /login` - User authentication
- `GET /logout` - User logout
- `POST /upload` - File upload and text extraction
- `POST /generate_quiz` - Generate quiz questions
- `POST /save_quiz_result` - Save quiz results
- `GET /get_quiz_history` - Retrieve user's quiz history
- `GET /download_results/<format>` - Download results in specified format

## Configuration

The application uses the following default settings:

- **Upload Directory**: `uploads/`
- **Max File Size**: 16MB
- **Supported Formats**: PDF, DOCX, TXT
- **Database**: SQLite (notes2quiz.db)

## Development

### Running in Development Mode

The application runs in debug mode by default. To disable debug mode, modify `app.py`:

```python
if __name__ == '__main__':
    app.run(debug=False, host='0.0.0.0', port=5000)
```

### Database

The application uses SQLite for data persistence. The database file (`notes2quiz.db`) is created automatically on first run.

### File Storage

Uploaded files are stored in the `uploads/` directory. Make sure this directory has write permissions.

## Troubleshooting

### Common Issues

1. **Import Errors**: Make sure all dependencies are installed using `pip install -r requirements.txt`

2. **File Upload Issues**: Check that the `uploads/` directory exists and has write permissions

3. **Database Errors**: Delete `notes2quiz.db` to reset the database

4. **Port Already in Use**: Change the port in `app.py` if port 5000 is already in use

### Error Messages

- **"Insufficient text extracted"**: The uploaded files don't contain enough text (minimum 40 characters)
- **"No valid files uploaded"**: The uploaded files are not in supported formats
- **"Error processing files"**: There was an issue extracting text from the files

## Security Notes

- This is a demo application. In production, implement proper password hashing
- File uploads should be validated and sanitized
- Consider implementing rate limiting for API endpoints
- Use HTTPS in production environments

## License

This project is for educational and demonstration purposes.

