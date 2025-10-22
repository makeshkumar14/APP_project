# Notes2Quiz - Multi-Language Implementation

A smart web application that generates practice quizzes from uploaded notes. This repository contains implementations in multiple programming languages, all providing the same functionality and user experience.

## 🚀 Features

- **File Upload**: Support for PDF, DOCX, and TXT files
- **Text Extraction**: Automatic text extraction from uploaded documents
- **Quiz Generation**: AI-powered quiz generation with multiple question types
- **User Management**: Simple user authentication and session management
- **Quiz History**: Track quiz attempts and scores
- **Responsive Design**: Modern, mobile-friendly interface
- **Multiple Difficulty Levels**: Easy, Medium, and Hard quiz generation
- **Export Results**: Download quiz results as TXT or PDF

## 📁 Repository Structure

```
├── python_version/          # Python Flask implementation
│   ├── app.py              # Main Flask application
│   ├── requirements.txt    # Python dependencies
│   ├── templates/          # HTML templates
│   └── README.md          # Python-specific documentation
├── java_version/           # Java Spring Boot implementation
│   ├── pom.xml            # Maven configuration
│   ├── src/main/java/     # Java source code
│   ├── src/main/resources/ # Configuration and templates
│   └── README.md          # Java-specific documentation
└── README.md              # This file
```

## 🛠️ Available Implementations

### 1. Python Flask Version
- **Language**: Python 3.8+
- **Framework**: Flask
- **Database**: SQLite
- **Templates**: Jinja2
- **Text Processing**: PyPDF2, python-docx

**Quick Start:**
```bash
cd python_version
pip install -r requirements.txt
python app.py
# Visit http://localhost:5000
```

### 2. Java Spring Boot Version
- **Language**: Java 17+
- **Framework**: Spring Boot 3.2.0
- **Database**: H2 (in-memory)
- **Templates**: Thymeleaf
- **Text Processing**: Apache PDFBox, Apache POI

**Quick Start:**
```bash
cd java_version
mvn spring-boot:run
# Visit http://localhost:8080
```

## 🎯 Core Functionality

All implementations provide the same core features:

### File Processing
- **PDF**: Extract text using PDF libraries
- **DOCX**: Extract text from Word documents
- **TXT**: Direct text file reading
- **Multiple Files**: Process multiple files simultaneously

### Quiz Generation
- **Question Types**:
  - Fill-in-the-blank questions
  - Fact-based multiple choice
  - Term-fitting questions
- **Difficulty Levels**: Easy, Medium, Hard
- **Customizable**: Number of questions (1-50)

### User Experience
- **Modern UI**: Dark theme with gradient backgrounds
- **Responsive Design**: Works on desktop and mobile
- **Drag & Drop**: Easy file upload
- **Real-time Feedback**: Progress indicators and status messages

## 🔧 Technology Comparison

| Feature | Python Flask | Java Spring Boot |
|---------|-------------|------------------|
| **Language** | Python 3.8+ | Java 17+ |
| **Framework** | Flask | Spring Boot |
| **Database** | SQLite | H2 (in-memory) |
| **Templates** | Jinja2 | Thymeleaf |
| **PDF Processing** | PyPDF2 | Apache PDFBox |
| **DOCX Processing** | python-docx | Apache POI |
| **Build Tool** | pip | Maven |
| **Port** | 5000 | 8080 |

## 🚀 Getting Started

Choose your preferred implementation:

### Option 1: Python Flask
```bash
# Clone the repository
git clone <repository-url>
cd notes2quiz/python_version

# Install dependencies
pip install -r requirements.txt

# Run the application
python app.py

# Open http://localhost:5000
```

### Option 2: Java Spring Boot
```bash
# Clone the repository
git clone <repository-url>
cd notes2quiz/java_version

# Build and run
mvn spring-boot:run

# Open http://localhost:8080
```

## 📖 Usage Guide

1. **Login**: Enter a username and password
2. **Upload Files**: Drag and drop PDF, DOCX, or TXT files
3. **Configure Quiz**: Set number of questions and difficulty
4. **Generate Quiz**: Click "Generate Quiz" to create questions
5. **Take Quiz**: Answer the generated questions
6. **View Results**: See your score and review answers
7. **Download Results**: Export results as TXT or PDF

## 🔒 Security Considerations

- **Authentication**: Simple username/password system
- **File Upload**: Validates file types and sizes
- **Data Storage**: Local database storage
- **Session Management**: Server-side session handling

**Note**: These are demo implementations. For production use, implement proper security measures including password hashing, input validation, and HTTPS.

## 🐛 Troubleshooting

### Common Issues

1. **Port Already in Use**
   - Python: Change port in `app.py`
   - Java: Change port in `application.properties`

2. **Dependencies Not Found**
   - Python: Run `pip install -r requirements.txt`
   - Java: Run `mvn clean install`

3. **File Upload Issues**
   - Check file permissions
   - Ensure supported file formats
   - Check file size limits

### Getting Help

- Check the individual README files in each version directory
- Review the error messages in the browser console
- Ensure all prerequisites are installed

## 🤝 Contributing

This is a demonstration project. Feel free to:
- Report issues
- Suggest improvements
- Create additional language implementations
- Enhance the UI/UX

## 📄 License

This project is for educational and demonstration purposes.

## 🎉 Acknowledgments

- **Original Design**: React + TypeScript implementation
- **Text Processing**: Apache PDFBox, PyPDF2, Apache POI, python-docx
- **Web Frameworks**: Flask, Spring Boot
- **UI Inspiration**: Modern web design principles