<img width="1719" height="320" alt="Screenshot 2026-12-12 104340" src="https://github.com/user-attachments/assets/1c5483a7-88d5-4d02-be6c-c4a6371ef885" />
<img width="1862" height="800" alt="Screenshot 2026-12-12 104327" src="https://github.com/user-attachments/assets/78725620-d7ca-4eb8-a9ac-fff937b5ff9a" />
<img width="1915" height="831" alt="Screenshot 2026-12-12 104256" src="https://github.com/user-attachments/assets/0e7ac1af-4712-4381-8f43-c6b9ff97a8b7" />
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
