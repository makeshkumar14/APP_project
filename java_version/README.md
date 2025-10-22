# Notes2Quiz - Java Spring Boot Version

A smart web application that generates practice quizzes from uploaded notes. This Java version uses Spring Boot for the backend and Thymeleaf for server-side rendering.

## Features

- **File Upload**: Support for PDF, DOCX, and TXT files
- **Text Extraction**: Automatic text extraction from uploaded documents
- **Quiz Generation**: AI-powered quiz generation with multiple question types
- **User Management**: Simple user authentication and session management
- **Quiz History**: Track quiz attempts and scores
- **Responsive Design**: Modern, mobile-friendly interface
- **Multiple Difficulty Levels**: Easy, Medium, and Hard quiz generation

## Technology Stack

- **Backend**: Java 17, Spring Boot 3.2.0
- **Database**: H2 (in-memory)
- **Text Processing**: Apache PDFBox, Apache POI
- **Frontend**: HTML5, CSS3, JavaScript, Thymeleaf
- **Build Tool**: Maven
- **ORM**: Spring Data JPA

## Installation

### Prerequisites

- Java 17 or higher
- Maven 3.6 or higher

### Setup

1. **Clone or download the project files**

2. **Navigate to the java_version directory**
   ```bash
   cd java_version
   ```

3. **Install dependencies and build the project**
   ```bash
   mvn clean install
   ```

4. **Run the application**
   ```bash
   mvn spring-boot:run
   ```

5. **Open your browser and navigate to**
   ```
   http://localhost:8080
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
java_version/
├── pom.xml                                    # Maven configuration
├── src/main/java/com/notes2quiz/
│   ├── Notes2QuizApplication.java            # Main Spring Boot application
│   ├── controller/
│   │   └── WebController.java                 # Web controllers
│   ├── model/
│   │   ├── QuizQuestion.java                 # Quiz question entity
│   │   ├── User.java                         # User entity
│   │   └── QuizHistory.java                  # Quiz history entity
│   ├── repository/
│   │   ├── UserRepository.java               # User data access
│   │   └── QuizHistoryRepository.java        # Quiz history data access
│   └── service/
│       ├── TextExtractionService.java        # Text extraction logic
│       └── QuizGenerationService.java        # Quiz generation logic
└── src/main/resources/
    ├── application.properties                # Application configuration
    └── templates/                            # Thymeleaf templates
        ├── login.html                        # Login page
        └── home.html                         # Main application page
```

## API Endpoints

- `GET /` - Home page (redirects to login if not authenticated)
- `POST /login` - User authentication
- `GET /logout` - User logout
- `POST /upload` - File upload and text extraction
- `POST /generate_quiz` - Generate quiz questions
- `POST /save_quiz_result` - Save quiz results
- `GET /get_quiz_history` - Retrieve user's quiz history
- `GET /download_results/{format}` - Download results in specified format

## Configuration

The application uses the following default settings:

- **Server Port**: 8080
- **Database**: H2 in-memory database
- **Max File Size**: 16MB
- **Supported Formats**: PDF, DOCX, TXT
- **Session Management**: Spring Session

### Database Configuration

The application uses H2 in-memory database for development. To use a persistent database, modify `application.properties`:

```properties
# For MySQL
spring.datasource.url=jdbc:mysql://localhost:3306/notes2quiz
spring.datasource.username=your_username
spring.datasource.password=your_password
spring.jpa.database-platform=org.hibernate.dialect.MySQL8Dialect

# For PostgreSQL
spring.datasource.url=jdbc:postgresql://localhost:5432/notes2quiz
spring.datasource.username=your_username
spring.datasource.password=your_password
spring.jpa.database-platform=org.hibernate.dialect.PostgreSQLDialect
```

## Development

### Running in Development Mode

The application includes Spring Boot DevTools for automatic restart during development.

### Database Console

Access the H2 database console at:
```
http://localhost:8080/h2-console
```

Use these connection details:
- **JDBC URL**: `jdbc:h2:mem:notes2quiz`
- **Username**: `sa`
- **Password**: (leave empty)

### Building for Production

1. **Create a JAR file**
   ```bash
   mvn clean package
   ```

2. **Run the JAR file**
   ```bash
   java -jar target/notes2quiz-1.0.0.jar
   ```

## Troubleshooting

### Common Issues

1. **Java Version**: Ensure you're using Java 17 or higher
   ```bash
   java -version
   ```

2. **Maven Issues**: Make sure Maven is properly installed
   ```bash
   mvn -version
   ```

3. **Port Already in Use**: Change the port in `application.properties`
   ```properties
   server.port=8081
   ```

4. **Memory Issues**: Increase JVM memory if needed
   ```bash
   export MAVEN_OPTS="-Xmx1024m"
   ```

### Error Messages

- **"Insufficient text extracted"**: The uploaded files don't contain enough text (minimum 40 characters)
- **"No valid files uploaded"**: The uploaded files are not in supported formats
- **"Error processing files"**: There was an issue extracting text from the files

## Dependencies

Key dependencies included in `pom.xml`:

- **Spring Boot Web**: Web application framework
- **Spring Boot Thymeleaf**: Template engine
- **Spring Boot Data JPA**: Database access
- **Spring Boot Validation**: Input validation
- **H2 Database**: In-memory database
- **Apache PDFBox**: PDF text extraction
- **Apache POI**: DOCX text extraction
- **Jackson**: JSON processing
- **Commons FileUpload**: File upload handling

## Security Notes

- This is a demo application. In production, implement proper password hashing
- File uploads should be validated and sanitized
- Consider implementing rate limiting for API endpoints
- Use HTTPS in production environments
- Configure CORS if serving from different domains

## Performance Considerations

- The H2 in-memory database is suitable for development and testing
- For production, consider using a persistent database like PostgreSQL or MySQL
- Implement file size limits and validation
- Consider implementing caching for frequently accessed data

## License

This project is for educational and demonstration purposes.

