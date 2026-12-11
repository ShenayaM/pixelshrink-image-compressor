PixelShrink — Smart Image Compressor & Resizer

A privacy-first, full-stack web application to compress and resize images locally without ads or watermarks.

Features
Drag & Drop image upload (JPG, PNG, BMP up to 20MB)
Adjustable compression quality slider (10% - 100%)
Smart resize presets (HD 1920px, Social 1080px, Thumb 500px) & custom dimensions
Automatic aspect-ratio locking
Side-by-side Original vs. Compressed live preview with size savings badge
Recent compressions history stored in H2 database
Tech Stack
Backend: Java, Spring Boot, Spring WebMVC, Spring Data JPA, H2 Database
Frontend: HTML5, CSS3 (Glassmorphism UI), Vanilla JavaScript
How to Run Locally
Clone the repository:
bash
git clone https://github.com/ShenayaM/pixelshrink-image-compressor.git
Run the application:
bash
./mvnw spring-boot:run
Open your browser at http://localhost:8080